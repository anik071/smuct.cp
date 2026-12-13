import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { displayName, fmtDate } from '@/lib/format';
import { JUDGES, cfClass, judgeMeta } from '@/lib/judges';
import type { JudgeAccount, Profile } from '@/lib/types';
import { Avatar } from '@/components/Avatar';
import { JudgeIcon } from '@/components/JudgeIcon';
import { RatingChart } from '@/components/RatingChart';
import { HandleBadge } from '@/components/ui';

export const dynamic = 'force-dynamic';

async function load(username: string) {
  const { supabase, profile: viewer } = await getSession();
  const { data: profile } = await supabase.from('profiles').select('*').eq('username', username.toLowerCase()).maybeSingle<Profile>();
  return { supabase, viewer, profile };
}

export async function generateMetadata({ params }: { params: Promise<{ username: string }> }): Promise<Metadata> {
  const { profile } = await load((await params).username);
  return { title: profile ? displayName(profile) : 'Member not found' };
}

export default async function MemberPage({ params }: { params: Promise<{ username: string }> }) {
  const { supabase, viewer, profile } = await load((await params).username);
  if (!profile) notFound();

  const { data: accData } = await supabase.from('judge_accounts').select('*').eq('profile_id', profile.id);
  const accounts = ((accData ?? []) as JudgeAccount[]).sort((a, b) => JUDGES.findIndex((j) => j.id === a.judge) - JUDGES.findIndex((j) => j.id === b.judge));
  const cf = accounts.find((a) => a.judge === 'codeforces' && a.status === 'verified');

  const [{ data: hist }, { data: results }, { data: posts }] = await Promise.all([
    cf ? supabase.from('rating_history').select('at, rating, contest').eq('account_id', cf.id).order('at') : Promise.resolve({ data: [] }),
    supabase.from('club_contest_results').select('rank, solved, points, contest:club_contests(id, title, held_on, participants)').eq('profile_id', profile.id).limit(20),
    supabase.from('posts').select('title, slug, kind, published_at').eq('author_id', profile.id).eq('status', 'published').order('published_at', { ascending: false }).limit(10),
  ]);
  type ResultRow = { rank: number; solved: number; points: number; contest: { id: number; title: string; held_on: string; participants: number } | null };
  const clubResults = ((results ?? []) as unknown as ResultRow[]).filter((r) => r.contest).sort((a, b) => (b.contest!.held_on > a.contest!.held_on ? 1 : -1));
  const social = profile.social ?? {};
  const isSelf = viewer?.id === profile.id;

  return (
    <>
      <div className="border-b border-line bg-surface">
        <div className="wrap flex flex-col gap-6 py-10 md:flex-row md:items-center">
          <Avatar name={displayName(profile)} url={profile.avatar_url} size={96} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[2rem] md:text-[2.5rem]">{displayName(profile)}</h1>
              {profile.role !== 'member' && <span className="badge badge-primary capitalize">{profile.role}</span>}
              {profile.status !== 'approved' && <span className="badge badge-warn">Waiting for approval</span>}
            </div>
            <p className="mt-1 text-muted">
              @{profile.username}
              {[profile.department, profile.batch && `Batch ${profile.batch}`, profile.section && `Section ${profile.section}`].filter(Boolean).map((s) => ` · ${s}`)}
            </p>
            {profile.bio && <p className="mt-3 max-w-2xl">{profile.bio}</p>}
            <ul className="mt-3 flex flex-wrap gap-4 text-sm">
              {social.github && <li><a className="link" href={`https://github.com/${social.github}`} target="_blank" rel="noreferrer">GitHub</a></li>}
              {social.linkedin && <li><a className="link" href={social.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>}
              {social.facebook && <li><a className="link" href={social.facebook} target="_blank" rel="noreferrer">Facebook</a></li>}
              {social.website && <li><a className="link" href={social.website} target="_blank" rel="noreferrer">Website</a></li>}
            </ul>
          </div>
          {isSelf && <Link href="/settings" className="btn btn-secondary self-start">Edit profile</Link>}
        </div>
      </div>

      <div className="wrap grid gap-12 py-10 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-12">
          <section aria-labelledby="judges">
            <h2 id="judges" className="text-2xl">Judge accounts</h2>
            {accounts.length === 0 ? (
              <p className="mt-4 text-muted">No judge accounts linked yet.</p>
            ) : (
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {accounts.map((a) => {
                  const meta = judgeMeta(a.judge)!;
                  return (
                    <li key={a.id} className="card p-5">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 font-semibold"><JudgeIcon judge={a.judge} size={20} />{meta.name}</span>
                        <HandleBadge status={a.status} />
                      </div>
                      <a href={meta.profileUrl(a.handle)} target="_blank" rel="noreferrer" className="link mt-3 inline-flex items-center gap-1 font-mono text-[0.95rem]">
                        {a.handle} <ExternalLink size={13} aria-hidden />
                      </a>
                      {a.status === 'verified' && (
                        <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                          {meta.hasRating && (
                            <div>
                              <dt className="text-muted">Rating</dt>
                              <dd className={`num text-lg font-bold ${a.judge === 'codeforces' ? cfClass(a.rating) : ''}`}>{a.rating ?? '—'}</dd>
                            </div>
                          )}
                          {meta.hasRating && (
                            <div>
                              <dt className="text-muted">Best</dt>
                              <dd className="num text-lg font-bold">{a.max_rating ?? '—'}</dd>
                            </div>
                          )}
                          <div>
                            <dt className="text-muted">Solved</dt>
                            <dd className="num text-lg font-bold">{a.solved_total ?? '—'}</dd>
                          </div>
                        </dl>
                      )}
                      {a.rank && a.status === 'verified' && <p className={`mt-2 text-sm capitalize ${a.judge === 'codeforces' ? cfClass(a.rating) : 'text-muted'}`}>{a.rank}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {hist && hist.length > 1 && (
            <section aria-labelledby="chart">
              <h2 id="chart" className="text-2xl">Codeforces rating</h2>
              <div className="card mt-5 p-4 sm:p-6">
                <RatingChart points={hist as { at: string; rating: number; contest: string }[]} />
              </div>
            </section>
          )}

          <section aria-labelledby="club">
            <h2 id="club" className="text-2xl">Club contests</h2>
            {clubResults.length === 0 ? (
              <p className="mt-4 text-muted">No club contest results yet.</p>
            ) : (
              <div className="card mt-5 overflow-x-auto">
                <table className="table min-w-[520px]">
                  <thead><tr><th scope="col">Contest</th><th scope="col" className="r">Rank</th><th scope="col" className="r">Solved</th><th scope="col" className="r">Points</th></tr></thead>
                  <tbody>
                    {clubResults.map((r) => (
                      <tr key={r.contest!.id}>
                        <td><Link className="link" href={`/contests/club/${r.contest!.id}`}>{r.contest!.title}</Link><span className="block text-xs text-muted">{fmtDate(r.contest!.held_on)}</span></td>
                        <td className="r num">{r.rank} / {r.contest!.participants}</td>
                        <td className="r num">{r.solved}</td>
                        <td className="r num font-semibold">{Number(r.points).toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside aria-labelledby="writing">
          <h2 id="writing" className="text-xl">Posts</h2>
          <ul className="mt-4 grid gap-3">
            {(posts ?? []).length === 0 && <li className="text-sm text-muted">No published posts.</li>}
            {(posts ?? []).map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="card block p-4">
                  <span className="block font-semibold">{p.title}</span>
                  <span className="block text-xs text-muted">{p.kind === 'editorial' ? 'Editorial' : 'Blog'} · {p.published_at ? fmtDate(p.published_at) : ''}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-xs text-muted">Member since {fmtDate(profile.created_at, { month: 'long', year: 'numeric' })}</p>
        </aside>
      </div>
    </>
  );
}
