'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getSession, isAdmin, isApproved } from '@/lib/auth';
import { slugify } from '@/lib/format';

export type PostFormState = { error?: string } | undefined;

export async function savePost(_: PostFormState, form: FormData): Promise<PostFormState> {
  const { supabase, profile } = await getSession();
  if (!profile || !isApproved(profile)) return { error: 'Only approved members can write posts.' };

  const id = Number(form.get('id') || 0);
  const intent = String(form.get('intent') ?? 'draft');
  const title = String(form.get('title') ?? '').trim();
  const body = String(form.get('body') ?? '');
  const excerpt = String(form.get('excerpt') ?? '').trim().slice(0, 300);
  const kind = form.get('kind') === 'editorial' ? 'editorial' : 'blog';
  const tags = String(form.get('tags') ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 8);

  if (title.length < 3 || title.length > 140) return { error: 'The title needs 3 to 140 characters.' };
  if (intent !== 'draft' && body.trim().length < 20) return { error: 'Write at least a few sentences before sending the post for review.' };

  const status = intent === 'publish' && isAdmin(profile) ? 'published' : intent === 'draft' ? 'draft' : 'pending';
  const fields = { title, body, excerpt, kind, tags, status };

  let postId = id;
  if (id) {
    const { error } = await supabase.from('posts').update(fields).eq('id', id);
    if (error) return { error: error.message };
  } else {
    const base = slugify(title) || 'post';
    const slug = `${base.slice(0, 100)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data, error } = await supabase.from('posts').insert({ ...fields, slug, author_id: profile.id }).select('id').single();
    if (error) return { error: error.message };
    postId = data.id;
  }
  revalidatePath('/blog');
  redirect(`/write/${postId}?saved=${status}`);
}

export async function deletePost(form: FormData) {
  const { supabase, profile } = await getSession();
  if (!profile) return;
  await supabase.from('posts').delete().eq('id', Number(form.get('id')));
  revalidatePath('/blog');
  redirect('/write');
}
