'use client';

import { useEffect, useState } from 'react';

export default function BackendHealthGate({ children }: { children: React.ReactNode }) {
  const [backendOffline, setBackendOffline] = useState(false);

  useEffect(() => {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api';
    fetch(`${apiBase}/categories`)
      .then((res) => {
        if (!res.ok) throw new Error('Backend error');
        setBackendOffline(false);
      })
      .catch(() => {
        setBackendOffline(true);
      });
  }, []);

  if (backendOffline) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 24px',
          textAlign: 'center',
          backgroundColor: '#FFFFFF',
        }}
      >
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚠️</div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1F2937', marginBottom: '8px' }}>
          Unable to Connect to Server
        </h1>
        <p style={{ fontSize: '15px', color: '#6B7280', maxWidth: '420px', marginBottom: '24px' }}>
          The PlanZoo backend server is currently offline or unreachable. Please start the backend server and try again.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            backgroundColor: '#7A1C32',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 24px',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
