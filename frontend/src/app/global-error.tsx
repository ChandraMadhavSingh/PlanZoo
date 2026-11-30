'use client';

import React from 'react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, backgroundColor: '#FAF6F0', fontFamily: 'system-ui, sans-serif' }}>
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              width: '100%',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E0D5',
              borderRadius: '16px',
              padding: '32px 24px',
              textAlign: 'center',
            }}
          >
            <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#252C35', marginBottom: '10px' }}>
              Unexpected Application Error
            </h1>
            <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.6, marginBottom: '22px' }}>
              Please reload this page to recover your PlanZoo session.
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 20px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reload Page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
