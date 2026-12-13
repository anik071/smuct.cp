import type { Metadata } from 'next';
import { Trophy } from 'lucide-react';
import { getSession } from '@/lib/auth';
import type { Achievement } from '@/lib/types';
import { EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Hall of fame' };
export const dynamic = 'force-dynamic';

export default async function FamePage() {
  const { supabase } = await getSession();
  const { data } = await supabase.from('achievements').select('*').order('year', { ascending: false }).order('sort_order');
  const items = (data ?? []) as Achievement[];
  const years = [...new Set(items.map((a) => a.year))];

  return (
    <>
      <PageHeader eyebrow="Results" title="Hall of fame">Results of SMUCT teams and members at ICPC, NCPC, inter-university contests and online rounds.</PageHeader>
      <div className="wrap py-10">
        {items.length === 0 ? (
          <EmptyState title="Results are on the way">The committee is collecting past results. They will be listed here by year.</EmptyState>
        ) : (
          <div className="grid gap-12">
            {years.map((y) => (
              <section key={y} aria-labelledby={`y-${y}`}>
                <h2 id={`y-${y}`} className="num text-3xl">{y}</h2>
                <div className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {items.filter((a) => a.year === y).map((a) => (
                    <article key={a.id} className="card p-6">
                      <Trophy size={22} aria-hidden className="text-[var(--warn)]" />
                      <p className="eyebrow mt-4">{a.contest}</p>
                      <h3 className="mt-2 text-xl">{a.title}</h3>
                      {a.result && <p className="mt-1 font-semibold text-primary">{a.result}</p>}
                      {(a.team_name || a.members.length > 0) && (
                        <p className="mt-3 text-sm text-muted">{a.team_name && <span className="font-semibold text-ink">{a.team_name}</span>}{a.team_name && a.members.length > 0 ? ': ' : ''}{a.members.join(', ')}</p>
                      )}
                      {a.description && <p className="mt-3 text-sm">{a.description}</p>}
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
