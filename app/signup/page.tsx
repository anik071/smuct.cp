import type { Metadata } from 'next';
import { AuthShell } from '@/components/AuthShell';
import { SignUpForm } from '@/components/forms/AuthForms';

export const metadata: Metadata = { title: 'Join the club' };

export default function SignupPage() {
  return (
    <AuthShell wide title="Join the club" lede="Create your account with your student details. You can link your judge accounts after signing in.">
      <SignUpForm />
    </AuthShell>
  );
}
