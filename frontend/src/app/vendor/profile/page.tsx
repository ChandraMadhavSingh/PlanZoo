import { redirect } from 'next/navigation';

export default function VendorProfileRoute() {
  redirect('/vendor-dashboard?tab=profile');
}

