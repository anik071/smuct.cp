import type { Metadata } from 'next';
import Link from 'next/link';
import { isAdmin, isApproved, requireUser } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import type { Post } from '@/lib/types';
import { PostForm } from '@/components/forms/PostForm';
import { Notice, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Write a post' };

const STATUS: Record<string, string> = { draft: 'Draft', pending: 'In review', published: 'Published', rejected: 'Changes requested' };

export default async function WritePage() {
  const { supabase, profile } = await requireUser('/write');
  const { data } = await supabase.from('posts').select('*').eq('author_id', profile.id).order('updated_at', { ascending: false });
  const posts = (data ?? []) as Post[];

  return (
    <>
      <PageHeader eyebrow="Blog" title="Write a post">Share a contest editorial, a topic guide or a club story.</PageHeader>
      <div className="wrap grid gap-12 py-10 lg:grid-cols-[1fr_300px]">
        <div>{isApproved(profile) ? <PostForm admin={isAdmin(profile)} /> : <Notice>You can write posts once an admin approves your account.</Notice>}</div>
        <aside aria-labelledby="mine">
          <h2 id="mine" className="text-xl">Your posts</h2>
          <ul className="mt-4 grid gap-3">
            {posts.length === 0 && <li className="text-sm text-muted">Nothing yet.</li>}
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/write/${p.id}`} className="card block p-4">
                  <span className="block font-semibold">{p.title}</span>
                  <span className="mt-1 flex items-center gap-2 text-xs text-muted">
                    <span className={`badge ${p.status === 'published' ? 'badge-ok' : p.status === 'rejected' ? 'badge-bad' : p.status === 'pending' ? 'badge-warn' : ''}`}>{STATUS[p.status]}</span>
                    {fmtDate(p.updated_at)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </>
  );
}
