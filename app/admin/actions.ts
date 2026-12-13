'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';

const s = (f: FormData, k: string, max = 500) => String(f.get(k) ?? '').trim().slice(0, max);
const n = (f: FormData, k: string) => Number(f.get(k) ?? 0);
/** datetime-local values are entered in Dhaka time (UTC+6, no daylight saving) */
const dhaka = (v: string) => (v ? new Date(`${v}:00+06:00`).toISOString() : null);

function done(tab: string, msg: string, error?: string): never {
  revalidatePath('/', 'layout');
  redirect(`/admin?tab=${tab}&${error ? 'error' : 'done'}=${encodeURIComponent(error ?? msg)}`);
}

export async function setMemberStatus(form: FormData) {
  const { supabase } = await requireAdmin();
  const status = s(form, 'status');
  if (!['approved', 'rejected', 'suspended', 'pending'].includes(status)) done('members', '', 'Unknown status.');
  const { error } = await supabase.from('profiles').update({ status }).eq('id', s(form, 'id'));
  done('members', `Member ${status}.`, error?.message);
}

export async function setMemberRole(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  const role = s(form, 'role');
  const id = s(form, 'id');
  if (!['member', 'mentor', 'admin'].includes(role)) done('members', '', 'Unknown role.');
  if (id === profile.id && role !== 'admin') done('members', '', 'You cannot remove your own admin role.');
  const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
  done('members', `Role changed to ${role}.`, error?.message);
}

export async function setHandleStatus(form: FormData) {
  const { supabase } = await requireAdmin();
  const status = s(form, 'status') === 'verified' ? 'verified' : 'failed';
  const { error } = await supabase.rpc('admin_set_handle_status', {
    p_id: n(form, 'id'),
    p_status: status,
    p_note: status === 'failed' ? s(form, 'note', 300) || 'An admin could not confirm this handle.' : null,
  });
  done('handles', status === 'verified' ? 'Handle verified. Ratings sync within 30 minutes.' : 'Handle marked as not verified.', error?.message);
}

export async function reviewPost(form: FormData) {
  const { supabase } = await requireAdmin();
  const publish = s(form, 'decision') === 'publish';
  const { error } = await supabase
    .from('posts')
    .update(publish ? { status: 'published', review_note: null } : { status: 'rejected', review_note: s(form, 'note', 500) || 'Please revise and resubmit.' })
    .eq('id', n(form, 'id'));
  done('posts', publish ? 'Post published.' : 'Post sent back with your note.', error?.message);
}

export async function saveEvent(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  const id = n(form, 'id');
  const row = {
    title: s(form, 'title', 140),
    kind: s(form, 'kind', 20) || 'session',
    starts_at: dhaka(s(form, 'starts_at', 20)),
    ends_at: dhaka(s(form, 'ends_at', 20)),
    location: s(form, 'location', 140) || null,
    registration_url: s(form, 'registration_url', 400) || null,
    cover_url: s(form, 'cover_url', 400) || null,
    description: s(form, 'description', 8000),
  };
  if (!row.title || !row.starts_at) done('content', '', 'An event needs a title and a start time.');
  const { error } = id
    ? await supabase.from('events').update(row).eq('id', id)
    : await supabase.from('events').insert({ ...row, created_by: profile.id });
  done('content', id ? 'Event updated.' : 'Event added.', error?.message);
}

export async function saveAnnouncement(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  const id = n(form, 'id');
  const row = { title: s(form, 'title', 140), body: s(form, 'body', 8000), pinned: form.get('pinned') === 'on' };
  if (!row.title) done('content', '', 'An announcement needs a title.');
  const { error } = id
    ? await supabase.from('announcements').update(row).eq('id', id)
    : await supabase.from('announcements').insert({ ...row, created_by: profile.id });
  done('content', id ? 'Announcement updated.' : 'Announcement posted.', error?.message);
}

export async function saveLocalContest(form: FormData) {
  const { supabase, profile } = await requireAdmin();
  const start = dhaka(s(form, 'start_at', 20));
  const hours = Number(s(form, 'hours', 6) || 0);
  if (!s(form, 'name') || !start) done('contests', '', 'A contest needs a name and a start time.');
  const { error } = await supabase.from('contests_calendar').insert({
    id: `local:${crypto.randomUUID()}`,
    platform: 'local',
    name: s(form, 'name', 140),
    url: s(form, 'url', 400) || null,
    start_at: start,
    duration_seconds: hours > 0 ? Math.round(hours * 3600) : null,
    location: s(form, 'location', 140) || null,
    note: s(form, 'note', 300) || null,
    source: 'manual',
    created_by: profile.id,
  });
  done('contests', 'Contest added to the calendar.', error?.message);
}

export async function saveAchievement(form: FormData) {
  const { supabase } = await requireAdmin();
  const id = n(form, 'id');
  const row = {
    title: s(form, 'title', 140),
    contest: s(form, 'contest', 80),
    year: n(form, 'year'),
    result: s(form, 'result', 120),
    team_name: s(form, 'team_name', 80) || null,
    members: s(form, 'members', 400).split(',').map((m) => m.trim()).filter(Boolean),
    description: s(form, 'description', 1000),
    sort_order: n(form, 'sort_order'),
  };
  if (!row.title || !row.contest || !row.year) done('fame', '', 'Add a title, the contest and the year.');
  const { error } = id ? await supabase.from('achievements').update(row).eq('id', id) : await supabase.from('achievements').insert(row);
  done('fame', id ? 'Result updated.' : 'Result added.', error?.message);
}

const DELETABLE: Record<string, string> = {
  events: 'content',
  announcements: 'content',
  achievements: 'fame',
  contests_calendar: 'contests',
  club_contests: 'contests',
};

export async function deleteRow(form: FormData) {
  const { supabase } = await requireAdmin();
  const table = s(form, 'table');
  const tab = DELETABLE[table];
  if (!tab) done('members', '', 'That cannot be deleted here.');
  const id = s(form, 'id');
  const { error } = await supabase.from(table).delete().eq('id', table === 'contests_calendar' ? id : Number(id));
  done(tab, 'Deleted.', error?.message);
}

export async function saveAbout(form: FormData) {
  const { supabase } = await requireAdmin();
  const committee = s(form, 'committee', 4000)
    .split('\n')
    .map((l) => l.split(/\s+[—–-]\s+|\s*\|\s*/))
    .filter((p) => p[0]?.trim())
    .map(([name, role]) => ({ name: name.trim(), role: (role ?? '').trim() }));
  const value = { intro: s(form, 'intro', 3000), mission: s(form, 'mission', 3000), facebook: s(form, 'facebook', 300), email: s(form, 'email', 120), committee };
  const { error } = await supabase.from('site_settings').upsert({ key: 'about', value, updated_at: new Date().toISOString() });
  done('settings', 'About page saved.', error?.message);
}

export async function saveWeights(form: FormData) {
  const { supabase } = await requireAdmin();
  const value = { codeforces: n(form, 'codeforces'), others: n(form, 'others'), solved: n(form, 'solved'), club: n(form, 'club') };
  if (Object.values(value).some((v) => !Number.isFinite(v) || v < 0 || v > 100)) done('settings', '', 'Each weight must be between 0 and 100.');
  if (Object.values(value).every((v) => v === 0)) done('settings', '', 'At least one weight must be above zero.');
  const { error } = await supabase.from('site_settings').upsert({ key: 'score_weights', value, updated_at: new Date().toISOString() });
  done('settings', 'Score weights saved. The leaderboard uses them right away.', error?.message);
}
