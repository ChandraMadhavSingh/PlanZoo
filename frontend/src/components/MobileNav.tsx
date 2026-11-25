'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, CalendarCheck, MessageSquare, User } from 'lucide-react';
import { useLanguage } from '@/lib/language';

export default function MobileNav() {
  const pathname = usePathname();
  const { t } = useLanguage();

  if (pathname?.startsWith('/vendor') || pathname?.startsWith('/admin')) {
    return null;
  }

  const tabs = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Explore', href: '/explore', icon: Compass },
    { name: 'Bookings', href: '/bookings', icon: CalendarCheck },
    { name: 'Messages', href: '/messages', icon: MessageSquare },
    { name: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <nav
      className="mobile-bottom-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: '64px',
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid #E8E0D5',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        zIndex: 900,
        boxShadow: '0 -4px 20px rgba(37, 44, 53, 0.06)',
      }}
    >
      {tabs.map((tab) => {
        const isActive = pathname === tab.href || (tab.href !== '/' && pathname.startsWith(tab.href));
        const Icon = tab.icon;
        return (
          <Link
            key={tab.name}
            href={tab.href}
            style={{
              flex: 1,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '3px',
              padding: '6px 4px',
              minWidth: 0,
              color: isActive ? '#722F37' : '#6E7B8D',
              transition: 'all 0.15s ease',
              textDecoration: 'none',
            }}
          >
            <Icon size={20} strokeWidth={isActive ? 2.5 : 1.8} />
            <span
              style={{
                fontSize: '11px',
                fontWeight: isActive ? 700 : 500,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {t(tab.name, tab.name)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
