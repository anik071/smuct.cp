import type { Metadata } from 'next';
import Link from 'next/link';
import { getSession, isApproved } from '@/lib/auth';
import { displayName, fmtDate } from '@/lib/format';
import { EmptyState, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Blog and editorials' };
export const dynamic = 'force-dynamic';

type Row = { id: number; title: string; slug: string; excerpt: string; kind: string; tags: string[]; published_at: string; author: { username: string; full_name: string } | null };

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const { supabase, profile } = await getSession();
  let q = supabase
    .from('posts')
    .select('id, title, slug, excerpt, kind, tags, published_at, author:profiles!posts_author_id_fkey(username, full_name)')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(60);
  if (kind === 'editorial' || kind === 'blog') q = q.eq('kind', kind);
  const { data } = await q;
  const posts = (data ?? []) as unknown as Row[];
  const tabs = [
    { k: undefined, label: 'All posts' },
    { k: 'editorial', label: 'Editorials' },
    { k: 'blog', label: 'Blog' },
  ];

  return (
    <>
      <PageHeader
        eyebrow="Writing"
        title="Blog and editorials"
        actions={isApproved(profile) ? <Link href="/write" className="btn btn-primary">Write a post</Link> : undefined}
      >
        Contest editorials, topic guides and club news written by members.
      </PageHeader>
      <div className="wrap py-10">
        <nav aria-label="Post type" className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <Link key={t.label} href={t.k ? `/blog?kind=${t.k}` : '/blog'} aria-current={kind === t.k ? 'page' : undefined} className={`btn btn-sm ${kind === t.k ? 'btn-primary' : 'btn-secondary'}`}>
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {posts.length === 0 && (
            <div className="md:col-span-2">
              <EmptyState title="No posts here yet">Approved members can write posts. Admins review them before they appear.</EmptyState>
            </div>
          )}
          {posts.map((p) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className="card p-6">
              <p className="eyebrow">{p.kind === 'editorial' ? 'Editorial' : 'Blog'} · {fmtDate(p.published_at)}</p>
              <h2 className="mt-3 text-xl">{p.title}</h2>
              {p.excerpt && <p className="mt-2 text-muted">{p.excerpt}</p>}
              <p className="mt-4 text-sm text-muted">
                {p.author ? displayName(p.author) : 'Member'}
                {p.tags.length > 0 && ` · ${p.tags.join(', ')}`}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
