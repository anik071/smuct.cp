import type { Metadata } from 'next';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { PLATFORM_LABEL } from '@/lib/judges';
import type { CalendarContest } from '@/lib/types';
import { ContestCalendar } from '@/components/ContestCalendar';
import { PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Contest calendar' };
export const dynamic = 'force-dynamic';

type ClubContest = { id: number; title: string; platform: string; held_on: string; participants: number };

export default async function ContestsPage() {
  const { supabase } = await getSession();
  const since = new Date(Date.now() - 3 * 3600e3).toISOString();
  const [{ data: cal }, { data: club }] = await Promise.all([
    supabase.from('contests_calendar').select('*').gte('start_at', since).order('start_at').limit(80),
    supabase.from('club_contests').select('id, title, platform, held_on, participants').order('held_on', { ascending: false }).limit(30),
  ]);
  const contests = (cal ?? []) as CalendarContest[];
  const clubContests = (club ?? []) as ClubContest[];

  return (
    <>
      <PageHeader eyebrow="Calendar" title="Upcoming contests">
        Codeforces, AtCoder, CodeChef and LeetCode rounds, plus local contests added by the club. Times are in Dhaka time.
      </PageHeader>
      <div className="wrap grid gap-12 py-10 lg:grid-cols-[1fr_340px]">
        <ContestCalendar contests={contests} />
        <aside aria-labelledby="club-contests">
          <h2 id="club-contests" className="text-xl">Club contest results</h2>
          <p className="mt-1 text-sm text-muted">Standings from club practice contests. Each one adds points to the leaderboard.</p>
          <ul className="mt-4 grid gap-3">
            {clubContests.length === 0 && <li className="card p-5 text-sm text-muted">No club contests imported yet.</li>}
            {clubContests.map((c) => (
              <li key={c.id}>
                <Link href={`/contests/club/${c.id}`} className="card block p-4">
                  <span className="block font-semibold">{c.title}</span>
                  <span className="block text-sm text-muted">{PLATFORM_LABEL[c.platform] ?? c.platform} · {fmtDate(c.held_on)} · {c.participants} participants</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
