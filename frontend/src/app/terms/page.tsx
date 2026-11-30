import Link from 'next/link';

export default function TermsPage() {
  return (
    <div style={{ minHeight: 'calc(100vh - 120px)', padding: '40px 20px', backgroundColor: '#FAF6F0' }}>
      <div
        className="container"
        style={{
          maxWidth: '840px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          padding: '32px',
        }}
      >
        <h1 style={{ fontSize: '26px', fontWeight: 600, color: '#252C35', marginBottom: '12px' }}>
          PlanZoo Conditions of Use
        </h1>
        <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.7, marginBottom: '16px' }}>
          Welcome to PlanZoo. By accessing or using our customer and vendor portals, you agree to
          provide accurate event and business details, communicate respectfully with service partners,
          and comply with applicable local laws.
        </p>
        <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.7, marginBottom: '24px' }}>
          Service availability, custom quotes, and event schedules are finalized directly between
          customers and listed event vendors. PlanZoo reserves the right to moderate listings that
          violate quality or authenticity standards.
        </p>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <Link href="/login" style={{ color: '#722F37', fontWeight: 600, fontSize: '14px', textDecoration: 'underline' }}>
            Back to Sign In
          </Link>
          <Link href="/" style={{ color: '#4A5565', fontWeight: 500, fontSize: '14px', textDecoration: 'underline' }}>
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
