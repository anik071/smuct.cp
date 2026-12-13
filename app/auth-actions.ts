'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

async function origin() {
  const h = await headers();
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  const host = h.get('x-forwarded-host') ?? h.get('host');
  if (host) return `${h.get('x-forwarded-proto') ?? 'https'}://${host}`;
  return fromEnv ?? 'http://localhost:3000';
}

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim();
const safeNext = (n: string) => (n.startsWith('/') && !n.startsWith('//') ? n : '/');

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email').toLowerCase();
  const password = String(form.get('password') ?? '');
  if (!email || !password) return { error: 'Enter your email and password.', fields: { email } };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const msg = /confirm/i.test(error.message)
      ? 'Confirm your email first. The link is in the message we sent when you signed up.'
      : /invalid/i.test(error.message)
        ? 'That email and password do not match an account.'
        : error.message;
    return { error: msg, fields: { email } };
  }
  redirect(safeNext(str(form, 'next') || '/'));
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const fields = {
    email: str(form, 'email').toLowerCase(),
    full_name: str(form, 'full_name'),
    username: str(form, 'username').toLowerCase(),
    student_id: str(form, 'student_id'),
    batch: str(form, 'batch'),
    section: str(form, 'section'),
    department: str(form, 'department'),
    phone: str(form, 'phone'),
  };
  const password = String(form.get('password') ?? '');
  if (!fields.full_name) return { error: 'Enter your full name.', fields };
  if (!/^[a-z0-9_]{3,24}$/.test(fields.username)) return { error: 'Username: 3 to 24 lowercase letters, digits or underscores.', fields };
  if (!/^\S+@\S+\.\S+$/.test(fields.email)) return { error: 'Enter a valid email address.', fields };
  if (password.length < 8) return { error: 'Password needs at least 8 characters.', fields };
  if (!fields.student_id) return { error: 'Enter your student ID so admins can confirm you study at SMUCT.', fields };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: fields.email,
    password,
    options: {
      emailRedirectTo: `${await origin()}/auth/confirm?next=/settings`,
      data: { ...fields, email: undefined },
    },
  });
  if (error) {
    const msg = /registered|exists/i.test(error.message) ? 'An account with this email already exists. Sign in instead.' : error.message;
    return { error: msg, fields };
  }
  if (data.session) redirect('/settings?welcome=1');
  return {
    ok: `We sent a confirmation link to ${fields.email}. Open it to finish signing up.${fields.email.endsWith('@smuct.ac.bd') ? ' SMUCT addresses are approved automatically after confirmation.' : ' An admin will approve your account after you confirm.'}`,
  };
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, 'email').toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: 'Enter a valid email address.', fields: { email } };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/confirm?next=/reset-password` });
  return { ok: 'If an account uses that email, a reset link is on its way. It works for one hour.' };
}

export async function setNewPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = String(form.get('password') ?? '');
  if (password.length < 8) return { error: 'Password needs at least 8 characters.' };
  if (password !== String(form.get('confirm') ?? '')) return { error: 'The two passwords do not match.' };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: /session/i.test(error.message) ? 'The reset link has expired. Request a new one.' : error.message };
  redirect('/settings?msg=password');
}
