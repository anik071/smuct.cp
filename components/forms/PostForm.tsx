'use client';

import { useActionState, useState } from 'react';
import { savePost, type PostFormState } from '@/app/write/actions';
import { Markdown } from '@/components/Markdown';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice } from '@/components/ui';
import type { Post } from '@/lib/types';

export function PostForm({ post, admin }: { post?: Post; admin: boolean }) {
  const [state, action] = useActionState<PostFormState, FormData>(savePost, undefined);
  const [body, setBody] = useState(post?.body ?? '');
  const [tab, setTab] = useState<'write' | 'preview'>('write');

  return (
    <form action={action} className="grid gap-6">
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid gap-5 md:grid-cols-[1fr_200px]">
        <div className="field">
          <label htmlFor="p-title">Title</label>
          <input id="p-title" name="title" className="input" defaultValue={post?.title} required maxLength={140} />
        </div>
        <div className="field">
          <label htmlFor="p-kind">Type</label>
          <select id="p-kind" name="kind" className="input" defaultValue={post?.kind ?? 'blog'}>
            <option value="blog">Blog post</option>
            <option value="editorial">Editorial</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="p-excerpt">Summary <span className="font-normal text-muted">(optional)</span></label>
        <input id="p-excerpt" name="excerpt" className="input" defaultValue={post?.excerpt} maxLength={300} aria-describedby="p-excerpt-hint" />
        <p id="p-excerpt-hint" className="hint">One or two sentences shown in the post list.</p>
      </div>
      <div className="field">
        <label htmlFor="p-tags">Tags <span className="font-normal text-muted">(optional)</span></label>
        <input id="p-tags" name="tags" className="input" defaultValue={post?.tags.join(', ')} placeholder="dp, graphs, abc 380" />
      </div>
      <div className="field">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="p-body">Post</label>
          <div role="tablist" aria-label="Editor view" className="flex gap-1">
            {(['write', 'preview'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`btn btn-sm ${tab === t ? 'btn-primary' : 'btn-ghost'}`}>
                {t === 'write' ? 'Write' : 'Preview'}
              </button>
            ))}
          </div>
        </div>
        <textarea
          id="p-body"
          name="body"
          className={`input font-mono text-[0.92rem] min-h-[420px] ${tab === 'preview' ? 'hidden' : ''}`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          aria-describedby="p-body-hint"
        />
        {tab === 'preview' && (
          <div className="card min-h-[420px] p-6">{body.trim() ? <Markdown>{body}</Markdown> : <p className="text-muted">Nothing to preview yet.</p>}</div>
        )}
        <p id="p-body-hint" className="hint">Markdown with code blocks (```cpp) and math ($a^2$ or $$...$$).</p>
      </div>
      <div className="flex flex-wrap gap-3">
        {admin ? (
          <SubmitButton name="intent" value="publish" pendingText="Publishing…">Publish</SubmitButton>
        ) : (
          <SubmitButton name="intent" value="submit" pendingText="Sending…">Send for review</SubmitButton>
        )}
        <SubmitButton name="intent" value="draft" className="btn btn-secondary" pendingText="Saving…">Save draft</SubmitButton>
      </div>
      {!admin && <p className="hint">Admins review posts before they go public. Editing a published post sends it back for review.</p>}
    </form>
  );
}
