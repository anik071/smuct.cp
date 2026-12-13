'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Avatar } from '@/components/Avatar';

export function AvatarUpload({ userId, name, url }: { userId: string; name: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(url);
  const router = useRouter();

  async function onFile(file: File) {
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return setError('Use a PNG, JPEG or WebP image.');
    if (file.size > 2 * 1024 * 1024) return setError('The image must be under 2 MB.');
    setBusy(true);
    const supabase = createClient();
    const path = `${userId}/avatar-${Date.now()}.${file.type.split('/')[1]}`;
    const { error: upErr } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, cacheControl: '31536000' });
    if (upErr) {
      setBusy(false);
      return setError(upErr.message);
    }
    const publicUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    const { error: dbErr } = await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', userId);
    setBusy(false);
    if (dbErr) return setError(dbErr.message);
    setCurrent(publicUrl);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-5">
      <Avatar name={name} url={current} size={72} />
      <div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" id="avatar-file" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        <label htmlFor="avatar-file" className="btn btn-secondary btn-sm cursor-pointer" aria-disabled={busy}>
          {busy ? 'Uploading…' : current ? 'Change photo' : 'Upload a photo'}
        </label>
        <p className="hint mt-2">Square image, under 2 MB.</p>
        {error && <p className="field-error mt-1" role="alert">{error}</p>}
      </div>
    </div>
  );
}
