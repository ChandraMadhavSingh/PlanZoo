import { redirect } from 'next/navigation';

export default function MyChatRedirectPage() {
  redirect('/messages');
}

