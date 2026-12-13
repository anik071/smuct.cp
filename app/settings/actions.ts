'use server';

import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/auth';

export type ProfileState = { error?: string; ok?: string } | undefined;

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? '').trim().slice(0, max);
const url = (v: string) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v);

export async function updateProfile(_: ProfileState, form: FormData): Promise<ProfileState> {
  const { supabase, profile } = await getSession();
  if (!profile) return { error: 'Sign in again to save your profile.' };

  const username = str(form, 'username', 24).toLowerCase();
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return { error: 'Username: 3 to 24 lowercase letters, digits or underscores.' };
  const department = str(form, 'department', 8);
  const update = {
    username,
    full_name: str(form, 'full_name', 80),
    bio: str(form, 'bio', 500),
    student_id: str(form, 'student_id', 32) || null,
    batch: str(form, 'batch', 16) || null,
    section: str(form, 'section', 8) || null,
    department: ['CSE', 'CSIT', 'Other'].includes(department) ? department : null,
    social: {
      github: str(form, 'github', 60).replace(/^https?:\/\/github\.com\//i, '').replace(/\/$/, ''),
      linkedin: url(str(form, 'linkedin', 200)),
      facebook: url(str(form, 'facebook', 200)),
      website: url(str(form, 'website', 200)),
    },
  };
  if (!update.full_name) return { error: 'Enter your full name.' };

  const { error } = await supabase.from('profiles').update(update).eq('id', profile.id);
  if (error) return { error: /duplicate|unique/i.test(error.message) ? 'That username is taken. Try another.' : error.message };
  const phone = str(form, 'phone', 24) || null;
  const { error: pErr } = await supabase.from('profile_private').upsert({ id: profile.id, phone, updated_at: new Date().toISOString() });
  if (pErr) return { error: pErr.message };

  revalidatePath('/settings');
  revalidatePath(`/u/${username}`);
  return { ok: 'Profile saved.' };
}
