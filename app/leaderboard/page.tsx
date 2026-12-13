import type { Metadata } from 'next';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import type { LeaderRow, ScoreWeights } from '@/lib/types';
import { LeaderboardTable } from '@/components/LeaderboardTable';
import { EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Leaderboard' };
export const dynamic = 'force-dynamic';

export default async function LeaderboardPage() {
  const { supabase, profile } = await getSession();
  const [{ data }, { data: wRow }] = await Promise.all([
    supabase.rpc('leaderboard'),
    supabase.from('site_settings').select('value').eq('key', 'score_weights').maybeSingle(),
  ]);
  const rows = (data ?? []) as LeaderRow[];
  const w = (wRow?.value ?? { codeforces: 40, others: 20, solved: 25, club: 15 }) as ScoreWeights;
  const total = w.codeforces + w.others + w.solved + w.club || 1;
  const pct = (n: number) => Math.round((n / total) * 100);

  return (
    <>
      <PageHeader eyebrow="Rankings" title="Club leaderboard">
        Every approved member, ranked by a combined score out of 100. Each part is measured against the best member in the club.
      </PageHeader>
      <div className="wrap py-10">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Codeforces rating', pct(w.codeforces)],
            ['AtCoder, CodeChef and LeetCode ratings', pct(w.others)],
            ['Problems solved, last 30 days', pct(w.solved)],
            ['Club contest points, last 12 months', pct(w.club)],
          ].map(([label, value]) => (
            <div key={label} className="card px-5 py-4">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="num mt-1 text-2xl font-bold">{value}%</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10">
          {rows.length ? (
            <LeaderboardTable rows={rows} />
          ) : (
            <EmptyState
              title="No approved members yet"
              action={<Link className="btn btn-primary" href={profile ? '/settings#accounts' : '/signup'}>{profile ? 'Verify a handle' : 'Join the club'}</Link>}
            >
              Members appear here once an admin approves them. Ratings count after a handle is verified.
            </EmptyState>
          )}
        </div>
        <p className="mt-6 text-sm text-muted">Ratings refresh every 30 minutes from each judge&apos;s public data. Unverified handles are not counted.</p>
      </div>
    </>
  );
}
