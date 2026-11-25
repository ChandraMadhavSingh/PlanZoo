'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Clock,
  Tag,
  CreditCard,
  Calendar,
  MessageSquare,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { NotificationItem } from '@/lib/types';

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  const getIdentifiers = useCallback(() => {
    const identifiers: string[] = [];
    if (user?.id) identifiers.push(user.id);
    if (user?.email) identifiers.push(user.email);
    return identifiers;
  }, [user?.id, user?.email]);

  const loadNotifications = useCallback(async (showSkeleton = false) => {
    if (showSkeleton) setLoading(true);
    try {
      const res = await api.getCustomerNotifications(getIdentifiers());
      const list = Array.isArray(res?.data) ? res.data : [];
      setNotifications(list);
    } catch (err) {
      console.warn('Failed to load notifications page:', err);
    } finally {
      setLoading(false);
    }
  }, [getIdentifiers]);

  useEffect(() => {
    if (!mounted) return;
    loadNotifications(true);

    const handleSync = () => loadNotifications(false);
    window.addEventListener('planzoo_notification_updated', handleSync);
    window.addEventListener('planzoo_auth_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('planzoo_notification_updated', handleSync);
      window.removeEventListener('planzoo_auth_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [mounted, loadNotifications]);

  const isItemUnread = (item: NotificationItem) => !item.read && !item.isRead && !item.is_read;

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead({
        identifiers: getIdentifiers(),
        role: 'customer',
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true, isRead: true, is_read: true })));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('planzoo_notification_updated'));
      }
    } catch (err) {
      console.error('Failed to mark all notifications read:', err);
    }
  };

  const markItemRead = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true, isRead: true, is_read: true } : n))
      );
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('planzoo_notification_updated'));
      }
    } catch (err) {
      console.error('Failed to mark notification read:', err);
    }
  };

  const handleCardClick = async (item: NotificationItem) => {
    if (isItemUnread(item)) {
      await markItemRead(item.id);
    }
    if (item.link) {
      router.push(item.link);
    }
  };

  const filtered = notifications.filter((n) => {
    if (filterType === 'all') return true;
    if (filterType === 'updates') {
      return !['booking', 'payment', 'reminder', 'offer'].includes(n.type);
    }
    return n.type === filterType;
  });

  const unreadCount = notifications.filter(isItemUnread).length;

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'booking':
        return <Calendar size={18} color="#059669" />;
      case 'payment':
        return <CreditCard size={18} color="#D97706" />;
      case 'offer':
        return <Tag size={18} color="#9333EA" />;
      case 'message':
        return <MessageSquare size={18} color="#2563EB" />;
      default:
        return <Bell size={18} color="#722F37" />;
    }
  };

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div style={{ paddingTop: '20px', paddingBottom: '100px', backgroundColor: '#FAF6F0', minHeight: 'calc(100dvh - 110px)' }}>
      <div className="container" style={{ maxWidth: '820px' }}>
        {/* Top Back Navigation */}
        <div style={{ marginBottom: '14px' }}>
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
            <span>Back</span>
          </button>
        </div>

        {/* Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '18px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Bell size={18} />
            </div>
            <div>
              <h1 style={{ fontSize: 'clamp(22px, 5vw, 28px)', fontWeight: 800, color: '#252C35', margin: 0 }}>
                Notifications
              </h1>
              {unreadCount > 0 && (
                <p style={{ fontSize: '12.5px', color: '#6E7B8D', margin: '2px 0 0' }}>
                  {unreadCount} unread update{unreadCount > 1 ? 's' : ''}
                </p>
              )}
            </div>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '13px' }}
            >
              <CheckCheck size={15} /> Mark All Read
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div
          className="no-scrollbar"
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '6px',
            marginBottom: '18px',
          }}
        >
          {[
            { id: 'all', label: 'All' },
            { id: 'updates', label: 'Admin Updates' },
            { id: 'booking', label: 'Bookings' },
            { id: 'payment', label: 'Payments' },
            { id: 'reminder', label: 'Reminders' },
            { id: 'offer', label: 'Offers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: filterType === tab.id ? '#722F37' : '#FFFFFF',
                color: filterType === tab.id ? '#FFFFFF' : '#4A5568',
                border: filterType === tab.id ? '1px solid #722F37' : '1px solid #E8E0D5',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notifications List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} style={{ height: '92px', borderRadius: '16px' }} className="skeleton" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '52px 20px',
              backgroundColor: '#FFFFFF',
              borderRadius: '18px',
              border: '1px solid #E8E0D5',
            }}
          >
            <Bell size={34} color="#722F37" style={{ marginBottom: '12px' }} />
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
              No Notifications
            </h3>
            <p style={{ fontSize: '13px', color: '#6E7B8D', marginBottom: '16px' }}>
              Exclusive announcements, quotes, and booking alerts will appear here.
            </p>
            <Link href="/explore" style={{ color: '#722F37', fontSize: '13.5px', fontWeight: 700, textDecoration: 'none' }}>
              Explore Vendors & Services →
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filtered.map((item) => {
              const isUnread = isItemUnread(item);
              return (
                <div
                  key={item.id}
                  onClick={() => handleCardClick(item)}
                  style={{
                    backgroundColor: isUnread ? '#FDFBF7' : '#FFFFFF',
                    border: isUnread ? '1px solid #E2C6C9' : '1px solid #E8E0D5',
                    borderLeft: isUnread ? '4px solid #722F37' : '1px solid #E8E0D5',
                    borderRadius: '16px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                    boxShadow: '0 2px 8px rgba(37, 44, 53, 0.04)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginBottom: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          textTransform: 'uppercase',
                          backgroundColor: '#D8C6A2',
                          color: '#252C35',
                          padding: '2px 7px',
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
                    <span
                      style={{
                        fontSize: '11.5px',
                        color: '#8A97A6',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      <Clock size={12} /> {item.timestamp || 'Just now'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#FAF6F0',
                        border: '1px solid #E8E0D5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {getIcon(item.type)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4
                        style={{
                          fontSize: '15px',
                          fontWeight: isUnread ? 700 : 600,
                          color: '#252C35',
                          margin: '0 0 4px',
                          lineHeight: 1.35,
                        }}
                      >
                        {item.title}
                      </h4>
                      <p
                        style={{
                          fontSize: '13.5px',
                          color: '#4A5568',
                          margin: 0,
                          lineHeight: 1.45,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {item.message}
                      </p>
                    </div>
                  </div>

                  {(isUnread || item.link) && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        marginTop: '12px',
                        paddingTop: '10px',
                        borderTop: '1px dashed #EDE5DA',
                        flexWrap: 'wrap',
                      }}
                    >
                      {item.link ? (
                        <Link
                          href={item.link}
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            color: '#722F37',
                            textDecoration: 'none',
                          }}
                        >
                          <span>View Details</span>
                          <ChevronRight size={14} />
                        </Link>
                      ) : (
                        <span />
                      )}

                      {isUnread && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markItemRead(item.id);
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#6E7B8D',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <CheckCircle2 size={13} /> Mark read
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
