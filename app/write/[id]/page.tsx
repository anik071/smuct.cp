import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isAdmin, requireUser } from '@/lib/auth';
import type { Post } from '@/lib/types';
import { PostForm } from '@/components/forms/PostForm';
import { Notice, PageHeader } from '@/components/ui';
import { deletePost } from '../actions';

export const metadata: Metadata = { title: 'Edit post' };

const SAVED: Record<string, string> = {
  draft: 'Draft saved.',
  pending: 'Sent for review. An admin will publish it or leave a note.',
  published: 'Published.',
};

export default async function EditPostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { supabase, profile } = await requireUser(`/write/${id}`);
  if (!/^\d+$/.test(id)) notFound();
  const { data } = await supabase.from('posts').select('*').eq('id', id).maybeSingle<Post>();
  if (!data || (data.author_id !== profile.id && !isAdmin(profile))) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Blog"
        title="Edit post"
        actions={data.status === 'published' ? <Link className="btn btn-secondary" href={`/blog/${data.slug}`}>View post</Link> : <Link className="btn btn-secondary" href={`/blog/${data.slug}`}>Preview page</Link>}
      />
      <div className="wrap grid max-w-4xl gap-6 py-10">
        {saved && SAVED[saved] && <Notice kind="ok">{SAVED[saved]}</Notice>}
        {data.status === 'rejected' && data.review_note && <Notice kind="bad">Admin note: {data.review_note}</Notice>}
        <PostForm post={data} admin={isAdmin(profile)} />
        <form action={deletePost} className="border-t border-line pt-6">
          <input type="hidden" name="id" value={data.id} />
          <button className="btn btn-ghost text-bad">Delete this post</button>
        </form>
      </div>
    </>
  );
}
