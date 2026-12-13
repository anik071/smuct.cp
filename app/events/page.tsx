import type { Metadata } from 'next';
import { CalendarDays, ExternalLink, MapPin, Pin } from 'lucide-react';
import { getSession } from '@/lib/auth';
import { fmtDate, fmtDateTime, fmtTime } from '@/lib/format';
import type { Announcement, ClubEvent } from '@/lib/types';
import { Markdown } from '@/components/Markdown';
import { EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Events and announcements' };
export const dynamic = 'force-dynamic';

const KIND: Record<string, string> = { workshop: 'Workshop', contest: 'Contest', session: 'Training session', meetup: 'Meetup', other: 'Event' };

function EventCard({ e }: { e: ClubEvent }) {
  return (
    <article id={`event-${e.id}`} className="card overflow-hidden">
      {e.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.cover_url} alt="" className="aspect-[16/7] w-full object-cover" />
      )}
      <div className="p-6">
        <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
          <span className="badge badge-primary">{KIND[e.kind] ?? 'Event'}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays size={14} aria-hidden />{fmtDateTime(e.starts_at)}{e.ends_at ? ` – ${fmtTime(e.ends_at)}` : ''}</span>
          {e.location && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden />{e.location}</span>}
        </p>
        <h3 className="mt-3 text-xl">{e.title}</h3>
        {e.description && <div className="mt-3"><Markdown className="prose text-[0.98rem]">{e.description}</Markdown></div>}
        {e.registration_url && (
          <a href={e.registration_url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm mt-5">
            Register <ExternalLink size={14} aria-hidden /><span className="sr-only"> for {e.title}</span>
          </a>
        )}
      </div>
    </article>
  );
}

export default async function EventsPage() {
  const { supabase } = await getSession();
  const nowIso = new Date().toISOString();
  const [{ data: ann }, { data: upcoming }, { data: past }] = await Promise.all([
    supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }).limit(20),
    supabase.from('events').select('*').gte('starts_at', nowIso).order('starts_at').limit(20),
    supabase.from('events').select('*').lt('starts_at', nowIso).order('starts_at', { ascending: false }).limit(12),
  ]);
  const announcements = (ann ?? []) as Announcement[];
  const next = (upcoming ?? []) as ClubEvent[];
  const done = (past ?? []) as ClubEvent[];

  return (
    <>
      <PageHeader eyebrow="Club life" title="Events and announcements">Workshops, training sessions and contests run by the club, plus notices from the committee.</PageHeader>
      <div className="wrap grid gap-12 py-10 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-12">
          <section aria-labelledby="upcoming">
            <h2 id="upcoming" className="text-2xl">Upcoming events</h2>
            <div className="mt-5 grid gap-5">
              {next.length ? next.map((e) => <EventCard key={e.id} e={e} />) : <EmptyState title="Nothing scheduled yet">New workshops and sessions will appear here.</EmptyState>}
            </div>
          </section>
          {done.length > 0 && (
            <section aria-labelledby="past">
              <h2 id="past" className="text-2xl">Past events</h2>
              <ul className="mt-5 grid gap-3">
                {done.map((e) => (
                  <li key={e.id} className="card flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <span className="font-semibold">{e.title}</span>
                    <span className="text-sm text-muted">{KIND[e.kind]} · {fmtDate(e.starts_at)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside id="announcements" aria-labelledby="ann-title">
          <h2 id="ann-title" className="text-2xl">Announcements</h2>
          <ul className="mt-5 grid gap-4">
            {announcements.length === 0 && <li className="card p-5 text-sm text-muted">No announcements yet.</li>}
            {announcements.map((a) => (
              <li key={a.id} className="card p-5">
                <p className="flex items-center gap-2 text-xs text-muted">
                  {a.pinned && <span className="badge badge-warn"><Pin size={12} aria-hidden /> Pinned</span>}
                  {fmtDate(a.created_at)}
                </p>
                <h3 className="mt-2 text-lg">{a.title}</h3>
                {a.body && <div className="mt-2"><Markdown className="prose text-[0.95rem]">{a.body}</Markdown></div>}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
