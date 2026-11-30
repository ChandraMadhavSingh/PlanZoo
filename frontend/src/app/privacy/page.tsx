import Link from 'next/link';

export default function PrivacyPage() {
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
          PlanZoo Privacy Notice
        </h1>
        <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.7, marginBottom: '16px' }}>
          PlanZoo collects only the account, city, and event inquiry details necessary to help you
          discover event vendors, manage your celebration checklist, and exchange messages with
          vendors you contact.
        </p>
        <p style={{ fontSize: '14px', color: '#4A5565', lineHeight: 1.7, marginBottom: '24px' }}>
          Authentication sessions are protected using signed tokens, and you may update your profile
          or request account removal at any time from your account settings.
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
