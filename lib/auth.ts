import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import type { Profile } from './types';

export const getSession = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single<Profile>();
  return { supabase, user, profile: profile ?? null };
});

export async function requireUser(next = '/') {
  const s = await getSession();
  if (!s.user || !s.profile) redirect(`/login?next=${encodeURIComponent(next)}`);
  return s as { supabase: typeof s.supabase; user: NonNullable<typeof s.user>; profile: Profile };
}

export async function requireAdmin() {
  const s = await requireUser('/admin');
  if (s.profile.role !== 'admin' || s.profile.status !== 'approved') notFound();
  return s;
}

export const isApproved = (p: Profile | null) => p?.status === 'approved';
export const isAdmin = (p: Profile | null) => p?.role === 'admin' && p?.status === 'approved';
