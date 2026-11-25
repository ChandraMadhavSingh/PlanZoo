import { redirect } from 'next/navigation';

export default function VendorRedirect() {
  redirect('/vendor/login');
}
