'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function BookingPageRedirect() {
  const params = useParams();
  const router = useRouter();
  const vendorId = params?.vendorId as string;

  useEffect(() => {
    if (vendorId) {
      router.replace(`/vendors/${vendorId}`);
    } else {
      router.replace('/explore');
    }
  }, [vendorId, router]);

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Redirecting to vendor portfolio...</p>
    </div>
  );
}
