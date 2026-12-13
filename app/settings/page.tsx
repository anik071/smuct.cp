import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { displayName } from '@/lib/format';
import type { JudgeAccount } from '@/lib/types';
import { AvatarUpload } from '@/components/forms/AvatarUpload';
import { JudgeAccounts } from '@/components/forms/JudgeAccounts';
import { ProfileForm } from '@/components/forms/ProfileForm';
import { Notice, PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Settings' };

const STATUS_NOTE: Record<string, [string, 'info' | 'bad']> = {
  pending: ['Your account is waiting for an admin. You can fill in your profile and verify handles now; you appear on the leaderboard after approval.', 'info'],
  rejected: ['An admin did not approve this account. Contact the club committee if you think this is a mistake.', 'bad'],
  suspended: ['This account is suspended. Contact the club committee.', 'bad'],
};

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ welcome?: string; msg?: string }> }) {
  const { welcome, msg } = await searchParams;
  const { supabase, profile } = await requireUser('/settings');
  const [{ data: acc }, { data: priv }] = await Promise.all([
    supabase.from('judge_accounts').select('*').eq('profile_id', profile.id),
    supabase.from('profile_private').select('phone').eq('id', profile.id).maybeSingle(),
  ]);
  const note = STATUS_NOTE[profile.status];

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title="Settings"
        actions={<Link href={`/u/${profile.username}`} className="btn btn-secondary">View your profile</Link>}
      />
      <div className="wrap grid max-w-5xl gap-12 py-10">
        <div className="grid gap-3">
          {welcome && <Notice kind="ok">Welcome to the club. Fill in your profile, then link and verify your judge accounts.</Notice>}
          {msg === 'password' && <Notice kind="ok">Your password has been changed.</Notice>}
          {note && <Notice kind={note[1]}>{note[0]}</Notice>}
        </div>

        <section id="accounts" aria-labelledby="accounts-title" className="scroll-mt-24">
          <h2 id="accounts-title" className="text-2xl">Judge accounts</h2>
          <p className="mt-2 max-w-2xl text-muted">
            Save your handle, then verify it: we give you a problem, you submit code that fails to compile, and the site finds that submission. Codeforces is checked through its official API; the other judges use unofficial data, and an admin steps in when it is unavailable.
          </p>
          <div className="mt-6">
            <JudgeAccounts userId={profile.id} accounts={(acc ?? []) as JudgeAccount[]} />
          </div>
        </section>

        <section aria-labelledby="profile-title">
          <h2 id="profile-title" className="text-2xl">Profile</h2>
          <div className="card mt-6 grid gap-8 p-6 sm:p-8">
            <AvatarUpload userId={profile.id} name={displayName(profile)} url={profile.avatar_url} />
            <ProfileForm profile={profile} phone={priv?.phone ?? null} />
          </div>
        </section>

        <section aria-labelledby="security-title">
          <h2 id="security-title" className="text-2xl">Password</h2>
          <p className="mt-2 text-muted">Signed in as {profile.username}. <Link href="/reset-password" className="link">Change your password</Link></p>
        </section>
      </div>
    </>
  );
}
