import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: 'calc(100vh - 140px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        backgroundColor: '#FAF6F0',
      }}
    >
      <div
        style={{
          maxWidth: '480px',
          width: '100%',
          backgroundColor: '#FFFFFF',
          border: '1px solid #E8E0D5',
          borderRadius: '16px',
          padding: '32px 24px',
          textAlign: 'center',
        }}
      >
        <p style={{ fontSize: '13px', fontWeight: 600, color: '#722F37', marginBottom: '6px' }}>
          404
        </p>
        <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#252C35', marginBottom: '10px' }}>
          Page not found
        </h1>
        <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.6, marginBottom: '24px' }}>
          The page you are looking for does not exist or may have moved.
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Link href="/" className="btn-primary">
            Back to Home
          </Link>
          <Link href="/explore" className="btn-secondary">
            Explore Vendors
          </Link>
        </div>
      </div>
    </div>
  );
}
