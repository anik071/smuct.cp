'use client';

import { useActionState } from 'react';
import { updateProfile, type ProfileState } from '@/app/settings/actions';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice } from '@/components/ui';
import type { Profile } from '@/lib/types';

function Input({ label, name, defaultValue, hint, type = 'text', optional = true }: { label: string; name: string; defaultValue?: string | null; hint?: string; type?: string; optional?: boolean }) {
  return (
    <div className="field">
      <label htmlFor={`s-${name}`}>{label}{optional && <span className="font-normal text-muted"> (optional)</span>}</label>
      <input id={`s-${name}`} name={name} type={type} className="input" defaultValue={defaultValue ?? ''} aria-describedby={hint ? `s-${name}-hint` : undefined} />
      {hint && <p id={`s-${name}-hint`} className="hint">{hint}</p>}
    </div>
  );
}

export function ProfileForm({ profile, phone }: { profile: Profile; phone: string | null }) {
  const [state, action] = useActionState<ProfileState, FormData>(updateProfile, undefined);
  const s = profile.social ?? {};
  return (
    <form action={action} className="grid gap-5">
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Full name" name="full_name" defaultValue={profile.full_name} optional={false} />
        <Input label="Username" name="username" defaultValue={profile.username} optional={false} hint={`Profile address: /u/${profile.username}`} />
      </div>
      <div className="field">
        <label htmlFor="s-bio">Bio <span className="font-normal text-muted">(optional)</span></label>
        <textarea id="s-bio" name="bio" className="input" maxLength={500} defaultValue={profile.bio} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Student ID" name="student_id" defaultValue={profile.student_id} optional={false} />
        <div className="field">
          <label htmlFor="s-department">Department</label>
          <select id="s-department" name="department" className="input" defaultValue={profile.department ?? 'CSE'}>
            <option value="CSE">CSE</option>
            <option value="CSIT">CSIT</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <Input label="Batch" name="batch" defaultValue={profile.batch} />
        <Input label="Section" name="section" defaultValue={profile.section} />
      </div>
      <Input label="Phone" name="phone" type="tel" defaultValue={phone} hint="Only you and club admins can see it." />
      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="label mb-3">Links</legend>
        <Input label="GitHub username" name="github" defaultValue={s.github} />
        <Input label="LinkedIn URL" name="linkedin" defaultValue={s.linkedin} />
        <Input label="Facebook URL" name="facebook" defaultValue={s.facebook} />
        <Input label="Website" name="website" defaultValue={s.website} />
      </fieldset>
      <div><SubmitButton>Save profile</SubmitButton></div>
    </form>
  );
}
