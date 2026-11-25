import { redirect } from 'next/navigation';

export default function VendorDashboardRoute() {
  redirect('/vendor-dashboard?tab=services');
}
