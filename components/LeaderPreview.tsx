import Link from 'next/link';
import { Avatar } from './Avatar';
import { cfClass } from '@/lib/judges';
import { displayName } from '@/lib/format';
import type { LeaderRow } from '@/lib/types';

export function LeaderPreview({ rows }: { rows: LeaderRow[] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="table min-w-[560px]">
        <caption className="sr-only">Top members by combined score</caption>
        <thead>
          <tr>
            <th scope="col" className="w-14">#</th>
            <th scope="col">Member</th>
            <th scope="col" className="r">Codeforces</th>
            <th scope="col" className="r">Solved, 30 days</th>
            <th scope="col" className="r">Score</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td className="num text-muted">{i + 1}</td>
              <td>
                <Link href={`/u/${r.username}`} className="flex items-center gap-3 group">
                  <Avatar name={displayName(r)} url={r.avatar_url} size={32} />
                  <span className="min-w-0">
                    <span className="block font-semibold group-hover:text-primary transition-colors truncate">{displayName(r)}</span>
                    <span className="block text-xs text-muted">
                      {[r.department, r.batch && `Batch ${r.batch}`].filter(Boolean).join(' · ') || `@${r.username}`}
                    </span>
                  </span>
                </Link>
              </td>
              <td className={`r num font-semibold ${cfClass(r.cf_rating)}`}>{r.cf_rating ?? '—'}</td>
              <td className="r num">{r.solved_30d}</td>
              <td className="r num font-semibold">{r.score ?? 0}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
