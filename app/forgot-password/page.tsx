import type { Metadata } from 'next';
import { AuthShell } from '@/components/AuthShell';
import { ForgotForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Reset your password' };

export default function ForgotPage() {
  return (
    <AuthShell title="Reset your password" lede="Enter the email you signed up with and we will send you a reset link.">
      <ForgotForm />
    </AuthShell>
  );
}
