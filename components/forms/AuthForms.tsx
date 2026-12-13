'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { requestReset, setNewPassword, signIn, signUp, type FormState } from '@/app/auth-actions';
import { SubmitButton } from '@/components/SubmitButton';
import { Notice } from '@/components/ui';

function Field({ label, name, type = 'text', hint, defaultValue, required, autoComplete, children }: {
  label: string; name: string; type?: string; hint?: string; defaultValue?: string; required?: boolean; autoComplete?: string; children?: React.ReactNode;
}) {
  const id = `f-${name}`;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{!required && <span className="font-normal text-muted"> (optional)</span>}</label>
      {children ?? <input id={id} name={name} type={type} className="input" defaultValue={defaultValue} required={required} autoComplete={autoComplete} aria-describedby={hint ? `${id}-hint` : undefined} />}
      {hint && <p id={`${id}-hint`} className="hint">{hint}</p>}
    </div>
  );
}

export function SignInForm({ next, message }: { next: string; message?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, undefined);
  return (
    <form action={action} className="grid gap-5" noValidate>
      {message && <Notice kind="ok">{message}</Notice>}
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      <input type="hidden" name="next" value={next} />
      <Field label="Email" name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} />
      <Field label="Password" name="password" type="password" required autoComplete="current-password" />
      <SubmitButton pendingText="Signing in…" className="btn btn-primary w-full">Sign in</SubmitButton>
      <p className="text-sm text-muted flex flex-wrap justify-between gap-2">
        <Link className="link" href="/forgot-password">Forgot your password?</Link>
        <span>New here? <Link className="link" href="/signup">Create an account</Link></span>
      </p>
    </form>
  );
}

export function SignUpForm() {
  const [state, action] = useActionState<FormState, FormData>(signUp, undefined);
  const f = state?.fields ?? {};
  if (state?.ok) {
    return (
      <div className="grid gap-4">
        <Notice kind="ok">{state.ok}</Notice>
        <p className="text-sm text-muted">No email after a few minutes? Check the spam folder, or <Link className="link" href="/signup">try again</Link> with a different address.</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Full name" name="full_name" required autoComplete="name" defaultValue={f.full_name} />
        <Field label="Username" name="username" required autoComplete="username" defaultValue={f.username} hint="Your profile address: /u/username" />
      </div>
      <Field label="Email" name="email" type="email" required autoComplete="email" defaultValue={f.email} hint="Use your @smuct.ac.bd address for automatic approval." />
      <Field label="Password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Student ID" name="student_id" required defaultValue={f.student_id} />
        <Field label="Department" name="department" required>
          <select id="f-department" name="department" className="input" defaultValue={f.department || 'CSE'}>
            <option value="CSE">CSE</option>
            <option value="CSIT">CSIT</option>
            <option value="Other">Other</option>
          </select>
        </Field>
        <Field label="Batch" name="batch" defaultValue={f.batch} hint="For example 23" />
        <Field label="Section" name="section" defaultValue={f.section} />
      </div>
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" defaultValue={f.phone} hint="Only admins can see it." />
      <SubmitButton pendingText="Creating your account…" className="btn btn-primary w-full">Create account</SubmitButton>
      <p className="text-sm text-muted">Already a member? <Link className="link" href="/login">Sign in</Link></p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState<FormState, FormData>(requestReset, undefined);
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
      <Field label="Email" name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} />
      <SubmitButton pendingText="Sending…" className="btn btn-primary w-full">Send reset link</SubmitButton>
      <p className="text-sm"><Link className="link" href="/login">Back to sign in</Link></p>
    </form>
  );
}

export function ResetForm() {
  const [state, action] = useActionState<FormState, FormData>(setNewPassword, undefined);
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state?.error && <Notice kind="bad">{state.error}</Notice>}
      <Field label="New password" name="password" type="password" required autoComplete="new-password" hint="At least 8 characters." />
      <Field label="Repeat new password" name="confirm" type="password" required autoComplete="new-password" />
      <SubmitButton pendingText="Saving…" className="btn btn-primary w-full">Save new password</SubmitButton>
    </form>
  );
}
