import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSession, isAdmin } from '@/lib/auth';
import { displayName, fmtDate } from '@/lib/format';
import type { Post } from '@/lib/types';
import { Avatar } from '@/components/Avatar';
import { Markdown } from '@/components/Markdown';
import { Notice } from '@/components/ui';

export const dynamic = 'force-dynamic';

type Full = Post & { author: { username: string; full_name: string; avatar_url: string | null; bio: string } | null };

async function load(slug: string) {
  const { supabase, profile } = await getSession();
  const { data } = await supabase
    .from('posts')
    .select('*, author:profiles!posts_author_id_fkey(username, full_name, avatar_url, bio)')
    .eq('slug', slug)
    .maybeSingle<Full>();
  return { post: data, profile };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { post } = await load((await params).slug);
  return post ? { title: post.title, description: post.excerpt || undefined } : { title: 'Post not found' };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { post, profile } = await load((await params).slug);
  if (!post) notFound();
  const canEdit = profile && (profile.id === post.author_id || isAdmin(profile));

  return (
    <article className="wrap py-12 md:py-16">
      <div className="mx-auto max-w-[72ch]">
        {post.status !== 'published' && <div className="mb-6"><Notice>This post is not public yet ({post.status}). Only you and admins can see it.</Notice></div>}
        <p className="eyebrow">{post.kind === 'editorial' ? 'Editorial' : 'Blog'}{post.published_at ? ` · ${fmtDate(post.published_at)}` : ''}</p>
        <h1 className="mt-4 text-[2.25rem] md:text-[3rem]">{post.title}</h1>
        {post.author && (
          <Link href={`/u/${post.author.username}`} className="mt-6 flex items-center gap-3 group w-fit">
            <Avatar name={displayName(post.author)} url={post.author.avatar_url} size={40} />
            <span>
              <span className="block font-semibold group-hover:text-primary transition-colors">{displayName(post.author)}</span>
              <span className="block text-sm text-muted">@{post.author.username}</span>
            </span>
          </Link>
        )}
        {post.tags.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
            {post.tags.map((t) => <li key={t} className="badge">{t}</li>)}
          </ul>
        )}
        <div className="mt-10 border-t border-line pt-10">
          <Markdown>{post.body}</Markdown>
        </div>
        <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-6">
          <Link href="/blog" className="btn btn-secondary">All posts</Link>
          {canEdit && <Link href={`/write/${post.id}`} className="btn btn-ghost">Edit post</Link>}
        </div>
      </div>
    </article>
  );
}
