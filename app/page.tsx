import Link from 'next/link';
import { ArrowRight, CalendarDays, Megaphone, PenLine, Trophy } from 'lucide-react';
import { getSession, isApproved } from '@/lib/auth';
import { displayName, duration, fmtDate, fmtDateTime } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/judges';
import type { Achievement, Announcement, CalendarContest, ClubEvent, LeaderRow, ScoreWeights } from '@/lib/types';
import { JudgeIcon } from '@/components/JudgeIcon';
import { RelTime } from '@/components/RelTime';
import { LeaderPreview } from '@/components/LeaderPreview';
import { EmptyState } from '@/components/ui';

export const dynamic = 'force-dynamic';

type PostCard = { id: number; title: string; slug: string; excerpt: string; kind: string; published_at: string; author: { username: string; full_name: string } | null };

export default async function Home() {
  const { supabase, profile } = await getSession();
  const nowIso = new Date().toISOString();

  const [contestsRes, boardRes, membersRes, annRes, eventsRes, postsRes, fameRes, weightsRes] = await Promise.all([
    supabase.from('contests_calendar').select('*').gte('start_at', nowIso).order('start_at').limit(6),
    supabase.rpc('leaderboard').limit(8),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(2),
    supabase.from('events').select('*').gte('starts_at', nowIso).order('starts_at').limit(3),
    supabase.from('posts').select('id, title, slug, excerpt, kind, published_at, author:profiles!posts_author_id_fkey(username, full_name)').eq('status', 'published').order('published_at', { ascending: false }).limit(3),
    supabase.from('achievements').select('*').order('year', { ascending: false }).order('sort_order').limit(3),
    supabase.from('site_settings').select('value').eq('key', 'score_weights').maybeSingle(),
  ]);

  const contests = (contestsRes.data ?? []) as CalendarContest[];
  const board = ((boardRes.data ?? []) as LeaderRow[]).filter((r) => (r.score ?? 0) > 0 || r.cf_rating != null);
  const members = membersRes.count ?? 0;
  const announcements = (annRes.data ?? []) as Announcement[];
  const events = (eventsRes.data ?? []) as ClubEvent[];
  const posts = (postsRes.data ?? []) as unknown as PostCard[];
  const fame = (fameRes.data ?? []) as Achievement[];
  const w = (weightsRes.data?.value ?? { codeforces: 40, others: 20, solved: 25, club: 15 }) as ScoreWeights;
  const total = w.codeforces + w.others + w.solved + w.club || 1;
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;
  const next = contests[0];
  const signedIn = Boolean(profile);

  return (
    <>
      {/* Hero: what the club is, for whom, and the live contest feed it runs on */}
      <section className="hero on-dark" aria-labelledby="hero-title">
        <div className="wrap grid items-center gap-12 py-16 lg:grid-cols-[1.05fr_1fr] lg:min-h-[calc(100svh-4rem)]" data-enter>
          <div>
            <p className="eyebrow !text-[#9fb4e0]">Department of CSE &amp; CSIT · Shanto-Mariam University of Creative Technology</p>
            <h1 id="hero-title" className="mt-5 text-[2.5rem] leading-[1.05] sm:text-[3.25rem] lg:text-[3.5rem]">
              Competitive programming club for SMUCT students
            </h1>
            <p className="mt-6 max-w-xl text-[1.1rem] muted-on-dark">
              Link your Codeforces, AtCoder, CodeChef, LeetCode and VJudge accounts, practise in club contests, and see where you stand among your batchmates.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {signedIn ? (
                <Link href="/settings#accounts" className="btn btn-primary">Link your accounts</Link>
              ) : (
                <Link href="/signup" className="btn btn-primary">Join the club</Link>
              )}
              <Link href="/leaderboard" className="btn btn-secondary">See the leaderboard</Link>
            </div>
            <dl className="mt-10 grid gap-4 sm:grid-cols-2 max-w-xl">
              {next && (
                <div className="border-l-2 border-[#4d8dff] pl-4">
                  <dt className="eyebrow !text-[#9fb4e0]">Next contest</dt>
                  <dd className="mt-1 font-medium">
                    {next.name}
                    <span className="block text-sm muted-on-dark">{fmtDateTime(next.start_at)} Dhaka time</span>
                  </dd>
                </div>
              )}
              <div className="border-l-2 border-[#4d8dff] pl-4">
                <dt className="eyebrow !text-[#9fb4e0]">Members</dt>
                <dd className="mt-1 font-medium">
                  <span className="num text-xl">{members}</span> approved so far
                  <span className="block text-sm muted-on-dark">Open to every SMUCT student</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="app-frame" aria-label="Upcoming contests from the club calendar">
            <div className="app-frame-bar">
              <i /> <i /> <i />
              <span className="ml-2">smuct-cp / contests / upcoming</span>
            </div>
            <ul className="divide-y divide-white/[0.07]">
              {contests.length === 0 && <li className="px-5 py-8 text-sm text-[#b9c6e4]">The calendar refreshes every six hours. New contests will show here.</li>}
              {contests.map((c) => (
                <li key={c.id}>
                  <a href={c.url ?? '/contests'} target="_blank" rel="noreferrer" className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-white/[0.04]">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white">
                      <JudgeIcon judge={c.platform} size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-white">{c.name}</span>
                      <span className="block text-xs text-[#9fb0d6]">
                        {PLATFORM_LABEL[c.platform] ?? c.platform} · {fmtDateTime(c.start_at)}
                        {c.duration_seconds ? ` · ${duration(c.duration_seconds)}` : ''}
                      </span>
                    </span>
                    <RelTime iso={c.start_at} className="num shrink-0 rounded-md bg-white/[0.08] px-2 py-1 text-xs text-[#d6e2ff]" />
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/contests" className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3.5 text-sm text-[#d6e2ff] hover:bg-white/[0.04]">
              Open the full calendar <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
        </div>
      </section>

      {/* Leaderboard */}
      <section className="py-20 md:py-28" aria-labelledby="board-title">
        <div className="wrap">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h2 id="board-title" className="text-[2rem] md:text-[2.5rem]">Club leaderboard</h2>
              <p className="mt-3 text-muted">
                The score mixes Codeforces rating ({pct(w.codeforces)}), ratings on other judges ({pct(w.others)}), problems solved in the last 30 days ({pct(w.solved)}) and club contest points ({pct(w.club)}). Only verified accounts count.
              </p>
            </div>
            <Link href="/leaderboard" className="btn btn-secondary self-start md:self-auto">Full leaderboard</Link>
          </div>
          <div className="mt-8">
            {board.length ? (
              <LeaderPreview rows={board} />
            ) : (
              <EmptyState
                title="No verified members yet"
                action={<Link href={signedIn ? '/settings#accounts' : '/signup'} className="btn btn-primary">{signedIn ? 'Verify your handle' : 'Join the club'}</Link>}
              >
                Rankings appear as soon as members verify a judge account. The first verified member takes the top spot.
              </EmptyState>
            )}
          </div>
        </div>
      </section>

      {/* Verification moment */}
      <section className="border-y border-line bg-surface py-20 md:py-28" aria-labelledby="verify-title">
        <div className="wrap grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 id="verify-title" className="text-[2rem] md:text-[2.5rem]">Account verification in three steps</h2>
            <p className="mt-3 max-w-lg text-muted">Ratings only count when the account is yours. Verification takes a minute and needs no screenshots.</p>
            <ol className="mt-8 grid gap-5">
              {[
                ['Add your handle', 'Enter your username for each judge in your settings.'],
                ['Submit code that fails to compile', 'We pick an easy problem. Send any code that does not compile, within 30 minutes.'],
                ['We check your submissions', 'The site reads your recent submissions and marks the account verified.'],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="num grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary-soft font-bold text-primary">{i + 1}</span>
                  <span>
                    <span className="block font-semibold">{t}</span>
                    <span className="block text-muted">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="verdict-card app-frame text-white" aria-hidden="true">
            <div className="app-frame-bar">
              <i /> <i /> <i />
              <span className="ml-2">codeforces.com / submissions</span>
            </div>
            <div className="p-5 font-mono text-[0.82rem]">
              <div className="grid gap-3">
                <div className="v-step flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#c8d4f0]">4A · Watermelon · GNU C++17</span>
                  <span className="rounded bg-[#3a1d1d] px-2 py-0.5 text-[#ff9a8f]">Compilation error</span>
                </div>
                <div className="v-step flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#c8d4f0]">smuct-cp checks recent submissions</span>
                  <span className="text-[#9fb0d6]">found · 0.4 s</span>
                </div>
                <div className="v-step flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#c8d4f0]">Handle linked to your profile</span>
                  <span className="text-[#9fb0d6]">rating synced</span>
                </div>
              </div>
              <div className="v-badge mt-6 flex items-center gap-3 rounded-lg border border-[#2f7a52] bg-[#0f2a1d] px-4 py-3">
                <JudgeIcon judge="codeforces" size={22} />
                <span className="text-[#b6f0cc]">Codeforces account verified</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* From the club */}
      <section className="py-20 md:py-28" aria-labelledby="club-title">
        <div className="wrap">
          <h2 id="club-title" className="text-[2rem] md:text-[2.5rem]">News, events and writing from the club</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <div className="card p-6">
              <h3 className="flex items-center gap-2 text-lg"><Megaphone size={18} aria-hidden className="text-primary" /> Announcements</h3>
              <ul className="mt-4 grid gap-4">
                {announcements.length === 0 && <li className="text-muted text-sm">No announcements yet.</li>}
                {announcements.map((a) => (
                  <li key={a.id}>
                    <Link href="/events#announcements" className="group block">
                      <span className="font-semibold group-hover:text-primary transition-colors">{a.title}</span>
                      <span className="block text-xs text-muted mt-1">{a.pinned ? 'Pinned · ' : ''}{fmtDate(a.created_at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/events#announcements" className="link mt-5 inline-block text-sm">All announcements</Link>
            </div>
            <div className="card p-6">
              <h3 className="flex items-center gap-2 text-lg"><CalendarDays size={18} aria-hidden className="text-primary" /> Upcoming events</h3>
              <ul className="mt-4 grid gap-4">
                {events.length === 0 && <li className="text-muted text-sm">No events scheduled right now.</li>}
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/events#event-${e.id}`} className="group block">
                      <span className="font-semibold group-hover:text-primary transition-colors">{e.title}</span>
                      <span className="block text-xs text-muted mt-1">{fmtDateTime(e.starts_at)}{e.location ? ` · ${e.location}` : ''}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/events" className="link mt-5 inline-block text-sm">All events</Link>
            </div>
            <div className="card p-6">
              <h3 className="flex items-center gap-2 text-lg"><PenLine size={18} aria-hidden className="text-primary" /> Latest posts</h3>
              <ul className="mt-4 grid gap-4">
                {posts.length === 0 && <li className="text-muted text-sm">No posts yet. Members can write blog posts and editorials.</li>}
                {posts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/blog/${p.slug}`} className="group block">
                      <span className="font-semibold group-hover:text-primary transition-colors">{p.title}</span>
                      <span className="block text-xs text-muted mt-1">
                        {p.kind === 'editorial' ? 'Editorial' : 'Blog'} · {p.author ? displayName(p.author) : 'Member'} · {fmtDate(p.published_at)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/blog" className="link mt-5 inline-block text-sm">All posts</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Hall of fame */}
      <section className="border-t border-line bg-surface py-20 md:py-28" aria-labelledby="fame-title">
        <div className="wrap">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <h2 id="fame-title" className="text-[2rem] md:text-[2.5rem]">Hall of fame</h2>
            <Link href="/hall-of-fame" className="btn btn-secondary self-start md:self-auto">All results</Link>
          </div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {fame.length === 0 ? (
              <div className="md:col-span-3">
                <EmptyState title="Contest results are on the way">
                  ICPC, NCPC and IUPC results of SMUCT teams will be listed here.
                </EmptyState>
              </div>
            ) : (
              fame.map((a) => (
                <div key={a.id} className="card p-6">
                  <Trophy size={22} aria-hidden className="text-[var(--warn)]" />
                  <p className="eyebrow mt-4">{a.contest} · {a.year}</p>
                  <h3 className="mt-2 text-xl">{a.title}</h3>
                  {a.result && <p className="mt-1 font-semibold text-primary">{a.result}</p>}
                  {a.members.length > 0 && <p className="mt-3 text-sm text-muted">{a.team_name ? `${a.team_name}: ` : ''}{a.members.join(', ')}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {!isApproved(profile) && (
        <section className="hero on-dark" aria-labelledby="join-title">
          <div className="wrap flex flex-col gap-8 py-20 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h2 id="join-title" className="text-[2rem] md:text-[2.75rem]">Train with the club</h2>
              <p className="mt-3 muted-on-dark">
                Sign up with your student ID. SMUCT email addresses are approved as soon as the email is confirmed; other sign-ups wait for an admin.
              </p>
            </div>
            <Link href={signedIn ? '/settings' : '/signup'} className="btn btn-primary self-start md:self-auto">
              {signedIn ? 'Finish your profile' : 'Create your account'}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
