import { redirect } from 'next/navigation';

export default function VendorRegisterRedirect() {
  redirect('/vendor/login?mode=register');
}
