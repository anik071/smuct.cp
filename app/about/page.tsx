import type { Metadata } from 'next';
import Link from 'next/link';
import { getSession } from '@/lib/auth';
import type { AboutSettings } from '@/lib/types';
import { FullLogo } from '@/components/Logo';
import { PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'About the club' };
export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const { supabase } = await getSession();
  const { data } = await supabase.from('site_settings').select('value').eq('key', 'about').maybeSingle();
  const about = (data?.value ?? {}) as Partial<AboutSettings>;
  const committee = about.committee ?? [];

  return (
    <>
      <PageHeader eyebrow="About" title="About the club" />
      <div className="wrap grid gap-12 py-12 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-10">
          <FullLogo className="h-24 w-auto max-w-full" />
          <div className="prose">
            <p>{about.intro}</p>
            {about.mission && <p>{about.mission}</p>}
          </div>
          <section aria-labelledby="committee">
            <h2 id="committee" className="text-2xl">Committee</h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {committee.map((m, i) => (
                <li key={`${m.name}-${i}`} className="card p-5">
                  <p className="font-semibold">{m.name}</p>
                  <p className="text-sm text-muted">{m.role}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <aside className="grid content-start gap-5">
          <div className="card p-6">
            <h2 className="text-lg">Part of</h2>
            <div className="mt-4 flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/smuct.svg" alt="Shanto-Mariam University of Creative Technology" width={110} height={67} className="h-16 w-auto rounded-md bg-white p-1.5 border border-line" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/cse-csit.svg" alt="Department of CSE and CSIT" width={64} height={64} className="h-16 w-16 rounded-full bg-white border border-line" />
            </div>
            <p className="mt-4 text-sm text-muted">Department of CSE &amp; CSIT, Shanto-Mariam University of Creative Technology, Dhaka.</p>
          </div>
          <div className="card p-6">
            <h2 className="text-lg">Contact</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {about.facebook ? <li><a className="link" href={about.facebook} target="_blank" rel="noreferrer">Facebook page</a></li> : null}
              {about.email ? <li><a className="link" href={`mailto:${about.email}`}>{about.email}</a></li> : null}
              {!about.facebook && !about.email && <li className="text-muted">Contact details will be added soon.</li>}
            </ul>
          </div>
          <Link href="/signup" className="btn btn-primary">Join the club</Link>
        </aside>
      </div>
    </>
  );
}
