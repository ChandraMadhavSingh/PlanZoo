'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Compass,
  CreditCard,
  HelpCircle,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  Settings,
  Sparkles,
  Star,
  Store,
  User,
  Users,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';
import { api } from '@/lib/api';
import GlobalOmniSearch from '@/components/GlobalOmniSearch';
import WhoIsShoppingModal from '@/components/WhoIsShoppingModal';

export default function MenuPage() {
  const router = useRouter();
  const { user, isLoggedIn, logout } = useAuth();
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [whoIsShoppingOpen, setWhoIsShoppingOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeUser = mounted ? user : null;
  const isCustomerLoggedIn = mounted && isLoggedIn && !!user;
  const accountHolderName = activeUser?.name?.trim() || activeUser?.email?.split('@')[0] || 'Customer';

  useEffect(() => {
    if (!mounted) return;
    const loadUnreadCount = async () => {
      try {
        const identifiers: string[] = [];
        if (activeUser?.id) identifiers.push(activeUser.id);
        if (activeUser?.email) identifiers.push(activeUser.email);
        const res = await api.getCustomerNotifications(identifiers);
        const list = Array.isArray(res?.data) ? res.data : [];
        const unread = list.filter((n) => !n.read && !n.isRead && !n.is_read).length;
        setUnreadCount(typeof res?.unreadCount === 'number' ? res.unreadCount : unread);
      } catch {
        setUnreadCount(0);
      }
    };

    loadUnreadCount();
    window.addEventListener('planzoo_notification_updated', loadUnreadCount);
    window.addEventListener('planzoo_auth_changed', loadUnreadCount);
    return () => {
      window.removeEventListener('planzoo_notification_updated', loadUnreadCount);
      window.removeEventListener('planzoo_auth_changed', loadUnreadCount);
    };
  }, [mounted, activeUser?.id, activeUser?.email]);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const quickLinks = [
    { href: '/', label: t('Home', 'Home'), desc: 'Featured vendors & celebration showcase', icon: Home, accent: '#722F37' },
    { href: '/categories', label: t('Categories Directory', 'Categories Directory'), desc: 'Browse all event service categories', icon: Sparkles, accent: '#722F37' },
    { href: '/explore', label: t('Explore Services', 'Explore Services'), desc: 'Filter vendors by budget, city & rating', icon: Compass, accent: '#722F37' },
    {
      href: '/notifications',
      label: t('Notifications', 'Notifications'),
      desc: 'Platform announcements, quotes & booking alerts',
      icon: Bell,
      accent: '#722F37',
      badge: unreadCount > 0 ? (unreadCount > 9 ? '9+' : String(unreadCount)) : undefined,
      highlight: true,
    },
  ];

  const accountLinks = [
    { href: '/profile', label: t('My Profile', 'My Profile'), icon: User },
    { href: '/dashboard', label: t('My Dashboard', 'My Dashboard'), icon: LayoutDashboard },
    { href: '/bookings', label: t('My Bookings', 'My Bookings'), icon: CalendarCheck },
    { href: '/events', label: t('My Events & Checklist', 'My Events & Checklist'), icon: Calendar },
    { href: '/messages', label: t('My Chat', 'My Chat'), icon: MessageSquare },
    { href: '/payments', label: t('Payments & Coupons', 'Payments & Coupons'), icon: CreditCard },
    { href: '/reviews', label: t('My Reviews', 'My Reviews'), icon: Star },
  ];

  const supportLinks = [
    { href: '/settings', label: t('Settings', 'Settings'), icon: Settings },
    { href: '/help', label: t('Help & Support', 'Help & Support'), icon: HelpCircle },
  ];

  return (
    <div style={{ paddingTop: '20px', paddingBottom: '100px', backgroundColor: '#FAF6F0', minHeight: 'calc(100dvh - 110px)' }}>
      <div className="container" style={{ maxWidth: '680px' }}>
        {/* Header Bar */}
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

          <h1 style={{ fontSize: '20px', fontWeight: 800, color: '#252C35', margin: 0 }}>
            {t('Menu', 'Menu')}
          </h1>

          <div style={{ width: '74px' }} />
        </div>

        {/* Omni Search */}
        <div style={{ marginBottom: '18px' }}>
          <GlobalOmniSearch isMobile />
        </div>

        {/* Account Banner Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E8E0D5',
            padding: '16px',
            marginBottom: '18px',
            boxShadow: '0 2px 10px rgba(37, 44, 53, 0.04)',
          }}
        >
          {isCustomerLoggedIn && activeUser ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '18px',
                    fontWeight: 800,
                    flexShrink: 0,
                  }}
                >
                  {(accountHolderName || 'C').charAt(0).toUpperCase()}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    className="notranslate"
                    data-no-translate="true"
                    style={{
                      fontSize: '16px',
                      fontWeight: 800,
                      color: '#252C35',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {accountHolderName}
                  </div>
                  <div
                    style={{
                      fontSize: '12.5px',
                      color: '#6E7B8D',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {activeUser.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWhoIsShoppingOpen(true)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  backgroundColor: '#F8F4EE',
                  border: '1px solid #E8E0D5',
                  color: '#722F37',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <Users size={15} />
                  {t('Manage Profiles', 'Manage Profiles')}
                </span>
                <ChevronRight size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'stretch' }}>
              <Link
                href="/login"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '11px 16px',
                  borderRadius: '10px',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <LogIn size={16} />
                <span>{t('Log In / Sign Up', 'Log In / Sign Up')}</span>
              </Link>
              <div style={{ textAlign: 'center', fontSize: '12.5px', color: '#6E7B8D' }}>
                {t('New customer?', 'New customer?')}{' '}
                <Link href="/signup" style={{ color: '#722F37', fontWeight: 700, textDecoration: 'underline' }}>
                  {t('Start here.', 'Start here.')}
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Main Navigation & Notifications */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#6E7B8D', marginBottom: '8px', paddingLeft: '4px' }}>
            Explore & Alerts
          </div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E8E0D5',
              overflow: 'hidden',
              boxShadow: '0 2px 10px rgba(37, 44, 53, 0.04)',
            }}
          >
            {quickLinks.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '14px 16px',
                    textDecoration: 'none',
                    backgroundColor: item.highlight ? '#FDFBF7' : '#FFFFFF',
                    borderBottom: idx < quickLinks.length - 1 ? '1px solid #F1ECE3' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: item.highlight ? '#722F37' : '#F8F4EE',
                        color: item.highlight ? '#FFFFFF' : item.accent,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#252C35' }}>
                        {item.label}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6E7B8D', lineHeight: 1.35 }}>
                        {item.desc}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {item.badge && (
                      <span
                        style={{
                          backgroundColor: '#722F37',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '2px 8px',
                          borderRadius: '999px',
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ChevronRight size={17} color="#8A97A6" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Account Pages */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#6E7B8D', marginBottom: '8px', paddingLeft: '4px' }}>
            Your PlanZoo Space
          </div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E8E0D5',
              overflow: 'hidden',
              boxShadow: '0 2px 10px rgba(37, 44, 53, 0.04)',
            }}
          >
            {accountLinks.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '13px 16px',
                    textDecoration: 'none',
                    borderBottom: idx < accountLinks.length - 1 ? '1px solid #F1ECE3' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '9px',
                        backgroundColor: '#F8F4EE',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} />
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#252C35' }}>
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight size={16} color="#8A97A6" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Partner & Preferences */}
        <div style={{ marginBottom: '18px' }}>
          <div style={{ fontSize: '12px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#6E7B8D', marginBottom: '8px', paddingLeft: '4px' }}>
            Vendor & Settings
          </div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E8E0D5',
              overflow: 'hidden',
              boxShadow: '0 2px 10px rgba(37, 44, 53, 0.04)',
            }}
          >
            <Link
              href="/vendor/login"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '14px 16px',
                textDecoration: 'none',
                backgroundColor: '#F8F4EE',
                borderBottom: '1px solid #E8E0D5',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: '9px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Store size={17} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: '#722F37' }}>
                    {t('Become a Vendor', 'Become a Vendor')}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6E7B8D' }}>
                    Manage listings, leads & quotes on Vendor Portal
                  </div>
                </div>
              </div>
              <ChevronRight size={16} color="#722F37" />
            </Link>

            {supportLinks.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '13px 16px',
                    textDecoration: 'none',
                    borderBottom: idx < supportLinks.length - 1 ? '1px solid #F1ECE3' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '9px',
                        backgroundColor: '#F8F4EE',
                        color: '#252C35',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} />
                    </div>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: '#252C35' }}>
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight size={16} color="#8A97A6" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Sign Out */}
        {isCustomerLoggedIn && (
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
              justifyContent: 'center',
              gap: '8px',
              padding: '13px 16px',
              borderRadius: '14px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #FECDD3',
              color: '#DC2626',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <LogOut size={16} />
            <span>{t('Logout', 'Sign Out')}</span>
          </button>
        )}
      </div>

      <WhoIsShoppingModal
        isOpen={whoIsShoppingOpen}
        onClose={() => setWhoIsShoppingOpen(false)}
      />
    </div>
  );
}
