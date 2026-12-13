import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { requireAdmin } from '@/lib/auth';
import { fmtDate, fmtDateTime, toDhakaInput } from '@/lib/format';
import { judgeMeta, PLATFORM_LABEL } from '@/lib/judges';
import type { AboutSettings, Achievement, Announcement, ClubEvent, ScoreWeights } from '@/lib/types';
import { ImportPanel, MediaUpload } from '@/components/admin/ImportPanel';
import { JudgeIcon } from '@/components/JudgeIcon';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice, PageHeader } from '@/components/ui';
import {
  deleteRow, reviewPost, saveAbout, saveAchievement, saveAnnouncement, saveEvent, saveLocalContest, saveWeights,
  setHandleStatus, setMemberRole, setMemberStatus,
} from './actions';

export const metadata: Metadata = { title: 'Admin panel' };
export const dynamic = 'force-dynamic';

const TABS = [
  ['members', 'Members'],
  ['handles', 'Handle checks'],
  ['posts', 'Post reviews'],
  ['content', 'Events and news'],
  ['contests', 'Contests'],
  ['fame', 'Hall of fame'],
  ['settings', 'Site settings'],
] as const;

type Member = { id: string; username: string; full_name: string; email: string; phone: string | null; student_id: string | null; batch: string | null; section: string | null; department: string | null; role: string; status: string; created_at: string; email_confirmed: boolean };

function Del({ table, id, label = 'Delete' }: { table: string; id: string | number; label?: string }) {
  return (
    <form action={deleteRow}>
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <button className="btn btn-ghost btn-sm text-bad">{label}</button>
    </form>
  );
}

function Text({ label, name, defaultValue, type = 'text', required, hint }: { label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean; hint?: string }) {
  return (
    <div className="field">
      <label htmlFor={`a-${name}`}>{label}{!required && <span className="font-normal text-muted"> (optional)</span>}</label>
      <input id={`a-${name}`} name={name} type={type} className="input" defaultValue={defaultValue ?? ''} required={required} />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; done?: string; error?: string; edit?: string; type?: string }> }) {
  const sp = await searchParams;
  const tab = TABS.some(([k]) => k === sp.tab) ? sp.tab! : 'members';
  const { supabase, user } = await requireAdmin();

  const [{ count: pendingMembers }, { count: pendingHandles }, { count: pendingPosts }] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('judge_accounts').select('id', { count: 'exact', head: true }).eq('status', 'manual_review'),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  const counts: Record<string, number> = { members: pendingMembers ?? 0, handles: pendingHandles ?? 0, posts: pendingPosts ?? 0 };

  return (
    <>
      <PageHeader eyebrow="Admin" title="Admin panel">Approve members, check handles, review posts and keep the club pages up to date.</PageHeader>
      <div className="wrap py-8">
        <nav aria-label="Admin sections" className="flex gap-2 overflow-x-auto pb-2">
          {TABS.map(([k, label]) => (
            <Link key={k} href={`/admin?tab=${k}`} aria-current={tab === k ? 'page' : undefined} className={`btn btn-sm shrink-0 ${tab === k ? 'btn-primary' : 'btn-secondary'}`}>
              {label}
              {counts[k] ? <span className="badge badge-warn num">{counts[k]}</span> : null}
            </Link>
          ))}
        </nav>
        <div className="mt-6 grid gap-3">
          {sp.done && <Notice kind="ok">{sp.done}</Notice>}
          {sp.error && <Notice kind="bad">{sp.error}</Notice>}
        </div>
        <div className="mt-6">
          {tab === 'members' && <MembersTab supabase={supabase} selfId={user.id} />}
          {tab === 'handles' && <HandlesTab supabase={supabase} />}
          {tab === 'posts' && <PostsTab supabase={supabase} />}
          {tab === 'content' && <ContentTab supabase={supabase} userId={user.id} edit={sp.edit} type={sp.type} />}
          {tab === 'contests' && <ContestsTab supabase={supabase} />}
          {tab === 'fame' && <FameTab supabase={supabase} edit={sp.edit} />}
          {tab === 'settings' && <SettingsTab supabase={supabase} />}
        </div>
      </div>
    </>
  );
}

type SB = Awaited<ReturnType<typeof requireAdmin>>['supabase'];

async function MembersTab({ supabase, selfId }: { supabase: SB; selfId: string }) {
  const { data, error } = await supabase.rpc('admin_members');
  if (error) return <Notice kind="bad">{error.message}</Notice>;
  const members = (data ?? []) as Member[];
  return (
    <div className="card overflow-x-auto">
      <table className="table min-w-[980px]">
        <caption className="sr-only">All members, pending first</caption>
        <thead>
          <tr><th scope="col">Member</th><th scope="col">Student details</th><th scope="col">Contact</th><th scope="col">Status</th><th scope="col">Role</th><th scope="col">Actions</th></tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.id}>
              <td>
                <Link href={`/u/${m.username}`} className="link font-semibold">{m.full_name || m.username}</Link>
                <span className="block text-xs text-muted">@{m.username} · joined {fmtDate(m.created_at)}</span>
              </td>
              <td className="text-sm">{[m.student_id && `ID ${m.student_id}`, m.department, m.batch && `Batch ${m.batch}`, m.section && `Sec ${m.section}`].filter(Boolean).join(' · ') || '—'}</td>
              <td className="text-sm">
                {m.email}
                {!m.email_confirmed && <span className="badge badge-warn ml-1">email not confirmed</span>}
                {m.phone && <span className="block text-muted">{m.phone}</span>}
              </td>
              <td><span className={`badge ${m.status === 'approved' ? 'badge-ok' : m.status === 'pending' ? 'badge-warn' : 'badge-bad'}`}>{m.status}</span></td>
              <td>
                <form action={setMemberRole} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={m.id} />
                  <label htmlFor={`role-${m.id}`} className="sr-only">Role for {m.username}</label>
                  <select id={`role-${m.id}`} name="role" defaultValue={m.role} className="input !min-h-9 !py-1 w-28 text-sm" disabled={m.id === selfId}>
                    <option value="member">member</option>
                    <option value="mentor">mentor</option>
                    <option value="admin">admin</option>
                  </select>
                  {m.id !== selfId && <SubmitButton className="btn btn-ghost btn-sm" pendingText="…">Set</SubmitButton>}
                </form>
              </td>
              <td>
                <div className="flex flex-wrap gap-1">
                  {m.status !== 'approved' && (
                    <form action={setMemberStatus}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value="approved" /><SubmitButton className="btn btn-primary btn-sm" pendingText="…">Approve</SubmitButton></form>
                  )}
                  {m.status === 'pending' && (
                    <form action={setMemberStatus}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value="rejected" /><SubmitButton className="btn btn-ghost btn-sm text-bad" pendingText="…">Reject</SubmitButton></form>
                  )}
                  {m.status === 'approved' && m.id !== selfId && (
                    <form action={setMemberStatus}><input type="hidden" name="id" value={m.id} /><input type="hidden" name="status" value="suspended" /><SubmitButton className="btn btn-ghost btn-sm text-bad" pendingText="…">Suspend</SubmitButton></form>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function HandlesTab({ supabase }: { supabase: SB }) {
  const { data } = await supabase
    .from('judge_accounts')
    .select('id, judge, handle, status, note, challenge, challenge_issued_at, profile:profiles(username, full_name)')
    .in('status', ['manual_review', 'pending'])
    .order('challenge_issued_at', { ascending: false });
  type Row = { id: number; judge: string; handle: string; status: string; note: string | null; challenge: string | null; challenge_issued_at: string | null; profile: { username: string; full_name: string } | null };
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return <p className="card p-8 text-center text-muted">No handles waiting for a check.</p>;
  return (
    <ul className="grid gap-4">
      {rows.map((r) => {
        const meta = judgeMeta(r.judge)!;
        const ch = r.challenge ? (JSON.parse(r.challenge) as { name: string; url: string }) : null;
        return (
          <li key={r.id} className="card grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <JudgeIcon judge={r.judge} size={18} /> {meta.name}:
                <a className="link font-mono" href={meta.profileUrl(r.handle)} target="_blank" rel="noreferrer">{r.handle}</a>
                <span className="text-muted font-normal">for {r.profile ? <Link className="link" href={`/u/${r.profile.username}`}>{r.profile.full_name || r.profile.username}</Link> : 'unknown member'}</span>
                <span className={`badge ${r.status === 'manual_review' ? 'badge-warn' : 'badge-primary'}`}>{r.status === 'manual_review' ? 'needs a manual check' : 'member is verifying'}</span>
              </p>
              {ch && (
                <p className="mt-2 text-sm text-muted">
                  Look for a compilation error on <a className="link" href={ch.url} target="_blank" rel="noreferrer">{ch.name}</a>
                  {r.challenge_issued_at && <> submitted after {fmtDateTime(r.challenge_issued_at)}</>}.
                </p>
              )}
              {r.note && <p className="mt-1 text-sm text-muted">{r.note}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <form action={setHandleStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="verified" /><SubmitButton className="btn btn-primary btn-sm" pendingText="…">Mark verified</SubmitButton></form>
              <form action={setHandleStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value="failed" /><SubmitButton className="btn btn-secondary btn-sm" pendingText="…">Not found</SubmitButton></form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

async function PostsTab({ supabase }: { supabase: SB }) {
  const { data } = await supabase
    .from('posts')
    .select('id, title, slug, excerpt, kind, updated_at, author:profiles!posts_author_id_fkey(username, full_name)')
    .eq('status', 'pending')
    .order('updated_at');
  type Row = { id: number; title: string; slug: string; excerpt: string; kind: string; updated_at: string; author: { username: string; full_name: string } | null };
  const rows = (data ?? []) as unknown as Row[];
  if (!rows.length) return <p className="card p-8 text-center text-muted">No posts waiting for review.</p>;
  return (
    <ul className="grid gap-4">
      {rows.map((p) => (
        <li key={p.id} className="card grid gap-4 p-5">
          <div>
            <p className="eyebrow">{p.kind} · sent {fmtDate(p.updated_at)} by {p.author?.full_name || p.author?.username}</p>
            <h3 className="mt-2 text-lg">{p.title}</h3>
            {p.excerpt && <p className="mt-1 text-muted">{p.excerpt}</p>}
            <Link href={`/blog/${p.slug}`} className="link mt-2 inline-flex items-center gap-1 text-sm" target="_blank">Read the post <ExternalLink size={13} aria-hidden /></Link>
          </div>
          <div className="flex flex-col gap-3 md:flex-row md:items-end">
            <form action={reviewPost}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="decision" value="publish" /><SubmitButton pendingText="Publishing…">Publish</SubmitButton></form>
            <form action={reviewPost} className="flex flex-1 flex-col gap-2 md:flex-row md:items-end">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="decision" value="reject" />
              <div className="field flex-1">
                <label htmlFor={`note-${p.id}`}>Note for the author</label>
                <input id={`note-${p.id}`} name="note" className="input" placeholder="What should change before it can go live?" />
              </div>
              <SubmitButton className="btn btn-secondary" pendingText="Sending…">Ask for changes</SubmitButton>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}

async function ContentTab({ supabase, userId, edit, type }: { supabase: SB; userId: string; edit?: string; type?: string }) {
  const [{ data: ev }, { data: an }] = await Promise.all([
    supabase.from('events').select('*').order('starts_at', { ascending: false }).limit(30),
    supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(30),
  ]);
  const events = (ev ?? []) as ClubEvent[];
  const anns = (an ?? []) as Announcement[];
  const e = type === 'event' ? events.find((x) => String(x.id) === edit) : undefined;
  const a = type === 'announcement' ? anns.find((x) => String(x.id) === edit) : undefined;

  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="ev-form" className="grid content-start gap-5">
        <h2 id="ev-form" className="text-xl">{e ? 'Edit event' : 'Add an event'}</h2>
        <form action={saveEvent} className="card grid gap-4 p-6" key={e?.id ?? 'new-event'}>
          {e && <input type="hidden" name="id" value={e.id} />}
          <Text label="Title" name="title" required defaultValue={e?.title} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="field">
              <label htmlFor="a-kind">Type</label>
              <select id="a-kind" name="kind" className="input" defaultValue={e?.kind ?? 'session'}>
                <option value="session">Training session</option>
                <option value="workshop">Workshop</option>
                <option value="contest">Contest</option>
                <option value="meetup">Meetup</option>
                <option value="other">Other</option>
              </select>
            </div>
            <Text label="Location" name="location" defaultValue={e?.location} />
            <Text label="Starts (Dhaka time)" name="starts_at" type="datetime-local" required defaultValue={toDhakaInput(e?.starts_at)} />
            <Text label="Ends (Dhaka time)" name="ends_at" type="datetime-local" defaultValue={toDhakaInput(e?.ends_at)} />
          </div>
          <Text label="Registration link" name="registration_url" defaultValue={e?.registration_url} />
          <Text label="Cover image address" name="cover_url" defaultValue={e?.cover_url} hint="Upload below, then paste the address here." />
          <div className="field">
            <label htmlFor="a-description">Description <span className="font-normal text-muted">(Markdown)</span></label>
            <textarea id="a-description" name="description" className="input" defaultValue={e?.description} />
          </div>
          <div className="flex gap-2">
            <SubmitButton>{e ? 'Save event' : 'Add event'}</SubmitButton>
            {e && <Link className="btn btn-ghost" href="/admin?tab=content">Cancel</Link>}
          </div>
        </form>
        <MediaUpload userId={userId} />
        <ul className="grid gap-2">
          {events.map((x) => (
            <li key={x.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
              <span><span className="font-semibold">{x.title}</span><span className="block text-xs text-muted">{fmtDateTime(x.starts_at)}</span></span>
              <span className="flex gap-1">
                <Link className="btn btn-ghost btn-sm" href={`/admin?tab=content&type=event&edit=${x.id}`}>Edit</Link>
                <Del table="events" id={x.id} />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="an-form" className="grid content-start gap-5">
        <h2 id="an-form" className="text-xl">{a ? 'Edit announcement' : 'Post an announcement'}</h2>
        <form action={saveAnnouncement} className="card grid gap-4 p-6" key={a?.id ?? 'new-ann'}>
          {a && <input type="hidden" name="id" value={a.id} />}
          <Text label="Title" name="title" required defaultValue={a?.title} />
          <div className="field">
            <label htmlFor="a-body">Message <span className="font-normal text-muted">(Markdown)</span></label>
            <textarea id="a-body" name="body" className="input" defaultValue={a?.body} />
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
            <input type="checkbox" name="pinned" defaultChecked={a?.pinned} className="h-5 w-5 accent-[var(--primary)]" /> Pin to the top
          </label>
          <div className="flex gap-2">
            <SubmitButton>{a ? 'Save announcement' : 'Post announcement'}</SubmitButton>
            {a && <Link className="btn btn-ghost" href="/admin?tab=content">Cancel</Link>}
          </div>
        </form>
        <ul className="grid gap-2">
          {anns.map((x) => (
            <li key={x.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
              <span><span className="font-semibold">{x.title}</span><span className="block text-xs text-muted">{x.pinned ? 'Pinned · ' : ''}{fmtDate(x.created_at)}</span></span>
              <span className="flex gap-1">
                <Link className="btn btn-ghost btn-sm" href={`/admin?tab=content&type=announcement&edit=${x.id}`}>Edit</Link>
                <Del table="announcements" id={x.id} />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

async function ContestsTab({ supabase }: { supabase: SB }) {
  const [{ data: local }, { data: club }] = await Promise.all([
    supabase.from('contests_calendar').select('*').eq('source', 'manual').order('start_at', { ascending: false }).limit(30),
    supabase.from('club_contests').select('id, title, platform, held_on, participants').order('held_on', { ascending: false }).limit(30),
  ]);
  return (
    <div className="grid gap-10">
      <section aria-labelledby="imp">
        <h2 id="imp" className="text-xl">Club contest results</h2>
        <p className="mt-1 text-sm text-muted">Imported standings give leaderboard points: 100 × (participants − rank + 1) ÷ participants, and zero for no solves. Importing the same VJudge or Codeforces contest again replaces its results.</p>
        <div className="mt-5"><ImportPanel /></div>
        <ul className="mt-6 grid gap-2">
          {(club ?? []).map((c) => (
            <li key={c.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
              <span><Link className="link font-semibold" href={`/contests/club/${c.id}`}>{c.title}</Link><span className="block text-xs text-muted">{PLATFORM_LABEL[c.platform] ?? c.platform} · {fmtDate(c.held_on)} · {c.participants} rows</span></span>
              <Del table="club_contests" id={c.id} />
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="loc" className="grid gap-5 lg:grid-cols-2">
        <div>
          <h2 id="loc" className="text-xl">Add a local contest to the calendar</h2>
          <p className="mt-1 text-sm text-muted">For IUPCs, NCPC, ICPC Dhaka regional or on-campus contests. Online judges are added automatically every six hours.</p>
          <form action={saveLocalContest} className="card mt-5 grid gap-4 p-6">
            <Text label="Name" name="name" required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Text label="Starts (Dhaka time)" name="start_at" type="datetime-local" required />
              <Text label="Length in hours" name="hours" type="number" />
            </div>
            <Text label="Venue" name="location" />
            <Text label="Link" name="url" />
            <Text label="Note" name="note" hint="Registration deadline, team size and so on." />
            <div><SubmitButton>Add to calendar</SubmitButton></div>
          </form>
        </div>
        <div>
          <h3 className="text-lg">Local contests</h3>
          <ul className="mt-4 grid gap-2">
            {(local ?? []).length === 0 && <li className="text-sm text-muted">None yet.</li>}
            {(local ?? []).map((c) => (
              <li key={c.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
                <span><span className="font-semibold">{c.name}</span><span className="block text-xs text-muted">{fmtDateTime(c.start_at)}{c.location ? ` · ${c.location}` : ''}</span></span>
                <Del table="contests_calendar" id={c.id} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

async function FameTab({ supabase, edit }: { supabase: SB; edit?: string }) {
  const { data } = await supabase.from('achievements').select('*').order('year', { ascending: false }).order('sort_order');
  const items = (data ?? []) as Achievement[];
  const a = items.find((x) => String(x.id) === edit);
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <form action={saveAchievement} className="card grid content-start gap-4 p-6" key={a?.id ?? 'new'}>
        <h2 className="text-xl">{a ? 'Edit result' : 'Add a result'}</h2>
        {a && <input type="hidden" name="id" value={a.id} />}
        <Text label="Title" name="title" required defaultValue={a?.title} hint="For example: ICPC Dhaka Regional onsite" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Contest" name="contest" required defaultValue={a?.contest} hint="ICPC, NCPC, IUPC…" />
          <Text label="Year" name="year" type="number" required defaultValue={a?.year ?? new Date().getFullYear()} />
          <Text label="Result" name="result" defaultValue={a?.result} hint="Rank 37, Honourable mention…" />
          <Text label="Team name" name="team_name" defaultValue={a?.team_name} />
        </div>
        <Text label="Members" name="members" defaultValue={a?.members.join(', ')} hint="Separate names with commas." />
        <Text label="Details" name="description" defaultValue={a?.description} />
        <Text label="Order within the year" name="sort_order" type="number" defaultValue={a?.sort_order ?? 0} />
        <div className="flex gap-2">
          <SubmitButton>{a ? 'Save result' : 'Add result'}</SubmitButton>
          {a && <Link className="btn btn-ghost" href="/admin?tab=fame">Cancel</Link>}
        </div>
      </form>
      <ul className="grid content-start gap-2">
        {items.length === 0 && <li className="text-sm text-muted">No results yet.</li>}
        {items.map((x) => (
          <li key={x.id} className="card flex flex-wrap items-center justify-between gap-2 p-3">
            <span><span className="font-semibold">{x.title}</span><span className="block text-xs text-muted">{x.contest} · {x.year}{x.result ? ` · ${x.result}` : ''}</span></span>
            <span className="flex gap-1">
              <Link className="btn btn-ghost btn-sm" href={`/admin?tab=fame&edit=${x.id}`}>Edit</Link>
              <Del table="achievements" id={x.id} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

async function SettingsTab({ supabase }: { supabase: SB }) {
  const { data } = await supabase.from('site_settings').select('key, value').in('key', ['about', 'score_weights']);
  const about = (data?.find((d) => d.key === 'about')?.value ?? {}) as Partial<AboutSettings>;
  const w = (data?.find((d) => d.key === 'score_weights')?.value ?? { codeforces: 40, others: 20, solved: 25, club: 15 }) as ScoreWeights;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
      <form action={saveAbout} className="card grid content-start gap-4 p-6">
        <h2 className="text-xl">About page</h2>
        <div className="field">
          <label htmlFor="a-intro">Introduction</label>
          <textarea id="a-intro" name="intro" className="input" defaultValue={about.intro} />
        </div>
        <div className="field">
          <label htmlFor="a-mission">What the club does</label>
          <textarea id="a-mission" name="mission" className="input" defaultValue={about.mission} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Text label="Facebook page URL" name="facebook" defaultValue={about.facebook} />
          <Text label="Contact email" name="email" type="email" defaultValue={about.email} />
        </div>
        <div className="field">
          <label htmlFor="a-committee">Committee</label>
          <textarea id="a-committee" name="committee" className="input font-mono text-sm" defaultValue={(about.committee ?? []).map((m) => `${m.name} - ${m.role}`).join('\n')} />
          <p className="hint">One person per line: Name - Role</p>
        </div>
        <div><SubmitButton>Save about page</SubmitButton></div>
      </form>
      <form action={saveWeights} className="card grid content-start gap-4 p-6">
        <h2 className="text-xl">Leaderboard score weights</h2>
        <p className="text-sm text-muted">Weights are relative; the page shows each as a share of the total.</p>
        <Text label="Codeforces rating" name="codeforces" type="number" required defaultValue={w.codeforces} />
        <Text label="AtCoder, CodeChef and LeetCode ratings" name="others" type="number" required defaultValue={w.others} />
        <Text label="Problems solved, last 30 days" name="solved" type="number" required defaultValue={w.solved} />
        <Text label="Club contest points" name="club" type="number" required defaultValue={w.club} />
        <div><SubmitButton>Save weights</SubmitButton></div>
      </form>
    </div>
  );
}
