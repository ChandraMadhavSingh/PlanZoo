'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  ChevronDown,
  ChevronRight,
  Sparkles,
  LogOut,
  Menu,
  X,
  CalendarDays,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';
import { NotificationItem } from '@/lib/types';
import LocationModal from './LocationModal';
import CategoryNavStrip from './CategoryNavStrip';
import WhoIsShoppingModal from './WhoIsShoppingModal';
import LanguageSelector from './LanguageSelector';
import GlobalOmniSearch from './GlobalOmniSearch';
import PlanEventModal from './PlanEventModal';
import PlanZooLogo from './PlanZooLogo';
import { DeliveryLocation, DEFAULT_DELIVERY_LOCATION, getStoredLocation, saveStoredLocation, resolvePincodeQuick, lookupLocation, formatLocationDisplay } from '@/lib/location';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoggedIn, logout } = useAuth();
  const { t } = useLanguage();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [deliveryLoc, setDeliveryLoc] = useState<DeliveryLocation>(DEFAULT_DELIVERY_LOCATION);
  const [whoIsShoppingOpen, setWhoIsShoppingOpen] = useState(false);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [, setAuthTick] = useState(0);

  // References for detecting outside clicks
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifsRef = useRef<HTMLDivElement>(null);

  // Customer notification states
  const [notifsOpen, setNotifsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notifsUnreadCount, setNotifsUnreadCount] = useState(0);
  const [isLoadingNotifs, setIsLoadingNotifs] = useState(false);

  // Listen for custom modal open events from GlobalOmniSearch
  useEffect(() => {
    const handleOpenWhoIsShopping = () => setWhoIsShoppingOpen(true);
    const handleOpenPlanModal = () => setIsPlanModalOpen(true);

    window.addEventListener('planzoo_open_who_is_shopping', handleOpenWhoIsShopping);
    window.addEventListener('planzoo_open_plan_modal', handleOpenPlanModal);

    return () => {
      window.removeEventListener('planzoo_open_who_is_shopping', handleOpenWhoIsShopping);
      window.removeEventListener('planzoo_open_plan_modal', handleOpenPlanModal);
    };
  }, []);

  useEffect(() => {
    setMounted(true);
    const handleAuth = () => setAuthTick((t) => t + 1);
    window.addEventListener('planzoo_auth_changed', handleAuth);
    window.addEventListener('storage', handleAuth);
    return () => {
      window.removeEventListener('planzoo_auth_changed', handleAuth);
      window.removeEventListener('storage', handleAuth);
    };
  }, []);

  // Compute active customer user from auth context once mounted
  const activeUser = mounted ? user : null;

  const isCustomerLoggedIn = mounted && isLoggedIn && !!user;
  const accountHolderName = activeUser?.name?.trim() || activeUser?.email?.split('@')[0] || 'Customer';
  const customerFirstName = accountHolderName.split(' ')[0] || 'Customer';
  const customerGreeting = `Hello ${customerFirstName}`;

  useEffect(() => {
    // Read saved delivery location
    setDeliveryLoc(getStoredLocation());

    const handleLocationEvent = (e: Event) => {
      const customEvent = e as CustomEvent<any>;
      if (customEvent.detail) {
        if (typeof customEvent.detail === 'string') {
          const pin = customEvent.detail;
          const quick = resolvePincodeQuick(pin);
          setDeliveryLoc({
            pincode: pin,
            city: quick?.city || 'Bhilai',
            state: quick?.state || 'Chhattisgarh',
            displayName: `${quick?.city || 'Bhilai'} (${pin})`,
          });
        } else if (customEvent.detail && typeof customEvent.detail === 'object') {
          setDeliveryLoc(customEvent.detail);
        }
      }
    };
    window.addEventListener('planzoo_location_changed', handleLocationEvent);

    return () => {
      window.removeEventListener('planzoo_location_changed', handleLocationEvent);
    };
  }, []);

  const updateLocation = (loc: DeliveryLocation) => {
    setDeliveryLoc(loc);
    saveStoredLocation(loc);
  };

  const handlePincodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setDeliveryLoc((prev) => ({ ...prev, pincode: val }));
    if (val.length === 6) {
      const quick = resolvePincodeQuick(val);
      const city = quick?.city || deliveryLoc.city || 'Bhilai';
      const state = quick?.state || deliveryLoc.state || 'Chhattisgarh';
      const area = quick?.area || '';
      updateLocation({
        pincode: val,
        city,
        state,
        area,
        displayName: area ? `${area}, ${city}` : `${city} (${val})`,
      });
    }
  };

  const handlePincodeBlur = () => {
    // If empty or invalid length, restore stored location without overwriting area details
    if (!deliveryLoc.pincode || deliveryLoc.pincode.length < 6) {
      setDeliveryLoc(getStoredLocation());
    }
  };

  // Close menus when user clicks outside anywhere on the screen
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (notifsRef.current && !notifsRef.current.contains(target)) {
        setNotifsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Close all popovers upon navigation / route change
  useEffect(() => {
    setUserMenuOpen(false);
    setNotifsOpen(false);
  }, [pathname]);

  // Close desktop notifications flyout when resizing to phone/mobile width
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setNotifsOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const fetchCustomerNotifications = async () => {
    try {
      setIsLoadingNotifs(true);
      const identifiers: string[] = [];
      if (activeUser?.id) identifiers.push(activeUser.id);
      if (activeUser?.email) identifiers.push(activeUser.email);

      const res = await api.getCustomerNotifications(identifiers);
      const list = Array.isArray(res?.data) ? res.data : [];
      setNotifications(list);
      const unread = list.filter((n) => !n.read && !n.isRead && !n.is_read).length;
      setNotifsUnreadCount(typeof res?.unreadCount === 'number' ? res.unreadCount : unread);
    } catch (e) {
      console.warn('Failed to load customer notifications:', e);
    } finally {
      setIsLoadingNotifs(false);
    }
  };

  useEffect(() => {
    if (!mounted) return;
    fetchCustomerNotifications();

    const handleNotifUpdate = () => fetchCustomerNotifications();
    window.addEventListener('planzoo_notification_updated', handleNotifUpdate);
    window.addEventListener('planzoo_auth_changed', handleNotifUpdate);
    window.addEventListener('storage', handleNotifUpdate);

    const interval = setInterval(fetchCustomerNotifications, 20000);

    return () => {
      window.removeEventListener('planzoo_notification_updated', handleNotifUpdate);
      window.removeEventListener('planzoo_auth_changed', handleNotifUpdate);
      window.removeEventListener('storage', handleNotifUpdate);
      clearInterval(interval);
    };
  }, [mounted, activeUser?.id, activeUser?.email]);

  const handleMarkNotifRead = async (e: React.MouseEvent, notifId: string) => {
    e.stopPropagation();
    try {
      await api.markNotificationRead(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true, isRead: true, is_read: true } : n))
      );
      setNotifsUnreadCount((c) => Math.max(0, c - 1));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('planzoo_notification_updated'));
      }
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const handleMarkAllNotifsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const identifiers: string[] = [];
      if (activeUser?.id) identifiers.push(activeUser.id);
      if (activeUser?.email) identifiers.push(activeUser.email);

      await api.markAllNotificationsRead({ identifiers, role: 'customer' });
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, read: true, isRead: true, is_read: true }))
      );
      setNotifsUnreadCount(0);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('planzoo_notification_updated'));
      }
    } catch (err) {
      console.error('Failed to mark all notifications read', err);
    }
  };

  const handleNotifClick = async (notif: NotificationItem) => {
    if (!notif.read && !notif.isRead && !notif.is_read) {
      try {
        await api.markNotificationRead(notif.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notif.id ? { ...n, read: true, isRead: true, is_read: true } : n))
        );
        setNotifsUnreadCount((c) => Math.max(0, c - 1));
      } catch (err) {
        console.error('Failed to mark read', err);
      }
    }
    if (notif.link) {
      setNotifsOpen(false);
      router.push(notif.link);
    }
  };

  const userMenuTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleUserMenuMouseEnter = () => {
    if (userMenuTimeoutRef.current) {
      clearTimeout(userMenuTimeoutRef.current);
      userMenuTimeoutRef.current = null;
    }
    setUserMenuOpen(true);
  };

  const handleUserMenuMouseLeave = () => {
    userMenuTimeoutRef.current = setTimeout(() => {
      setUserMenuOpen(false);
    }, 180);
  };

  useEffect(() => {
    return () => {
      if (userMenuTimeoutRef.current) clearTimeout(userMenuTimeoutRef.current);
    };
  }, []);

  const toggleUserMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    setUserMenuOpen((prev) => !prev);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  if (pathname?.startsWith('/vendor') || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          width: '100%',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)',
        }}
      >
        {/* ============================================================ */}
        {/* TOP UTILITY STRIP: 📍 490023 Select delivery location >      */}
        {/* ============================================================ */}
        <div
          style={{
            backgroundColor: '#F8F4EE',
            borderBottom: '1px solid #E8E0D5',
            padding: '4px 0',
          }}
        >
          <div
            className="container"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            {/* Location selector matching the user's reference image */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '3px 0',
              }}
            >
              {/* Location pin icon button */}
              <button
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  color: '#722F37',
                  flexShrink: 0,
                }}
                aria-label={t('Select delivery location', 'Select delivery location')}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#722F37" stroke="#722F37" strokeWidth="1">
                  <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                </svg>
              </button>

              {/* Flexible Pincode Input: Customer can directly insert / edit any pincode here! */}
              <input
                suppressHydrationWarning
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={deliveryLoc.pincode}
                onChange={handlePincodeChange}
                onBlur={handlePincodeBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                title={deliveryLoc.displayName || t('Click to edit pincode', 'Click to edit pincode')}
                aria-label={t('Delivery pincode', 'Delivery pincode')}
                style={{
                  fontWeight: 700,
                  color: '#252C35',
                  fontSize: '13px',
                  letterSpacing: '-0.01em',
                  width: '56px',
                  border: 'none',
                  outline: 'none',
                  backgroundColor: 'transparent',
                  padding: 0,
                  margin: 0,
                  fontFamily: 'inherit',
                  cursor: 'text',
                  flexShrink: 0,
                }}
              />

              {/* Dot separator */}
              <span style={{ color: '#CBD5E1', fontSize: '12px', userSelect: 'none' }}>•</span>

              {/* Location Name & Clickable Button opening LocationModal */}
              <button
                suppressHydrationWarning
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                title={
                  deliveryLoc.area && deliveryLoc.area !== deliveryLoc.city
                    ? `${deliveryLoc.area}, ${deliveryLoc.city} (${deliveryLoc.pincode}) - Click to change location`
                    : deliveryLoc.displayName || `${deliveryLoc.city || 'Location'} - Click to change location`
                }
                className="customer-location-btn"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: 0,
                  transition: 'opacity 0.15s ease',
                  maxWidth: 'min(380px, calc(100vw - 115px))',
                  minWidth: 0,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
              >
                <span
                  suppressHydrationWarning
                  style={{
                    fontWeight: 700,
                    color: '#722F37',
                    fontSize: '13px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {formatLocationDisplay(deliveryLoc)}
                </span>
                <ChevronRight size={14} color="#722F37" strokeWidth={2.4} style={{ flexShrink: 0 }} />
              </button>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* MAIN ROW: Logo, Blue-Bordered Search Bar, Login ⌄, More ⌄, Cart */}
        {/* ============================================================ */}
        <div
          style={{
            borderBottom: '1px solid #E8E0D5',
            backgroundColor: '#FFFFFF',
          }}
        >
          <div
            className="container customer-navbar-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: '66px',
              gap: '16px',
            }}
          >
            {/* 1. Left: PlanZoo Brand Logo */}
            <Link
              href="/"
              className="customer-navbar-logo"
              style={{
                display: 'flex',
                alignItems: 'center',
                textDecoration: 'none',
                flexShrink: 0,
              }}
              title="PlanZoo — Your Party Our Operation"
            >
              <PlanZooLogo size="md" variant="theme" showTagline={true} />
            </Link>

            {/* 2. Center: Universal Omnisearch Bar */}
            <div style={{ flex: 1, maxWidth: '740px', margin: '0 12px' }} className="desktop-only tablet-search">
              <GlobalOmniSearch />
            </div>

            {/* 3. Right: (👤) Login ⌄, 🔔 Notifications, Mobile Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexShrink: 0 }} className="navbar-actions-group">
              {/* Language Selector: 🇮🇳 EN ▾ directly beside left of Login button */}
              <LanguageSelector />

              {/* (👤) Login ⌄ Dropdown Container with hover & click support */}
              <div
                style={{ position: 'relative' }}
                ref={userMenuRef}
                onMouseEnter={handleUserMenuMouseEnter}
                onMouseLeave={handleUserMenuMouseLeave}
              >
                {isCustomerLoggedIn && activeUser ? (
                  <button
                    type="button"
                    onClick={toggleUserMenu}
                    className="notranslate"
                    data-no-translate="true"
                    aria-label="User account menu"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '6px 4px',
                      fontFamily: 'inherit',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span
                      className="customer-navbar-hello notranslate"
                      data-no-translate="true"
                      suppressHydrationWarning
                      style={{ fontSize: '15px', fontWeight: 600, color: '#212121', whiteSpace: 'nowrap' }}
                    >
                      {customerGreeting}
                    </span>
                    <ChevronDown
                      size={14}
                      color="#555555"
                      strokeWidth={2}
                      style={{
                        transition: 'transform 0.2s ease',
                        transform: userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      }}
                    />
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setUserMenuOpen(false)}
                    className="notranslate customer-login-btn"
                    data-no-translate="true"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '7px',
                      backgroundColor: '#722F37',
                      color: '#FFFFFF',
                      borderRadius: '8px',
                      padding: '7px 14px',
                      cursor: 'pointer',
                      textDecoration: 'none',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 2px 8px rgba(114, 47, 55, 0.25)',
                      flexShrink: 0,
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#5A232A')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                  >
                    <span
                      className="notranslate customer-login-btn-text"
                      data-no-translate="true"
                      suppressHydrationWarning
                      style={{ fontSize: '14px', fontWeight: 700, color: '#FFFFFF', whiteSpace: 'nowrap' }}
                    >
                      {t('Log In / Sign Up', 'Log In / Sign Up')}
                    </span>
                    <ChevronDown
                      size={14}
                      color="#FFFFFF"
                      strokeWidth={2.2}
                      className="customer-login-btn-chevron"
                      style={{
                        transition: 'transform 0.2s ease',
                        transform: userMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        flexShrink: 0,
                      }}
                    />
                  </Link>
                )}

                {/* Login Popover Menu */}
                {userMenuOpen && (
                  <div
                    className="customer-user-flyout"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '100%',
                      paddingTop: '6px',
                      zIndex: 300,
                    }}
                  >
                    <div
                      style={{
                        width: '250px',
                        backgroundColor: '#FFFFFF',
                        borderRadius: '10px',
                        boxShadow: '0 12px 32px rgba(37, 44, 53, 0.12)',
                        border: '1px solid #E8E0D5',
                        padding: '16px',
                      }}
                    >
                    {isCustomerLoggedIn && activeUser ? (
                      <>
                        <div style={{ paddingBottom: '12px', borderBottom: '1px solid #F1F5F9', marginBottom: '10px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                            <div
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '50%',
                                backgroundColor: '#722F37',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '15px',
                                fontWeight: 700,
                                flexShrink: 0,
                              }}
                            >
                              {(accountHolderName || 'U').charAt(0).toUpperCase()}
                            </div>
                            <div style={{ overflow: 'hidden' }}>
                              <div style={{ fontSize: '14px', fontWeight: 700, color: '#212121', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {accountHolderName}
                              </div>
                              <div style={{ fontSize: '11.5px', color: '#6E7B8D', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {activeUser.email}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setUserMenuOpen(false);
                              setWhoIsShoppingOpen(true);
                            }}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '6px 8px',
                              borderRadius: '6px',
                              fontSize: '12.5px',
                              fontWeight: 600,
                              color: '#007185',
                              backgroundColor: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              textAlign: 'left',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#F8FAFC';
                              e.currentTarget.style.textDecoration = 'underline';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                              e.currentTarget.style.textDecoration = 'none';
                            }}
                          >
                            <span>{t('Manage Profiles', 'Manage Profiles')}</span>
                            <span style={{ fontSize: '14px', fontWeight: 700 }}>&gt;</span>
                          </button>
                        </div>

                        {/* Exact options including My Chat from user's request */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '10px' }}>
                          <Link
                            href="/profile"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <circle cx="12" cy="10" r="3" />
                              <path d="M7 18.5C7.8 16.5 9.7 15.2 12 15.2C14.3 15.2 16.2 16.5 17 18.5" />
                            </svg>
                            <span>{t('My Profile', 'My Profile')}</span>
                          </Link>

                          <Link
                            href="/messages"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                            <span>{t('My Chat', 'My Chat')}</span>
                          </Link>

                          <Link
                            href="/dashboard"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="3" width="7" height="9" rx="1" />
                              <rect x="14" y="3" width="7" height="5" rx="1" />
                              <rect x="14" y="12" width="7" height="9" rx="1" />
                              <rect x="3" y="16" width="7" height="5" rx="1" />
                            </svg>
                            <span>{t('My Dashboard', 'My Dashboard')}</span>
                          </Link>

                          <Link
                            href="/vendor/login"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 9L4.5 4H19.5L21 9" />
                              <path d="M3 9C3 10.1 3.9 11 5 11C6.1 11 7 10.1 7 9C7 10.1 7.9 11 9 11C10.1 11 11 10.1 11 9C11 10.1 11.9 11 13 11C14.1 11 15 10.1 15 9C15 10.1 15.9 11 17 11C18.1 11 19 10.1 19 9C19 10.1 19.9 11 21 11" />
                              <path d="M4 11V20H20V11" />
                              <path d="M8 20V15H16V20" />
                            </svg>
                            <span>{t('Become a Vendor', 'Become a Vendor')}</span>
                          </Link>

                          <Link
                            href="/settings"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="3" />
                              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                            </svg>
                            <span>{t('Settings', 'Settings')}</span>
                          </Link>
                        </div>

                        <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '10px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              logout();
                              setUserMenuOpen(false);
                              router.push('/');
                            }}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px',
                              padding: '8px',
                              borderRadius: '6px',
                              border: '1px solid #E2E8F0',
                              backgroundColor: '#FFF',
                              color: '#EF4444',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <LogOut size={14} /> {t('Logout', 'Sign Out')}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            marginBottom: '12px',
                            paddingBottom: '14px',
                            borderBottom: '1px solid #F1F5F9',
                          }}
                        >
                          <Link
                            href="/login"
                            onClick={() => setUserMenuOpen(false)}
                            style={{
                              display: 'block',
                              width: '100%',
                              padding: '8px 16px',
                              backgroundColor: '#D8C6A2',
                              border: '1px solid #C9B58E',
                              borderRadius: '10px',
                              color: '#252C35',
                              fontSize: '13px',
                              fontWeight: 700,
                              textDecoration: 'none',
                              textAlign: 'center',
                              boxShadow: '0 2px 5px rgba(216, 198, 162, 0.4)',
                              transition: 'background-color 0.15s ease',
                              cursor: 'pointer',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#C9B58E')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#D8C6A2')}
                          >
                            {t('Log In / Sign Up', 'Log In / Sign Up')}
                          </Link>
                          <div style={{ fontSize: '12px', color: '#6E7B8D', marginTop: '9px' }}>
                            {t('New customer?', 'New customer?')}{' '}
                            <Link
                              href="/signup"
                              onClick={() => setUserMenuOpen(false)}
                              style={{
                                color: '#722F37',
                                textDecoration: 'underline',
                                fontWeight: 500,
                              }}
                            >
                              {t('Start here.', 'Start here.')}
                            </Link>
                          </div>
                        </div>

                        {/* Exact 4 options from user's reference images */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <Link
                            href="/profile"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="10" />
                              <circle cx="12" cy="10" r="3" />
                              <path d="M7 18.5C7.8 16.5 9.7 15.2 12 15.2C14.3 15.2 16.2 16.5 17 18.5" />
                            </svg>
                            <span>{t('My Profile', 'My Profile')}</span>
                          </Link>

                          <Link
                            href="/dashboard"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <rect x="3" y="3" width="7" height="9" rx="1" />
                              <rect x="14" y="3" width="7" height="5" rx="1" />
                              <rect x="14" y="12" width="7" height="9" rx="1" />
                              <rect x="3" y="16" width="7" height="5" rx="1" />
                            </svg>
                            <span>{t('My Dashboard', 'My Dashboard')}</span>
                          </Link>





                          <Link
                            href="/vendor/login"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 9L4.5 4H19.5L21 9" />
                              <path d="M3 9C3 10.1 3.9 11 5 11C6.1 11 7 10.1 7 9C7 10.1 7.9 11 9 11C10.1 11 11 10.1 11 9C11 10.1 11.9 11 13 11C14.1 11 15 10.1 15 9C15 10.1 15.9 11 17 11C18.1 11 19 10.1 19 9C19 10.1 19.9 11 21 11" />
                              <path d="M4 11V20H20V11" />
                              <path d="M8 20V15H16V20" />
                            </svg>
                            <span>{t('Become a Vendor', 'Become a Vendor')}</span>
                          </Link>

                          <Link
                            href="/settings"
                            onClick={() => setUserMenuOpen(false)}
                            style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '9px 12px', fontSize: '14px', fontWeight: 500, color: '#212121', textDecoration: 'none', borderRadius: '6px', transition: 'background-color 0.15s ease' }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#212121" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                              <circle cx="12" cy="12" r="3" />
                              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                            </svg>
                            <span>{t('Settings', 'Settings')}</span>
                          </Link>
                        </div>
                      </>
                    )}
                    </div>
                  </div>
                )}
              </div>

              {/* 🔔 Customer Notification Logo / Sign & Interactive Panel */}
              <div
                style={{ position: 'relative' }}
                ref={notifsRef}
              >
                <button
                  type="button"
                  className="customer-notif-btn"
                  onClick={() => {
                    if (typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches) {
                      setUserMenuOpen(false);
                      setNotifsOpen(false);
                      if (pathname === '/notifications') {
                        if (window.history.length > 1) {
                          router.back();
                        } else {
                          router.push('/');
                        }
                      } else {
                        router.push('/notifications');
                      }
                      return;
                    }
                    setNotifsOpen((prev) => !prev);
                  }}
                  aria-label="Customer notifications"
                  title="Notifications from PlanZoo & Admin"
                  style={{
                    position: 'relative',
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    backgroundColor: notifsOpen || pathname === '/notifications' ? '#FAF6F0' : '#FFFFFF',
                    border: notifsOpen || pathname === '/notifications' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: notifsOpen || pathname === '/notifications' ? '0 2px 8px rgba(114, 47, 55, 0.15)' : '0 1px 3px rgba(0,0,0,0.04)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#FAF6F0';
                    e.currentTarget.style.borderColor = '#C9B58E';
                  }}
                  onMouseLeave={(e) => {
                    if (!notifsOpen && pathname !== '/notifications') {
                      e.currentTarget.style.backgroundColor = '#FFFFFF';
                      e.currentTarget.style.borderColor = '#E8E0D5';
                    }
                  }}
                >
                  <Bell
                    size={19}
                    color="#722F37"
                    strokeWidth={2.2}
                    style={{
                      transition: 'transform 0.2s ease',
                      transform: notifsOpen || pathname === '/notifications' ? 'scale(1.08)' : 'scale(1)',
                    }}
                  />
                  {notifsUnreadCount > 0 && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-5px',
                        right: '-5px',
                        backgroundColor: '#722F37',
                        color: '#FFFFFF',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        minWidth: '18px',
                        height: '18px',
                        borderRadius: '999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '0 4px',
                        boxShadow: '0 2px 6px rgba(114, 47, 55, 0.4)',
                        border: '2px solid #FFFFFF',
                        lineHeight: 1,
                      }}
                    >
                      {notifsUnreadCount > 9 ? '9+' : notifsUnreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown Flyout (desktop) */}
                {notifsOpen && (
                  <div
                    className="customer-notif-flyout"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 10px)',
                      width: '380px',
                      maxWidth: 'calc(100vw - 24px)',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '16px',
                      boxShadow: '0 16px 40px rgba(37, 44, 53, 0.16)',
                      border: '1px solid #E8E0D5',
                      zIndex: 350,
                      overflow: 'hidden',
                    }}
                  >
                    {/* Header */}
                    <div
                      style={{
                        padding: '14px 16px',
                        backgroundColor: '#FAF6F0',
                        borderBottom: '1px solid #E8E0D5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px' }}>
                        <div
                          style={{
                            width: '28px',
                            height: '28px',
                            borderRadius: '8px',
                            backgroundColor: '#722F37',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: '0 2px 6px rgba(114, 47, 55, 0.25)',
                          }}
                        >
                          <Bell size={14} strokeWidth={2.5} />
                        </div>
                        <div>
                          <span style={{ fontSize: '14.5px', fontWeight: 800, color: '#252C35' }}>
                            Notifications
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {notifsUnreadCount > 0 && (
                          <button
                            type="button"
                            onClick={handleMarkAllNotifsRead}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              background: 'none',
                              border: 'none',
                              color: '#722F37',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              padding: '4px 8px',
                              borderRadius: '6px',
                              transition: 'background-color 0.15s ease',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F0E8DC')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                            title="Mark all as read"
                          >
                            <CheckCheck size={14} />
                            <span>Mark read</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setNotifsOpen(false)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#6E7B8D',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: '6px',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F0E8DC')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                          aria-label="Close notifications"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Notification List */}
                    <div
                      style={{
                        maxHeight: '380px',
                        overflowY: 'auto',
                        padding: '4px 0',
                      }}
                    >
                      {isLoadingNotifs && notifications.length === 0 ? (
                        <div style={{ padding: '36px 20px', textAlign: 'center', color: '#6E7B8D', fontSize: '13px' }}>
                          Loading notifications...
                        </div>
                      ) : notifications.length === 0 ? (
                        <div
                          style={{
                            padding: '36px 20px',
                            textAlign: 'center',
                            color: '#6E7B8D',
                          }}
                        >
                          <div
                            style={{
                              width: '46px',
                              height: '46px',
                              borderRadius: '50%',
                              backgroundColor: '#FAF6F0',
                              color: '#722F37',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              margin: '0 auto 12px',
                              border: '1px solid #E8E0D5',
                            }}
                          >
                            <Bell size={22} strokeWidth={1.8} />
                          </div>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35', marginBottom: '4px' }}>
                            No notifications yet
                          </div>
                          <div style={{ fontSize: '12px', color: '#6E7B8D', maxWidth: '260px', margin: '0 auto' }}>
                            Exclusive announcements, offers, and booking notices sent by admin will appear here.
                          </div>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const isUnread = !notif.read && !notif.isRead && !notif.is_read;
                          return (
                            <div
                              key={notif.id}
                              onClick={() => handleNotifClick(notif)}
                              style={{
                                padding: '12px 16px',
                                borderBottom: '1px solid #F1ECE3',
                                backgroundColor: isUnread ? '#FDFBF7' : '#FFFFFF',
                                borderLeft: isUnread ? '3.5px solid #722F37' : '3.5px solid transparent',
                                cursor: 'pointer',
                                transition: 'background-color 0.15s ease',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FAF6F0')}
                              onMouseLeave={(e) =>
                                (e.currentTarget.style.backgroundColor = isUnread ? '#FDFBF7' : '#FFFFFF')
                              }
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  justifyContent: 'space-between',
                                  gap: '10px',
                                  marginBottom: '4px',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                  <span
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: 800,
                                      letterSpacing: '0.04em',
                                      textTransform: 'uppercase',
                                      backgroundColor: '#D8C6A2',
                                      color: '#252C35',
                                      padding: '1.5px 6px',
                                      borderRadius: '4px',
                                    }}
                                  >
                                    Admin Update
                                  </span>
                                  {isUnread && (
                                    <span
                                      style={{
                                        width: '7px',
                                        height: '7px',
                                        borderRadius: '50%',
                                        backgroundColor: '#722F37',
                                        display: 'inline-block',
                                      }}
                                    />
                                  )}
                                </div>
                                <span style={{ fontSize: '11px', color: '#8A97A6', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '3px' }}>
                                  <Clock size={11} /> {notif.timestamp || 'Just now'}
                                </span>
                              </div>

                              <div
                                style={{
                                  fontSize: '13.5px',
                                  fontWeight: isUnread ? 700 : 600,
                                  color: '#252C35',
                                  marginBottom: '4px',
                                  lineHeight: 1.35,
                                }}
                              >
                                {notif.title}
                              </div>

                              <div
                                style={{
                                  fontSize: '12.5px',
                                  color: '#4A5568',
                                  lineHeight: 1.45,
                                  marginBottom: isUnread ? '8px' : '0',
                                }}
                              >
                                {notif.message}
                              </div>

                              {isUnread && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'flex-end',
                                    paddingTop: '6px',
                                    marginTop: '6px',
                                    borderTop: '1px dashed #EDE5DA',
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => handleMarkNotifRead(e, notif.id)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#6E7B8D',
                                      fontSize: '11.5px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '3px',
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.color = '#722F37';
                                      e.currentTarget.style.backgroundColor = '#F0E8DC';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.color = '#6E7B8D';
                                      e.currentTarget.style.backgroundColor = 'transparent';
                                    }}
                                  >
                                    <CheckCircle2 size={12} /> Mark read
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Footer */}
                    <div
                      style={{
                        padding: '10px 16px',
                        backgroundColor: '#FAF6F0',
                        borderTop: '1px solid #E8E0D5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                      }}
                    >
                      <Link
                        href="/notifications"
                        onClick={() => setNotifsOpen(false)}
                        style={{
                          color: '#722F37',
                          fontWeight: 700,
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        View All Notifications →
                      </Link>
                      <span style={{ color: '#8A97A6', fontSize: '11px' }}>
                        PlanZoo Alerts
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  setNotifsOpen(false);
                  if (pathname === '/menu') {
                    if (typeof window !== 'undefined' && window.history.length > 1) {
                      router.back();
                    } else {
                      router.push('/');
                    }
                  } else {
                    router.push('/menu');
                  }
                }}
                className="mobile-only customer-mobile-menu-btn"
                aria-label={pathname === '/menu' ? 'Close menu' : 'Open menu'}
                title={pathname === '/menu' ? 'Close menu' : 'Menu'}
                style={{
                  display: 'none',
                  padding: '6px',
                  color: pathname === '/menu' ? '#722F37' : '#1E293B',
                  backgroundColor: pathname === '/menu' ? '#FAF6F0' : 'transparent',
                  border: pathname === '/menu' ? '1px solid #E8E0D5' : 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                {pathname === '/menu' ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search Row below header on mobile screens */}
        <div
          className="mobile-search-strip mobile-only"
          style={{
            padding: '8px 16px',
            backgroundColor: '#F8F4EE',
            borderBottom: '1px solid #E8E0D5',
          }}
        >
          <GlobalOmniSearch isMobile />
        </div>

        {/* ============================================================ */}
        {/* BOTTOM ROW: The 14-Category Dual-Tone Illustrated Nav Strip   */}
        {/* ============================================================ */}
        <CategoryNavStrip />
      </header>



      {/* Location Selector Modal */}
      {isLocationModalOpen && (
        <LocationModal
          currentPincode={deliveryLoc.pincode}
          currentCity={deliveryLoc.city}
          currentArea={deliveryLoc.area}
          onSelectLocation={(newLoc) => {
            updateLocation(newLoc);
          }}
          onClose={() => setIsLocationModalOpen(false)}
        />
      )}

      {/* Who is shopping? Profile Modal */}
      <WhoIsShoppingModal
        isOpen={whoIsShoppingOpen}
        onClose={() => setWhoIsShoppingOpen(false)}
      />

      {/* Plan Event Modal */}
      {isPlanModalOpen && <PlanEventModal onClose={() => setIsPlanModalOpen(false)} />}
    </>
  );
}
