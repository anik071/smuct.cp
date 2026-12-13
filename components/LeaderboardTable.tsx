'use client';

import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Avatar } from './Avatar';
import { cfClass } from '@/lib/judges';
import { displayName } from '@/lib/format';
import type { LeaderRow } from '@/lib/types';

type Key = 'score' | 'cf_rating' | 'ac_rating' | 'cc_rating' | 'lc_rating' | 'solved_30d' | 'club_points';
const COLS: { key: Key; label: string; short: string }[] = [
  { key: 'cf_rating', label: 'Codeforces rating', short: 'Codeforces' },
  { key: 'ac_rating', label: 'AtCoder rating', short: 'AtCoder' },
  { key: 'cc_rating', label: 'CodeChef rating', short: 'CodeChef' },
  { key: 'lc_rating', label: 'LeetCode contest rating', short: 'LeetCode' },
  { key: 'solved_30d', label: 'Problems solved in the last 30 days', short: 'Solved, 30 d' },
  { key: 'club_points', label: 'Club contest points, last 12 months', short: 'Club points' },
  { key: 'score', label: 'Combined score', short: 'Score' },
];

export function LeaderboardTable({ rows }: { rows: LeaderRow[] }) {
  const [sort, setSort] = useState<Key>('score');
  const [dept, setDept] = useState('all');
  const [batch, setBatch] = useState('all');
  const [q, setQ] = useState('');

  const batches = useMemo(() => [...new Set(rows.map((r) => r.batch).filter(Boolean) as string[])].sort(), [rows]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows
      .filter((r) => dept === 'all' || r.department === dept)
      .filter((r) => batch === 'all' || r.batch === batch)
      .filter((r) => !term || r.username.includes(term) || r.full_name.toLowerCase().includes(term) || r.cf_handle?.toLowerCase().includes(term))
      .sort((a, b) => (Number(b[sort] ?? -1) - Number(a[sort] ?? -1)) || (Number(b.score ?? 0) - Number(a.score ?? 0)));
  }, [rows, sort, dept, batch, q]);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="field sm:w-64">
          <label htmlFor="lb-q">Search</label>
          <input id="lb-q" className="input" placeholder="Name, username or handle" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="field sm:w-40">
          <label htmlFor="lb-dept">Department</label>
          <select id="lb-dept" className="input" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="all">All</option>
            <option value="CSE">CSE</option>
            <option value="CSIT">CSIT</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div className="field sm:w-40">
          <label htmlFor="lb-batch">Batch</label>
          <select id="lb-batch" className="input" value={batch} onChange={(e) => setBatch(e.target.value)}>
            <option value="all">All</option>
            {batches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <p className="text-sm text-muted sm:ml-auto sm:pb-3" aria-live="polite">{shown.length} of {rows.length} members</p>
      </div>

      <div className="card mt-6 overflow-x-auto">
        <table className="table min-w-[880px]">
          <caption className="sr-only">Club leaderboard, sorted by {COLS.find((c) => c.key === sort)?.label}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-14">#</th>
              <th scope="col">Member</th>
              {COLS.map((c) => (
                <th key={c.key} scope="col" className="r" aria-sort={sort === c.key ? 'descending' : 'none'}>
                  <button
                    type="button"
                    onClick={() => setSort(c.key)}
                    title={c.label}
                    className={`inline-flex items-center gap-1 uppercase tracking-[0.04em] min-h-8 ${sort === c.key ? 'text-primary' : 'hover:text-ink'}`}
                  >
                    {c.short}
                    {sort === c.key && <ArrowDown size={13} aria-hidden />}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.id}>
                <td className="num text-muted">{i + 1}</td>
                <td>
                  <Link href={`/u/${r.username}`} className="flex items-center gap-3 group">
                    <Avatar name={displayName(r)} url={r.avatar_url} size={32} />
                    <span className="min-w-0">
                      <span className="block font-semibold group-hover:text-primary transition-colors">{displayName(r)}</span>
                      <span className="block text-xs text-muted">
                        {[r.department, r.batch && `Batch ${r.batch}`, r.section && `Sec ${r.section}`].filter(Boolean).join(' · ') || `@${r.username}`}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className={`r num font-semibold ${cfClass(r.cf_rating)}`}>{r.cf_rating ?? '—'}</td>
                <td className="r num">{r.ac_rating ?? '—'}</td>
                <td className="r num">{r.cc_rating ?? '—'}</td>
                <td className="r num">{r.lc_rating ?? '—'}</td>
                <td className="r num">{r.solved_30d}</td>
                <td className="r num">{Number(r.club_points).toFixed(0)}</td>
                <td className="r num font-bold">{r.score ?? 0}</td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={9} className="py-10 text-center text-muted">No members match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
