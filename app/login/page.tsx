import type { Metadata } from 'next';
import { AuthShell } from '@/components/AuthShell';
import { SignInForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Sign in' };

const MESSAGES: Record<string, string> = {
  confirmed: 'If you just opened your confirmation link, your email is confirmed. Sign in to continue.',
  signedout: 'You are signed out.',
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; msg?: string }> }) {
  const { next = '/', msg } = await searchParams;
  return (
    <AuthShell title="Sign in" lede="Welcome back. Sign in to manage your profile and judge accounts.">
      <SignInForm next={next} message={msg ? MESSAGES[msg] : undefined} />
    </AuthShell>
  );
}
