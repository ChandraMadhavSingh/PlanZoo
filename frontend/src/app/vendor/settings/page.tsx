import { redirect } from 'next/navigation';

export default function VendorSettingsRoute() {
  redirect('/vendor-dashboard?tab=settings');
}

