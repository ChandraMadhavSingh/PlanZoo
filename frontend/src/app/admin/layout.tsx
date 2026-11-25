import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'PlanZoo — Admin Portal',
  description: 'PlanZoo Event Services Marketplace — Admin Portal',
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

