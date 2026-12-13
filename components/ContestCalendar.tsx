'use client';

import { ExternalLink, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import { JudgeIcon } from './JudgeIcon';
import { RelTime } from './RelTime';
import { PLATFORM_LABEL } from '@/lib/judges';
import { dayKey, duration, fmtDate, fmtTime } from '@/lib/format';
import type { CalendarContest } from '@/lib/types';

const PLATFORMS = ['all', 'local', 'codeforces', 'atcoder', 'codechef', 'leetcode'];

export function ContestCalendar({ contests }: { contests: CalendarContest[] }) {
  const [filter, setFilter] = useState('all');
  const groups = useMemo(() => {
    const list = contests.filter((c) => filter === 'all' || c.platform === filter);
    const map = new Map<string, CalendarContest[]>();
    for (const c of list) {
      const k = dayKey(c.start_at);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return [...map.entries()];
  }, [contests, filter]);

  return (
    <div>
      <div role="group" aria-label="Filter by platform" className="flex flex-wrap gap-2">
        {PLATFORMS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={filter === p}
            onClick={() => setFilter(p)}
            className={`btn btn-sm ${filter === p ? 'btn-primary' : 'btn-secondary'}`}
          >
            {p !== 'all' && <JudgeIcon judge={p} size={16} />}
            {p === 'all' ? 'All platforms' : PLATFORM_LABEL[p]}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-8">
        {groups.length === 0 && <p className="card p-8 text-center text-muted">No upcoming contests on this platform yet.</p>}
        {groups.map(([day, list]) => (
          <section key={day} aria-label={fmtDate(list[0].start_at, { weekday: 'long', day: 'numeric', month: 'long' })}>
            <h2 className="eyebrow mb-3">{fmtDate(list[0].start_at, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
            <ul className="grid gap-3">
              {list.map((c) => {
                const local = c.platform === 'local';
                return (
                  <li key={c.id} className={`card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5 ${local ? 'border-[color-mix(in_srgb,var(--primary)_45%,var(--line))]' : ''}`}>
                    <div className="flex items-center gap-4 sm:w-28 shrink-0">
                      <span className="num text-lg font-bold">{fmtTime(c.start_at)}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line bg-white">
                        <JudgeIcon judge={c.platform} size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-sm text-muted">
                          {PLATFORM_LABEL[c.platform] ?? c.platform}
                          {c.duration_seconds ? ` · ${duration(c.duration_seconds)}` : ''}
                          {local && c.location && (
                            <span className="inline-flex items-center gap-1"> · <MapPin size={13} aria-hidden />{c.location}</span>
                          )}
                        </p>
                        {c.note && <p className="mt-1 text-sm">{c.note}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:justify-end">
                      <RelTime iso={c.start_at} className="badge badge-primary num" />
                      {c.url && (
                        <a href={c.url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                          Open <ExternalLink size={14} aria-hidden />
                          <span className="sr-only"> {c.name}</span>
                        </a>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
