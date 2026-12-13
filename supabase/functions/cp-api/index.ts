// SMUCT CP Community: one Edge Function for handle verification, rating sync,
// the contest calendar and club contest imports.
// Members and admins call it with their session token; pg_cron calls the
// cron-* actions with the shared secret kept in Vault.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
function keyFrom(name: string, legacy: string): string {
  try {
    const v = JSON.parse(Deno.env.get(name) ?? '{}').default;
    if (v) return v as string;
  } catch { /* use the legacy key */ }
  return Deno.env.get(legacy) ?? '';
}
const SECRET_KEY = keyFrom('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const PUBLISHABLE_KEY = keyFrom('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');
const admin = createClient(SUPABASE_URL, SECRET_KEY, { auth: { persistSession: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

class UserError extends Error {}
class SourceError extends Error {}

type Judge = 'codeforces' | 'atcoder' | 'codechef' | 'leetcode' | 'vjudge';
const JUDGES: Judge[] = ['codeforces', 'atcoder', 'codechef', 'leetcode', 'vjudge'];
const UA = { 'User-Agent': 'smuct-cp-community/1.0 (+https://github.com/anik071/smuct.cp)' };
const enc = encodeURIComponent;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => Math.floor(Date.now() / 1000);

// ---------- HTTP helpers ----------
async function getJson(url: string, init: RequestInit = {}, label = 'The judge') {
  let res: Response;
  try {
    res = await fetch(url, { ...init, headers: { ...UA, Accept: 'application/json', ...(init.headers ?? {}) } });
  } catch {
    throw new SourceError(`${label} could not be reached`);
  }
  if (res.status === 404) throw new UserError(`${label}: account or contest not found`);
  if (!res.ok) throw new SourceError(`${label} returned HTTP ${res.status}`);
  try {
    return await res.json();
  } catch {
    throw new SourceError(`${label} sent a reply we could not read`);
  }
}

async function getText(url: string, label: string) {
  let res: Response;
  try {
    res = await fetch(url, { headers: UA });
  } catch {
    throw new SourceError(`${label} could not be reached`);
  }
  if (res.status === 404) throw new UserError(`${label}: account not found`);
  if (!res.ok) throw new SourceError(`${label} returned HTTP ${res.status}`);
  return await res.text();
}

async function sha512hex(s: string) {
  const b = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

// Codeforces allows about one call every two seconds.
let lastCf = 0;
// deno-lint-ignore no-explicit-any
async function cf(method: string, params: Record<string, string | number | boolean>): Promise<any> {
  const wait = lastCf + 2100 - Date.now();
  if (wait > 0) await sleep(wait);
  lastCf = Date.now();
  const entries: [string, string][] = Object.entries(params).map(([k, v]) => [k, String(v)]);
  const key = Deno.env.get('CF_API_KEY');
  const secret = Deno.env.get('CF_API_SECRET');
  let query: string;
  if (key && secret && method.startsWith('contest.')) {
    entries.push(['apiKey', key], ['time', String(now())]);
    entries.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
    query = new URLSearchParams(entries).toString();
    const rand = String(100000 + Math.floor(Math.random() * 899999));
    query += `&apiSig=${rand}${await sha512hex(`${rand}/${method}?${query}#${secret}`)}`;
  } else {
    query = new URLSearchParams(entries).toString();
  }
  let res: Response;
  try {
    res = await fetch(`https://codeforces.com/api/${method}?${query}`, { headers: UA });
  } catch {
    throw new SourceError('Codeforces could not be reached');
  }
  // deno-lint-ignore no-explicit-any
  let data: any;
  try {
    data = await res.json();
  } catch {
    throw new SourceError(`Codeforces returned HTTP ${res.status}`);
  }
  if (data.status !== 'OK') {
    const c = String(data.comment ?? '');
    if (/not found|should contain|incorrect/i.test(c)) throw new UserError(`Codeforces: ${c}`);
    throw new SourceError(`Codeforces: ${c || `HTTP ${res.status}`}`);
  }
  return data.result;
}

async function leetcode(query: string, variables: Record<string, unknown>) {
  const d = await getJson('https://leetcode.com/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Referer: 'https://leetcode.com' },
    body: JSON.stringify({ query, variables }),
  }, 'LeetCode');
  if (d?.errors?.length) {
    const m = String(d.errors[0].message ?? '');
    if (/not exist|not found/i.test(m)) throw new UserError('LeetCode: account not found');
    throw new SourceError(`LeetCode: ${m}`);
  }
  return d?.data;
}

// ---------- Verification ----------
type Challenge = { id: string; name: string; url: string };
const CHALLENGES: Record<Judge, Challenge[]> = {
  codeforces: [
    { id: '4A', name: 'Watermelon', url: 'https://codeforces.com/problemset/problem/4/A' },
    { id: '71A', name: 'Way Too Long Words', url: 'https://codeforces.com/problemset/problem/71/A' },
    { id: '231A', name: 'Team', url: 'https://codeforces.com/problemset/problem/231/A' },
    { id: '282A', name: 'Bit++', url: 'https://codeforces.com/problemset/problem/282/A' },
    { id: '158A', name: 'Next Round', url: 'https://codeforces.com/problemset/problem/158/A' },
  ],
  atcoder: [
    { id: 'practice_1', name: 'Welcome to AtCoder', url: 'https://atcoder.jp/contests/practice/tasks/practice_1' },
    { id: 'abc086_a', name: 'Product', url: 'https://atcoder.jp/contests/abc086/tasks/abc086_a' },
    { id: 'abc081_a', name: 'Placing Marbles', url: 'https://atcoder.jp/contests/abc081/tasks/abc081_a' },
  ],
  codechef: [
    { id: 'TEST', name: 'Life, the Universe, and Everything', url: 'https://www.codechef.com/problems/TEST' },
    { id: 'START01', name: 'Number Mirror', url: 'https://www.codechef.com/problems/START01' },
  ],
  leetcode: [
    { id: 'two-sum', name: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/' },
    { id: 'palindrome-number', name: 'Palindrome Number', url: 'https://leetcode.com/problems/palindrome-number/' },
    { id: 'roman-to-integer', name: 'Roman to Integer', url: 'https://leetcode.com/problems/roman-to-integer/' },
  ],
  vjudge: [
    { id: 'CodeForces-4A', name: 'Watermelon (CodeForces 4A)', url: 'https://vjudge.net/problem/CodeForces-4A' },
    { id: 'CodeForces-71A', name: 'Way Too Long Words (CodeForces 71A)', url: 'https://vjudge.net/problem/CodeForces-71A' },
  ],
};
const WINDOW_SECONDS = 30 * 60;

// deno-lint-ignore no-explicit-any
type Row = any;

async function findCompileError(judge: Judge, handle: string, problemId: string, since: number): Promise<boolean> {
  switch (judge) {
    case 'codeforces': {
      const subs = await cf('user.status', { handle, from: 1, count: 30 });
      return subs.some((s: Row) =>
        `${s.problem?.contestId}${s.problem?.index}` === problemId &&
        s.verdict === 'COMPILATION_ERROR' && s.creationTimeSeconds >= since);
    }
    case 'atcoder': {
      const subs = await getJson(
        `https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${enc(handle)}&from_second=${since}`,
        { headers: { 'Accept-Encoding': 'gzip' } }, 'AtCoder Problems');
      if (!Array.isArray(subs)) throw new SourceError('AtCoder Problems sent no submissions');
      return subs.some((s: Row) => s.problem_id === problemId && s.result === 'CE');
    }
    case 'leetcode': {
      const d = await leetcode(
        'query($u:String!){recentSubmissionList(username:$u,limit:20){titleSlug statusDisplay timestamp}}', { u: handle });
      const list = d?.recentSubmissionList;
      if (!Array.isArray(list)) throw new SourceError('LeetCode sent no submissions');
      return list.some((s: Row) => s.titleSlug === problemId && /compile error/i.test(s.statusDisplay) && Number(s.timestamp) >= since);
    }
    case 'codechef': {
      const d = await getJson(`https://www.codechef.com/recent/user?page=0&user_handle=${enc(handle)}`, {}, 'CodeChef');
      const html = String(d?.content ?? '');
      if (!html) throw new SourceError('CodeChef sent no submissions');
      return html.split('<tr').some((row) => row.includes(problemId) && /compilation error/i.test(row));
    }
    case 'vjudge': {
      const [oj, ...rest] = problemId.split('-');
      const num = rest.join('-');
      const d = await getJson(
        `https://vjudge.net/status/data?draw=1&start=0&length=20&un=${enc(handle)}&OJId=All&probNum=&res=0&language=&onlyFollowee=false`,
        {}, 'VJudge');
      const rows = d?.data;
      if (!Array.isArray(rows)) throw new SourceError('VJudge sent no submissions');
      return rows.some((s: Row) => s.oj === oj && String(s.probNum) === num &&
        /^(CE|compilation error)$/i.test(String(s.statusCanonical ?? s.status)) && Number(s.time) / 1000 >= since);
    }
  }
}

// ---------- Ratings and solved counts ----------
type Stats = {
  rating: number | null; max_rating: number | null; rank: string | null;
  solved_total: number | null; solved_30d: number | null;
  history?: { contest: string; rating: number; at: string }[];
};

async function fetchStats(judge: Judge, handle: string): Promise<Stats> {
  const since30 = now() - 30 * 86400;
  switch (judge) {
    case 'codeforces': {
      const [info] = await cf('user.info', { handles: handle });
      const subs = await cf('user.status', { handle });
      const solved = new Set<string>();
      const recent = new Set<string>();
      for (const s of subs) {
        if (s.verdict !== 'OK') continue;
        const k = `${s.problem.contestId}-${s.problem.index}`;
        solved.add(k);
        if (s.creationTimeSeconds >= since30) recent.add(k);
      }
      const hist = await cf('user.rating', { handle });
      return {
        rating: info.rating ?? null, max_rating: info.maxRating ?? null, rank: info.rank ?? null,
        solved_total: solved.size, solved_30d: recent.size,
        history: hist.map((h: Row) => ({
          contest: h.contestName, rating: h.newRating, at: new Date(h.ratingUpdateTimeSeconds * 1000).toISOString(),
        })),
      };
    }
    case 'atcoder': {
      const hist = await getJson(`https://atcoder.jp/users/${enc(handle)}/history/json`, {}, 'AtCoder');
      const rated = (Array.isArray(hist) ? hist : []).filter((h: Row) => h.IsRated);
      const ac = await getJson(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/ac_rank?user=${enc(handle)}`,
        { headers: { 'Accept-Encoding': 'gzip' } }, 'AtCoder Problems').catch(() => null);
      const subs = await getJson(
        `https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${enc(handle)}&from_second=${since30}`,
        { headers: { 'Accept-Encoding': 'gzip' } }, 'AtCoder Problems').catch(() => []);
      const recent = new Set((Array.isArray(subs) ? subs : []).filter((s: Row) => s.result === 'AC').map((s: Row) => s.problem_id));
      return {
        rating: rated.length ? rated[rated.length - 1].NewRating : null,
        max_rating: rated.length ? Math.max(...rated.map((h: Row) => h.NewRating)) : null,
        rank: null,
        solved_total: typeof ac?.count === 'number' ? ac.count : null,
        solved_30d: recent.size,
        history: rated.map((h: Row) => ({ contest: h.ContestName, rating: h.NewRating, at: new Date(h.EndTime).toISOString() })),
      };
    }
    case 'codechef': {
      const html = await getText(`https://www.codechef.com/users/${enc(handle)}`, 'CodeChef');
      const rating = html.match(/class="rating-number"[^>]*>\s*(\d+)/);
      if (!rating) throw new SourceError('CodeChef profile page did not show a rating');
      const max = html.match(/Highest Rating\s*(\d+)/i);
      const solved = html.match(/Total Problems Solved:\s*(\d+)/i);
      const stars = html.match(/(\d)\s*(?:&#9733;|★)/);
      return {
        rating: Number(rating[1]), max_rating: max ? Number(max[1]) : null, rank: stars ? `${stars[1]}★` : null,
        solved_total: solved ? Number(solved[1]) : null, solved_30d: null,
      };
    }
    case 'leetcode': {
      const d = await leetcode(
        `query($u:String!){
          userContestRanking(username:$u){ rating }
          matchedUser(username:$u){ submitStatsGlobal{ acSubmissionNum{ difficulty count } } }
          recentAcSubmissionList(username:$u, limit:20){ titleSlug timestamp }
        }`, { u: handle });
      if (!d?.matchedUser) throw new UserError('LeetCode: account not found');
      const all = (d.matchedUser.submitStatsGlobal?.acSubmissionNum ?? []).find((x: Row) => x.difficulty === 'All');
      const recent = new Set((d.recentAcSubmissionList ?? []).filter((s: Row) => Number(s.timestamp) >= since30).map((s: Row) => s.titleSlug));
      const r = d.userContestRanking?.rating;
      return {
        rating: typeof r === 'number' ? Math.round(r) : null, max_rating: null, rank: null,
        solved_total: all ? all.count : null, solved_30d: recent.size,
      };
    }
    case 'vjudge': {
      const d = await getJson(`https://vjudge.net/user/solveDetail/${enc(handle)}`, {}, 'VJudge');
      const recs = d?.acRecords;
      if (!recs || typeof recs !== 'object') throw new SourceError('VJudge sent no solved list');
      const total = Object.values(recs).reduce((n: number, list) => n + (Array.isArray(list) ? list.length : 0), 0);
      return { rating: null, max_rating: null, rank: null, solved_total: total, solved_30d: null };
    }
  }
}

async function syncAccount(acc: Row) {
  try {
    const s = await fetchStats(acc.judge, acc.handle);
    await admin.from('judge_accounts').update({
      rating: s.rating, max_rating: s.max_rating, rank: s.rank, solved_total: s.solved_total, solved_30d: s.solved_30d,
      last_synced_at: new Date().toISOString(), sync_error: null,
    }).eq('id', acc.id);
    if (s.history?.length) {
      await admin.from('rating_history').upsert(
        s.history.slice(-200).map((h) => ({ account_id: acc.id, contest: h.contest.slice(0, 200), rating: h.rating, at: h.at })),
        { onConflict: 'account_id,at', ignoreDuplicates: true });
    }
    return true;
  } catch (e) {
    await admin.from('judge_accounts').update({
      last_synced_at: new Date().toISOString(), sync_error: (e as Error).message.slice(0, 300),
    }).eq('id', acc.id);
    return false;
  }
}

// ---------- Contest calendar ----------
type CalRow = { id: string; platform: string; name: string; url: string; start_at: string; duration_seconds: number | null; source: 'auto' };

async function upcoming(platform: string): Promise<CalRow[]> {
  const iso = (s: number) => new Date(s * 1000).toISOString();
  switch (platform) {
    case 'codeforces': {
      const list = await cf('contest.list', { gym: false });
      return list.filter((c: Row) => c.phase === 'BEFORE').map((c: Row) => ({
        id: `codeforces:${c.id}`, platform, name: c.name, url: `https://codeforces.com/contests/${c.id}`,
        start_at: iso(c.startTimeSeconds), duration_seconds: c.durationSeconds, source: 'auto' as const,
      }));
    }
    case 'atcoder': {
      const html = await getText('https://atcoder.jp/contests/?lang=en', 'AtCoder');
      const start = html.indexOf('contest-table-upcoming');
      if (start < 0) return [];
      const end = html.indexOf('</table>', start);
      const out: CalRow[] = [];
      for (const row of html.slice(start, end).split('<tr').slice(2)) {
        const t = row.match(/<time[^>]*>([^<]+)<\/time>/);
        const a = row.match(/href="\/contests\/([^"]+)">([^<]+)<\/a>/);
        const d = row.match(/>\s*(\d+):(\d{2})\s*</);
        if (!t || !a) continue;
        const when = new Date(t[1].trim().replace(' ', 'T').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
        if (isNaN(when.getTime())) continue;
        out.push({
          id: `atcoder:${a[1]}`, platform, name: a[2].trim(), url: `https://atcoder.jp/contests/${a[1]}`,
          start_at: when.toISOString(), duration_seconds: d ? Number(d[1]) * 3600 + Number(d[2]) * 60 : null, source: 'auto',
        });
      }
      return out;
    }
    case 'codechef': {
      const d = await getJson('https://www.codechef.com/api/list/contests/all?sort_by=START&sorting_order=asc&offset=0&mode=all', {}, 'CodeChef');
      return (d?.future_contests ?? []).map((c: Row) => ({
        id: `codechef:${c.contest_code}`, platform, name: c.contest_name, url: `https://www.codechef.com/${c.contest_code}`,
        start_at: new Date(c.contest_start_date_iso).toISOString(),
        duration_seconds: c.contest_duration ? Number(c.contest_duration) * 60 : null, source: 'auto' as const,
      }));
    }
    case 'leetcode': {
      const d = await leetcode('{ topTwoContests { title titleSlug startTime duration } }', {});
      return (d?.topTwoContests ?? []).filter((c: Row) => c.startTime > now()).map((c: Row) => ({
        id: `leetcode:${c.titleSlug}`, platform, name: c.title, url: `https://leetcode.com/contest/${c.titleSlug}`,
        start_at: iso(c.startTime), duration_seconds: c.duration ?? null, source: 'auto' as const,
      }));
    }
  }
  return [];
}

async function cronContests() {
  const result: Record<string, number | string> = {};
  for (const p of ['codeforces', 'atcoder', 'codechef', 'leetcode']) {
    try {
      const rows = await upcoming(p);
      if (rows.length) {
        const { error } = await admin.from('contests_calendar').upsert(
          rows.map((r) => ({ ...r, updated_at: new Date().toISOString() })), { onConflict: 'id' });
        if (error) throw new Error(error.message);
      }
      result[p] = rows.length;
    } catch (e) {
      result[p] = `error: ${(e as Error).message}`;
    }
  }
  await admin.from('contests_calendar').delete().eq('source', 'auto').lt('start_at', new Date(Date.now() - 7 * 86400e3).toISOString());
  return result;
}

async function cronRatings() {
  const started = Date.now();
  const { data } = await admin.from('judge_accounts').select('id, judge, handle').eq('status', 'verified')
    .order('last_synced_at', { ascending: true, nullsFirst: true }).limit(40);
  let ok = 0, failed = 0;
  for (const acc of data ?? []) {
    if (Date.now() - started > 100_000) break;
    (await syncAccount(acc)) ? ok++ : failed++;
  }
  return { synced: ok, failed };
}

// ---------- Club contest import ----------
type ResultRow = { handle: string; rank: number; solved: number; penalty: number };

async function importContest(source: string, id: string) {
  if (!/^\d{1,9}$/.test(id)) throw new UserError('Contest id should be a number.');
  if (source === 'codeforces') {
    const st = await cf('contest.standings', { contestId: id, from: 1, count: 5000, showUnofficial: false });
    const rows: ResultRow[] = st.rows.map((r: Row) => ({
      handle: r.party.members.length === 1 ? r.party.members[0].handle : (r.party.teamName ?? r.party.members.map((m: Row) => m.handle).join(', ')),
      rank: r.rank, solved: r.problemResults.filter((p: Row) => p.points > 0).length, penalty: r.penalty ?? 0,
    }));
    const c = st.contest;
    return {
      contest: {
        title: c.name, platform: 'codeforces', external_id: id,
        url: `https://codeforces.com/${Number(id) >= 100000 ? 'gym' : 'contest'}/${id}`,
        held_on: c.startTimeSeconds ? new Date(c.startTimeSeconds * 1000).toISOString().slice(0, 10) : null,
      },
      rows,
    };
  }
  if (source === 'vjudge') {
    const d = await getJson(`https://vjudge.net/contest/rank/single/${id}`, {}, 'VJudge');
    if (!d?.participants) throw new SourceError('VJudge did not return standings. Private contests cannot be imported; upload a CSV instead.');
    type P = { handle: string; solved: number; penalty: number; wrong: Record<number, number>; done: Record<number, boolean> };
    const people = new Map<string, P>();
    for (const [pid, info] of Object.entries(d.participants as Record<string, Row>)) {
      people.set(pid, { handle: String(info[0]), solved: 0, penalty: 0, wrong: {}, done: {} });
    }
    const subs = [...(d.submissions ?? [])].sort((a: Row, b: Row) => a[3] - b[3]);
    for (const [pid, prob, accepted, time] of subs) {
      const p = people.get(String(pid));
      if (!p || p.done[prob]) continue;
      if (accepted) {
        p.done[prob] = true;
        p.solved++;
        p.penalty += Math.floor(Number(time) / 60) + 20 * (p.wrong[prob] ?? 0);
      } else {
        p.wrong[prob] = (p.wrong[prob] ?? 0) + 1;
      }
    }
    const list = [...people.values()].filter((p) => Object.keys(p.done).length || Object.keys(p.wrong).length)
      .sort((a, b) => b.solved - a.solved || a.penalty - b.penalty);
    const rows: ResultRow[] = [];
    list.forEach((p, i) => {
      const prev = rows[i - 1];
      const tie = prev && list[i - 1].solved === p.solved && list[i - 1].penalty === p.penalty;
      rows.push({ handle: p.handle, rank: tie ? prev.rank : i + 1, solved: p.solved, penalty: p.penalty });
    });
    return {
      contest: {
        title: String(d.title ?? `VJudge contest ${id}`), platform: 'vjudge', external_id: id,
        url: `https://vjudge.net/contest/${id}`,
        held_on: d.begin ? new Date(Number(d.begin)).toISOString().slice(0, 10) : null,
      },
      rows,
    };
  }
  throw new UserError('Unknown import source.');
}

// ---------- Auth ----------
async function currentUser(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new UserError('Sign in first.');
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new UserError('Your session has expired. Sign in again.');
  const { data: profile } = await admin.from('profiles').select('id, role, status').eq('id', data.user.id).single();
  if (!profile) throw new UserError('Profile not found.');
  return { user: data.user, profile, token };
}

async function requireCron(req: Request) {
  const s = req.headers.get('x-cron-secret') ?? '';
  const { data } = await admin.rpc('check_cron_secret', { s });
  if (data !== true) throw new UserError('Not allowed.');
}

// ---------- Router ----------
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  // deno-lint-ignore no-explicit-any
  let body: any = {};
  try { body = await req.json(); } catch { /* empty body */ }

  try {
    switch (body.action) {
      case 'cron-ratings':
        await requireCron(req);
        return json(await cronRatings());
      case 'cron-contests':
        await requireCron(req);
        return json(await cronContests());

      case 'verify-start': {
        const { profile } = await currentUser(req);
        const judge = body.judge as Judge;
        if (!JUDGES.includes(judge)) throw new UserError('Unknown judge.');
        const { data: acc } = await admin.from('judge_accounts').select('*').eq('profile_id', profile.id).eq('judge', judge).maybeSingle();
        if (!acc) throw new UserError('Save your handle first.');
        if (acc.status === 'verified') return json({ status: 'verified' });
        const { data: taken } = await admin.from('judge_accounts').select('id').eq('judge', judge).eq('status', 'verified')
          .ilike('handle', acc.handle).neq('id', acc.id).limit(1);
        if (taken?.length) throw new UserError('Another member has already verified this handle. Ask an admin if it is yours.');
        const pool = CHALLENGES[judge];
        const prev = acc.challenge ? JSON.parse(acc.challenge).id : null;
        const options = pool.filter((p) => p.id !== prev);
        const challenge = options[Math.floor(Math.random() * options.length)];
        const issued = new Date();
        await admin.from('judge_accounts').update({
          status: 'pending', challenge: JSON.stringify(challenge), challenge_issued_at: issued.toISOString(), note: null,
        }).eq('id', acc.id);
        return json({ status: 'pending', challenge, expiresAt: new Date(issued.getTime() + WINDOW_SECONDS * 1000).toISOString() });
      }

      case 'verify-check': {
        const { profile } = await currentUser(req);
        const judge = body.judge as Judge;
        const { data: acc } = await admin.from('judge_accounts').select('*').eq('profile_id', profile.id).eq('judge', judge).maybeSingle();
        if (!acc) throw new UserError('Save your handle first.');
        if (acc.status === 'verified') return json({ status: 'verified' });
        if (acc.status !== 'pending' || !acc.challenge || !acc.challenge_issued_at) throw new UserError('Start verification first.');
        const issued = Math.floor(new Date(acc.challenge_issued_at).getTime() / 1000);
        if (now() - issued > WINDOW_SECONDS) {
          await admin.from('judge_accounts').update({ status: 'failed', note: 'The 30-minute window ran out.' }).eq('id', acc.id);
          return json({ status: 'failed', message: 'The 30-minute window ran out. Start again to get a new problem.' });
        }
        const problem = JSON.parse(acc.challenge) as Challenge;
        let found = false;
        try {
          found = await findCompileError(judge, acc.handle, problem.id, issued - 60);
        } catch (e) {
          if (e instanceof SourceError) {
            const note = `Automatic check unavailable (${e.message}). An admin will look for your compilation error on ${problem.name}.`;
            await admin.from('judge_accounts').update({ status: 'manual_review', note }).eq('id', acc.id);
            return json({ status: 'manual_review', message: note });
          }
          throw e;
        }
        if (!found) {
          return json({
            status: 'pending',
            message: judge === 'atcoder'
              ? 'No compilation error found yet. AtCoder data can take a few minutes to arrive; check again shortly.'
              : 'No compilation error found yet. Submit code that does not compile, then check again.',
          });
        }
        const { error } = await admin.from('judge_accounts').update({
          status: 'verified', verified_at: new Date().toISOString(), note: null, last_synced_at: null,
        }).eq('id', acc.id);
        if (error) {
          await admin.from('judge_accounts').update({ status: 'failed', note: 'Another member already verified this handle.' }).eq('id', acc.id);
          throw new UserError('Another member has already verified this handle.');
        }
        await syncAccount({ ...acc, status: 'verified' });
        return json({ status: 'verified' });
      }

      case 'sync-mine': {
        const { profile } = await currentUser(req);
        const cutoff = new Date(Date.now() - 10 * 60e3).toISOString();
        const { data } = await admin.from('judge_accounts').select('id, judge, handle, last_synced_at')
          .eq('profile_id', profile.id).eq('status', 'verified');
        const due = (data ?? []).filter((a) => !a.last_synced_at || a.last_synced_at < cutoff);
        let ok = 0;
        for (const acc of due) if (await syncAccount(acc)) ok++;
        return json({ synced: ok, skipped: (data?.length ?? 0) - due.length });
      }

      case 'import': {
        const { profile, token } = await currentUser(req);
        if (profile.role !== 'admin' || profile.status !== 'approved') throw new UserError('Only admins can import contests.');
        const { contest, rows } = await importContest(String(body.source), String(body.contestId ?? '').trim());
        if (!rows.length) throw new UserError('That contest has no standings yet.');
        if (body.title) contest.title = String(body.title).slice(0, 140);
        const asUser = createClient(SUPABASE_URL, PUBLISHABLE_KEY, {
          global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false },
        });
        const { data, error } = await asUser.rpc('admin_import_results', { p_contest: contest, p_rows: rows });
        if (error) throw new UserError(error.message);
        return json({ contestId: data, rows: rows.length, title: contest.title });
      }

      default:
        return json({ error: 'Unknown action.' }, 400);
    }
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, 400);
    console.error(e);
    return json({ error: e instanceof SourceError ? e.message : 'Something went wrong on the server. Try again in a minute.' }, 502);
  }
});
