'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  AlertTriangle,
  Info,
  ShieldCheck,
  Search,
  CheckCheck,
  Trash2,
  RefreshCw,
  Clock,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { NotificationItem, UserProfile, Vendor } from '@/lib/types';

interface VendorNotificationsSectionProps {
  vendorUser: UserProfile | null;
  myVendors: Vendor[];
  onUnreadCountChange?: (count: number) => void;
  onNavigateToTab?: (tab: 'services' | 'register' | 'chat' | 'visits') => void;
}

export default function VendorNotificationsSection({
  vendorUser,
  myVendors,
  onUnreadCountChange,
  onNavigateToTab,
}: VendorNotificationsSectionProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'approvals' | 'listings'>('all');
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Compute identifiers for this registered vendor
  const vendorIdentifiers = useMemo(() => {
    const list: string[] = [];
    if (vendorUser?.id) list.push(vendorUser.id);
    if (vendorUser?.email) list.push(vendorUser.email);
    myVendors.forEach((v) => {
      if (v.id) list.push(v.id);
      if (v.contactEmail) list.push(v.contactEmail);
    });
    return Array.from(new Set(list));
  }, [vendorUser, myVendors]);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await api.getVendorNotifications(vendorIdentifiers);
      const data = Array.isArray(res.data) ? res.data : [];
      setNotifications(data);
      const unread = data.filter((n) => !n.read).length;
      if (onUnreadCountChange) onUnreadCountChange(unread);
    } catch (err) {
      console.error('Failed to load vendor notifications:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (vendorIdentifiers.length > 0) {
      loadNotifications();
    } else {
      setIsLoading(false);
    }

    const handleSync = () => {
      if (vendorIdentifiers.length > 0) {
        loadNotifications();
      }
    };
    window.addEventListener('planzoo_notification_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('planzoo_notification_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [vendorIdentifiers]);

  const handleMarkAsRead = async (notifId: string) => {
    setActionInProgressId(notifId);
    try {
      await api.markNotificationRead(notifId);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, read: true } : n))
      );
      const remainingUnread = notifications.filter((n) => n.id !== notifId && !n.read).length;
      if (onUnreadCountChange) onUnreadCountChange(remainingUnread);
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead({
        identifiers: vendorIdentifiers,
        role: 'vendor',
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      if (onUnreadCountChange) onUnreadCountChange(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleDeleteNotification = async (notifId: string) => {
    if (!window.confirm('Are you sure you want to dismiss this notification?')) return;
    setActionInProgressId(notifId);
    try {
      await api.deleteNotification(notifId);
      setNotifications((prev) => prev.filter((n) => n.id !== notifId));
      const remainingUnread = notifications.filter((n) => n.id !== notifId && !n.read).length;
      if (onUnreadCountChange) onUnreadCountChange(remainingUnread);
    } catch (err) {
      console.error('Failed to delete notification:', err);
    } finally {
      setActionInProgressId(null);
    }
  };

  // Metrics
  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  // Filtered Notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        notif.title.toLowerCase().includes(q) ||
        (notif.message && notif.message.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (filterType === 'unread') return !notif.read;
      if (filterType === 'approvals') {
        const titleL = notif.title.toLowerCase();
        const msgL = (notif.message || '').toLowerCase();
        return (
          titleL.includes('approv') ||
          titleL.includes('verif') ||
          msgL.includes('verified')
        );
      }
      if (filterType === 'listings') {
        const titleL = notif.title.toLowerCase();
        const msgL = (notif.message || '').toLowerCase();
        return (
          titleL.includes('service') ||
          titleL.includes('package') ||
          titleL.includes('live') ||
          msgL.includes('service') ||
          msgL.includes('off live')
        );
      }
      return true;
    });
  }, [notifications, searchQuery, filterType]);

  const getNotifIcon = (n: NotificationItem) => {
    const t = (n.title || '').toLowerCase();
    if (t.includes('suspend') || t.includes('revok') || n.type === 'alert') {
      return (
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#FEE2E2', color: '#DC2626', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <AlertTriangle size={20} />
        </div>
      );
    }
    if (t.includes('approv') || t.includes('reactivat') || n.type === 'success') {
      return (
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#DCFCE7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <CheckCircle2 size={20} />
        </div>
      );
    }
    if (t.includes('verif')) {
      return (
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <ShieldCheck size={20} />
        </div>
      );
    }
    return (
      <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#FAF6F0', color: '#6E7B8D', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Bell size={20} />
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '1080px', margin: '0 auto', padding: '10px 0 40px' }}>
      {/* Top Header Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          padding: '24px 28px',
          marginBottom: '20px',
          boxShadow: '0 4px 16px rgba(114, 47, 55, 0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(114, 47, 55, 0.3)',
            }}
          >
            <Bell size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600, color: '#252C35' }}>
                Vendor Notifications
              </h1>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={loadNotifications}
            disabled={isLoading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: '#FAF6F0',
              border: '1px solid #E8E0D5',
              color: '#4A5565',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
            title="Refresh notifications"
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '8px',
                backgroundColor: '#722F37',
                border: 'none',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(114, 47, 55, 0.25)',
              }}
            >
              <CheckCheck size={16} />
              <span>Mark All as Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E8E0D5',
          padding: '14px 18px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setFilterType('all')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: filterType === 'all' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
              backgroundColor: filterType === 'all' ? '#F8F4EE' : '#FFFFFF',
              color: filterType === 'all' ? '#722F37' : '#4A5565',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            All ({notifications.length})
          </button>

          <button
            type="button"
            onClick={() => setFilterType('unread')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: filterType === 'unread' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
              backgroundColor: filterType === 'unread' ? '#F8F4EE' : '#FFFFFF',
              color: filterType === 'unread' ? '#722F37' : '#4A5565',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Unread ({unreadCount})
          </button>

          <button
            type="button"
            onClick={() => setFilterType('approvals')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: filterType === 'approvals' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
              backgroundColor: filterType === 'approvals' ? '#F8F4EE' : '#FFFFFF',
              color: filterType === 'approvals' ? '#722F37' : '#4A5565',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            service approval
          </button>

          <button
            type="button"
            onClick={() => setFilterType('listings')}
            style={{
              padding: '6px 14px',
              borderRadius: '20px',
              border: filterType === 'listings' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
              backgroundColor: filterType === 'listings' ? '#F8F4EE' : '#FFFFFF',
              color: filterType === 'listings' ? '#722F37' : '#4A5565',
              fontSize: '12.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Listing Status
          </button>
        </div>

        <div style={{ position: 'relative', minWidth: '240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '10px', color: '#9AA6B7' }} />
          <input
            type="text"
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              fontSize: '12.5px',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Notifications List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {isLoading ? (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '48px', textAlign: 'center', border: '1px solid #E8E0D5', color: '#6E7B8D' }}>
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px', color: '#722F37' }} />
            <div style={{ fontWeight: 600, fontSize: '14px' }}>Loading your vendor notifications...</div>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', padding: '54px 24px', textAlign: 'center', border: '1px solid #E8E0D5' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '20px', backgroundColor: '#FAF6F0', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
              <BellOff size={30} />
            </div>
            <h3 style={{ margin: '0 0 6px', fontSize: '16px', fontWeight: 600, color: '#252C35' }}>
              No Notifications Found
            </h3>
            <p style={{ margin: 0, fontSize: '13px', color: '#6E7B8D', maxWidth: '440px', marginLeft: 'auto', marginRight: 'auto' }}>
              {searchQuery
                ? 'No notifications match your search query.'
                : 'All verification reviews, admin approvals, inquiries, and alerts for your registered services will appear here.'}
            </p>
          </div>
        ) : (
          filteredNotifications.map((notif) => {
            const isUnread = !notif.read;

            return (
              <div
                key={notif.id}
                style={{
                  backgroundColor: isUnread ? '#FEFAF8' : '#FFFFFF',
                  borderRadius: '14px',
                  border: isUnread ? '1.5px solid #D8C6A2' : '1px solid #E8E0D5',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  boxShadow: isUnread ? '0 4px 14px rgba(114, 47, 55, 0.06)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: 1 }}>
                  {getNotifIcon(notif)}

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '3px' }}>
                      <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#252C35' }}>
                        {notif.title}
                      </span>
                      {isUnread && (
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: '#722F37',
                            display: 'inline-block',
                          }}
                          title="Unread notification"
                        />
                      )}
                      <span style={{ fontSize: '11px', color: '#9AA6B7', marginLeft: 'auto' }}>
                        {notif.timestamp || 'Recent'}
                      </span>
                    </div>

                    <p style={{ margin: '0 0 8px', fontSize: '13px', color: '#4A5565', lineHeight: '1.5' }}>
                      {notif.message}
                    </p>

                    {isUnread && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(notif.id)}
                          disabled={actionInProgressId === notif.id}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: '#722F37',
                            backgroundColor: '#F8F4EE',
                            border: '1px solid #E8E0D5',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                          }}
                        >
                          <CheckCheck size={12} />
                          <span>Mark Read</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteNotification(notif.id)}
                  disabled={actionInProgressId === notif.id}
                  title="Dismiss notification"
                  style={{
                    padding: '6px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'transparent',
                    color: '#9AA6B7',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#FEE2E2';
                    e.currentTarget.style.color = '#DC2626';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = '#9AA6B7';
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
