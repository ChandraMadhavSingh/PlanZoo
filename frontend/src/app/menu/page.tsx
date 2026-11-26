'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';

export default function MenuPage() {
  const router = useRouter();
  const { isLoggedIn, logout } = useAuth();
  const { t } = useLanguage();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const menuItems = [
    {
      href: '/profile',
      label: t('My Profile', 'My Profile'),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="10" r="3" />
          <path d="M7 18.5C7.8 16.5 9.7 15.2 12 15.2C14.3 15.2 16.2 16.5 17 18.5" />
        </svg>
      ),
    },
    {
      href: '/dashboard',
      label: t('My Dashboard', 'My Dashboard'),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="7" height="9" rx="1" />
          <rect x="14" y="3" width="7" height="5" rx="1" />
          <rect x="14" y="12" width="7" height="9" rx="1" />
          <rect x="3" y="16" width="7" height="5" rx="1" />
        </svg>
      ),
    },
    {
      href: '/vendor/login',
      label: t('Become a Vendor', 'Become a Vendor'),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 9L4.5 4H19.5L21 9" />
          <path d="M3 9C3 10.1 3.9 11 5 11C6.1 11 7 10.1 7 9C7 10.1 7.9 11 9 11C10.1 11 11 10.1 11 9C11 10.1 11.9 11 13 11C14.1 11 15 10.1 15 9C15 10.1 15.9 11 17 11C18.1 11 19 10.1 19 9C19 10.1 19.9 11 21 11" />
          <path d="M4 11V20H20V11" />
          <path d="M8 20V15H16V20" />
        </svg>
      ),
    },
    {
      href: '/settings',
      label: t('Settings', 'Settings'),
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      ),
    },
  ];

  return (
    <div style={{ paddingTop: '16px', paddingBottom: '80px', backgroundColor: '#FAF6F0', minHeight: 'calc(100dvh - 110px)' }}>
      <div className="container" style={{ maxWidth: '420px', margin: '0 auto', padding: '0 16px' }}>
        {/* Header Bar with Back Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <button
            type="button"
            onClick={handleBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '10px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E0D5',
              color: '#252C35',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={16} />
            <span>{t('Back', 'Back')}</span>
          </button>

          <h1 style={{ fontSize: '18px', fontWeight: 800, color: '#252C35', margin: 0 }}>
            {t('Menu', 'Menu')}
          </h1>

          <div style={{ width: '74px' }} />
        </div>

        {/* Clean Menu Section Matching Exact Image Format */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E8E0D5',
            boxShadow: '0 4px 16px rgba(37, 44, 53, 0.05)',
            padding: '10px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
          }}
        >
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
                padding: '13px 16px',
                fontSize: '15.5px',
                fontWeight: 500,
                color: '#212121',
                textDecoration: 'none',
                borderRadius: '8px',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              {item.icon}
              <span style={{ fontSize: '15.5px', fontWeight: 500, color: '#212121', letterSpacing: '-0.1px' }}>
                {item.label}
              </span>
            </Link>
          ))}

          {/* Clean Logout option if logged in */}
          {isLoggedIn && (
            <div style={{ borderTop: '1px solid #F1F5F9', marginTop: '6px', paddingTop: '6px' }}>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push('/');
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '13px 16px',
                  fontSize: '15.5px',
                  fontWeight: 500,
                  color: '#DC2626',
                  backgroundColor: 'transparent',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEF2F2')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <LogOut size={20} color="#DC2626" />
                <span style={{ fontSize: '15.5px', fontWeight: 500, color: '#DC2626' }}>
                  {t('Sign Out', 'Sign Out')}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
