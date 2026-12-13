import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/judges';
import { PageHeader } from '@/components/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Club contest standings' };

type Result = { id: number; handle: string; rank: number; solved: number; penalty: number; points: number; member: { username: string; full_name: string } | null };

export default async function ClubContestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const { supabase } = await getSession();
  const [{ data: contest }, { data: results }] = await Promise.all([
    supabase.from('club_contests').select('*').eq('id', id).maybeSingle(),
    supabase.from('club_contest_results').select('id, handle, rank, solved, penalty, points, member:profiles(username, full_name)').eq('contest_id', id).order('rank'),
  ]);
  if (!contest) notFound();
  const rows = (results ?? []) as unknown as Result[];

  return (
    <>
      <PageHeader
        eyebrow={`${PLATFORM_LABEL[contest.platform] ?? contest.platform} · ${fmtDate(contest.held_on)}`}
        title={contest.title}
        actions={contest.url ? <a className="btn btn-secondary" href={contest.url} target="_blank" rel="noreferrer">Open contest <ExternalLink size={15} aria-hidden /></a> : undefined}
      >
        {contest.participants} participants. Points: 100 for first place, scaled down by rank; zero solved earns zero.
      </PageHeader>
      <div className="wrap py-10">
        <div className="card overflow-x-auto">
          <table className="table min-w-[640px]">
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Participant</th>
                <th scope="col" className="r">Solved</th>
                <th scope="col" className="r">Penalty</th>
                <th scope="col" className="r">Points</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="num">{r.rank}</td>
                  <td>
                    {r.member ? (
                      <Link className="link" href={`/u/${r.member.username}`}>{r.member.full_name || r.member.username}</Link>
                    ) : (
                      <span>{r.handle}</span>
                    )}
                    {r.member && <span className="ml-2 text-xs text-muted">{r.handle}</span>}
                  </td>
                  <td className="r num">{r.solved}</td>
                  <td className="r num">{r.penalty}</td>
                  <td className="r num font-semibold">{Number(r.points).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-sm text-muted">Participants without a matching verified handle are listed by their contest name and earn no leaderboard points.</p>
      </div>
    </>
  );
}
