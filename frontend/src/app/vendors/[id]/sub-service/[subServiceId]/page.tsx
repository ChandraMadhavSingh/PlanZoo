'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function SubServiceRedirectPage() {
  const params = useParams();
  const router = useRouter();

  useEffect(() => {
    if (params.id && params.subServiceId) {
      router.replace(`/vendors/${params.id}/sub-services/${params.subServiceId}`);
    }
  }, [params, router]);

  return null;
}
