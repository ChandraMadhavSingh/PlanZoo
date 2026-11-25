'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function BookingRedirectContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vendorId = searchParams.get('vendorId');

  useEffect(() => {
    if (vendorId) {
      router.replace(`/vendors/${vendorId}`);
    } else {
      router.replace('/explore');
    }
  }, [router, vendorId]);

  return null;
}

export default function BookingRedirectPage() {
  return (
    <Suspense fallback={null}>
      <BookingRedirectContent />
    </Suspense>
  );
}
