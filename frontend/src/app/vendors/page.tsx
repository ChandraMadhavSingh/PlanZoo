import { redirect } from 'next/navigation';

export default function VendorsIndexRedirect() {
  redirect('/explore');
}
