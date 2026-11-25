import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Log In / Sign Up | PlanZoo',
  description: 'Log in or sign up for your PlanZoo customer account.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
