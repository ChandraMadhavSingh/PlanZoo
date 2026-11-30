'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Bell,
  Search,
  Send,
  Trash2,
  ArrowLeft,
  X,
  AlertCircle,
  Info,
  CheckCircle2,
  CheckCheck,
  ShieldCheck,
  Building2,
  Users,
  ExternalLink,
  RefreshCw,
  Clock,
  Sparkles,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import { NotificationItem } from '@/lib/types';

interface NotificationsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  onNavigate?: (tab: string) => void;
  onDataChange?: () => void;
}

export default function NotificationsTab({
  onBack,
  showToast,
  onNavigate,
  onDataChange,
}: NotificationsTabProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'approvals' | 'vendors' | 'broadcasts'>('all');
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as NotificationItem['type'],
    userId: 'all',
    targetRole: 'all',
    link: '/explore',
  });

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const res = await api.getAdminNotifications();
      const list = Array.isArray(res?.data) ? res.data : [];
      setNotifications(list);
    } catch (err) {
      console.error(err);
      showToast('Failed to load notifications', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const openAddModal = () => {
    setFormData({
      title: 'Exciting Wedding Season Offers!',
      message: 'Exclusive discounts on top verified venues and photographers in Bhilai & Raipur.',
      type: 'info',
      userId: 'all',
      targetRole: 'all',
      link: '/explore',
    });
    setIsModalOpen(true);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) {
      showToast('Title and message are required', 'error');
      return;
    }

    try {
      await api.createNotification({
        ...formData,
        targetRole: formData.targetRole || (formData.userId === 'all' ? 'all' : undefined),
      });
      showToast('Broadcast notification dispatched and saved to database');
      if (typeof window !== 'undefined') {
        localStorage.setItem('planzoo_notification_ping', Date.now().toString());
        window.dispatchEvent(new CustomEvent('planzoo_notification_updated'));
        window.dispatchEvent(new Event('storage'));
      }
      setIsModalOpen(false);
      await loadNotifications();
      onDataChange?.();
    } catch (err) {
      showToast('Failed to send notification', 'error');
    }
  };

  const handleMarkAsRead = async (n: NotificationItem) => {
    setActionInProgressId(n.id);
    try {
      await api.markNotificationRead(n.id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, read: true, isRead: true, is_read: true } : item))
      );
      showToast('Notification marked as read');
      onDataChange?.();
    } catch (err) {
      showToast('Failed to mark notification as read', 'error');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead({ admin: true });
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, read: true, isRead: true, is_read: true }))
      );
      showToast('All notifications marked as read', 'success');
      onDataChange?.();
    } catch (err) {
      showToast('Failed to mark all as read', 'error');
    }
  };

  const handleDelete = async (n: NotificationItem) => {
    if (!window.confirm(`Delete notification "${n.title}"?`)) return;
    try {
      await api.deleteNotification(n.id);
      showToast('Notification deleted');
      setNotifications((prev) => prev.filter((item) => item.id !== n.id));
      onDataChange?.();
    } catch (err) {
      showToast('Failed to delete notification', 'error');
    }
  };

  // Metrics
  const metrics = useMemo(() => {
    const total = notifications.length;
    const unread = notifications.filter((n) => !n.read && !n.isRead && !n.is_read).length;
    const approvals = notifications.filter(
      (n) =>
        (n.title && n.title.toLowerCase().includes('approval')) ||
        (n.title && n.title.toLowerCase().includes('verification'))
    ).length;
    const isBroadcastTarget = (n: NotificationItem) => {
      const uid = n.userId || '';
      const role = (n as any).targetRole;
      return (
        uid === 'all' ||
        uid === 'all-vendors' ||
        uid === 'all_vendors' ||
        uid === 'all-customers' ||
        uid === 'all_customers' ||
        role === 'all'
      );
    };
    const broadcasts = notifications.filter(isBroadcastTarget).length;
    return { total, unread, approvals, broadcasts };
  }, [notifications]);

  // Filtered List
  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        n.title.toLowerCase().includes(q) ||
        (n.message || '').toLowerCase().includes(q) ||
        (n.userId || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      const isRead = Boolean(n.read || n.isRead || n.is_read);
      if (filterType === 'unread') return !isRead;

      if (filterType === 'approvals') {
        const titleL = (n.title || '').toLowerCase();
        return (
          titleL.includes('approval') ||
          titleL.includes('verification')
        );
      }

      if (filterType === 'vendors') {
        return (
          (n as any).targetRole === 'vendor' ||
          n.userId === 'all-vendors' ||
          n.userId === 'all_vendors' ||
          (n.userId && n.userId.startsWith('ven-')) ||
          (n.title && n.title.toLowerCase().includes('service'))
        );
      }

      if (filterType === 'broadcasts') {
        return (
          n.userId === 'all' ||
          n.userId === 'all-vendors' ||
          n.userId === 'all_vendors' ||
          n.userId === 'all-customers' ||
          n.userId === 'all_customers' ||
          (n as any).targetRole === 'all'
        );
      }

      return true;
    });
  }, [notifications, searchQuery, filterType]);

  return (
    <div>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <button
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E0D5',
              color: '#252C35',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} color="#722F37" />
            <span>Back to Dashboard</span>
          </button>
          <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '6px' }}>
            <span>Dashboard</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span style={{ color: '#252C35', fontWeight: 700 }}>Notifications & Alerts Center</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {metrics.unread > 0 && (
            <button
              onClick={handleMarkAllRead}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 16px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #E8E0D5',
                color: '#252C35',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <CheckCheck size={16} color="#15803D" />
              <span>Mark All as Read ({metrics.unread})</span>
            </button>
          )}

          <button
            onClick={openAddModal}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              fontSize: '13.5px',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(114, 47, 55, 0.25)',
            }}
          >
            <Send size={15} />
            <span>Send Broadcast Announcement</span>
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          padding: '16px 20px',
          border: '1px solid #E8E0D5',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {(
            [
              { id: 'all', label: 'All Alerts' },
              { id: 'unread', label: `Unread (${metrics.unread})` },
              { id: 'approvals', label: `vendor service approval (${metrics.approvals})` },
              { id: 'vendors', label: 'Vendor Notices' },
              { id: 'broadcasts', label: `Broadcasts (${metrics.broadcasts})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 700,
                border: filterType === tab.id ? '1.5px solid #722F37' : '1px solid #E8E0D5',
                backgroundColor: filterType === tab.id ? '#FAF6F0' : '#FFFFFF',
                color: filterType === tab.id ? '#722F37' : '#556171',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: '300px' }}>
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
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(37, 44, 53, 0.03)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAF6F0', borderBottom: '1px solid #E8E0D5', color: '#6E7B8D', fontWeight: 700 }}>
                <th style={{ padding: '14px 18px', width: '38%' }}>Title & Announcement</th>
                <th style={{ padding: '14px 18px', width: '18%' }}>Target Audience</th>
                <th style={{ padding: '14px 18px', width: '12%' }}>Type</th>
                <th style={{ padding: '14px 18px', width: '16%' }}>Time / Status</th>
                <th style={{ padding: '14px 18px', width: '16%', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Loading notifications from database...</span>
                    </div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35' }}>No notifications found</div>
                    <div style={{ fontSize: '12.5px', color: '#9AA6B7', marginTop: '4px' }}>
                      {searchQuery ? 'Try adjusting your search criteria' : 'There are no alerts in this view.'}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((n) => {
                  const isRead = Boolean(n.read || n.isRead || n.is_read);
                  const isApprovalAlert =
                    (n.title && n.title.toLowerCase().includes('approval')) ||
                    (n.title && n.title.toLowerCase().includes('verification'));

                  const uid = n.userId || '';
                  const targetRole =
                    (n as any).targetRole ||
                    (uid === 'all'
                      ? 'all'
                      : uid === 'admin'
                      ? 'admin'
                      : uid === 'all-customers' || uid === 'all_customers' || uid.startsWith('cust-')
                      ? 'customer'
                      : 'vendor');
                  const isGenericAudience = [
                    'all',
                    'admin',
                    'all-admins',
                    'all-vendors',
                    'all_vendors',
                    'all-customers',
                    'all_customers',
                  ].includes(uid);

                  return (
                    <tr
                      key={n.id}
                      style={{
                        borderBottom: '1px solid #F1ECE4',
                        backgroundColor: isRead ? '#FFFFFF' : '#FEFAF8',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      {/* Title & Message */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '9999px',
                              backgroundColor: isRead ? 'transparent' : '#DC2626',
                              marginTop: '6px',
                              flexShrink: 0,
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: isRead ? 700 : 800, color: '#252C35', fontSize: '13.5px' }}>
                              {n.title}
                            </div>
                            <div style={{ fontSize: '12px', color: '#6E7B8D', marginTop: '3px', lineHeight: 1.45 }}>
                              {n.message}
                            </div>
                            {isApprovalAlert && onNavigate && (
                              <button
                                onClick={() => onNavigate('vendor-verification')}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  marginTop: '6px',
                                  padding: '4px 10px',
                                  borderRadius: '6px',
                                  backgroundColor: '#FEE2E2',
                                  border: '1px solid #FECACA',
                                  color: '#DC2626',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                <ShieldCheck size={13} />
                                <span>Go to Vendor Verification Tab</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Target Audience */}
                      <td style={{ padding: '14px 18px' }}>
                        {targetRole === 'admin' || uid === 'admin' ? (
                          <span
                            style={{
                              backgroundColor: '#F8F4EE',
                              border: '1px solid #E8E0D5',
                              color: '#722F37',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              fontSize: '11px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <ShieldCheck size={12} />
                            <span>Admin Portal</span>
                          </span>
                        ) : targetRole === 'vendor' || uid === 'all-vendors' || uid === 'all_vendors' || uid.startsWith('ven-') ? (
                          <span
                            style={{
                              backgroundColor: '#F8F4EE',
                              border: '1px solid #E8E0D5',
                              color: '#722F37',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              fontSize: '11px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Building2 size={12} />
                            <span>{uid === 'all-vendors' || uid === 'all_vendors' ? 'Vendors Only' : 'Registered Vendor'}</span>
                          </span>
                        ) : targetRole === 'customer' || uid === 'all-customers' || uid === 'all_customers' || uid.startsWith('cust-') ? (
                          <span
                            style={{
                              backgroundColor: '#F0FDF4',
                              border: '1px solid #BBF7D0',
                              color: '#15803D',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              fontSize: '11px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Users size={12} />
                            <span>{uid === 'all-customers' || uid === 'all_customers' ? 'Customers Only' : 'Customer'}</span>
                          </span>
                        ) : (
                          <span
                            style={{
                              backgroundColor: '#EFF6FF',
                              border: '1px solid #DBEAFE',
                              color: '#1D4ED8',
                              padding: '3px 9px',
                              borderRadius: '6px',
                              fontWeight: 700,
                              fontSize: '11px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Users size={12} />
                            <span>All Users</span>
                          </span>
                        )}
                        {uid && !isGenericAudience && (
                          <div style={{ fontSize: '10.5px', color: '#9AA6B7', marginTop: '3px', fontFamily: 'monospace' }}>
                            {uid}
                          </div>
                        )}
                      </td>

                      {/* Type */}
                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            backgroundColor:
                              n.type === 'alert'
                                ? '#FEE2E2'
                                : n.type === 'booking'
                                ? '#DCFCE7'
                                : '#F3F4F6',
                            color:
                              n.type === 'alert'
                                ? '#B91C1C'
                                : n.type === 'booking'
                                ? '#15803D'
                                : '#374151',
                            padding: '3px 9px',
                            borderRadius: '9999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            textTransform: 'capitalize',
                          }}
                        >
                          {n.type || 'info'}
                        </span>
                      </td>

                      {/* Time / Status */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#6E7B8D', fontSize: '12px' }}>
                          <Clock size={12} />
                          <span>{n.timestamp || 'Recent'}</span>
                        </div>
                        <div style={{ marginTop: '3px' }}>
                          {isRead ? (
                            <span style={{ fontSize: '11px', color: '#16A34A', fontWeight: 600 }}>✓ Read</span>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#DC2626', fontWeight: 700 }}>● Unread</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          {!isRead && (
                            <button
                              onClick={() => handleMarkAsRead(n)}
                              disabled={actionInProgressId === n.id}
                              title="Mark Read"
                              style={{
                                padding: '6px 9px',
                                borderRadius: '6px',
                                backgroundColor: '#F0FDF4',
                                border: '1px solid #BBF7D0',
                                color: '#16A34A',
                                cursor: 'pointer',
                                fontSize: '11px',
                                fontWeight: 700,
                              }}
                            >
                              <CheckCircle2 size={13} />
                            </button>
                          )}

                          <button
                            onClick={() => handleDelete(n)}
                            title="Delete Notification"
                            style={{
                              padding: '6px 9px',
                              borderRadius: '6px',
                              backgroundColor: '#FEF2F2',
                              border: '1px solid #FECACA',
                              color: '#DC2626',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Broadcast Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #E8E0D5',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#252C35' }}>
                Dispatch Platform Broadcast
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSend} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Target Audience *
                </label>
                <select
                  value={formData.userId}
                  onChange={(e) => {
                    const val = e.target.value;
                    const role = val === 'all' ? 'all' : val === 'all-vendors' || val === 'all_vendors' ? 'vendor' : 'customer';
                    setFormData({ ...formData, userId: val, targetRole: role });
                  }}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                >
                  <option value="all">All Marketplace Users (Customers & Vendors)</option>
                  <option value="all-vendors">Registered Vendors Only</option>
                  <option value="all-customers">Customers Only</option>
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Broadcast Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Type
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  >
                    <option value="info">Info / News</option>
                    <option value="booking">Offer / Promotion</option>
                    <option value="alert">System Alert</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Destination Link
                  </label>
                  <input
                    type="text"
                    value={formData.link}
                    onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Broadcast Message *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#6E7B8D',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Dispatch Broadcast
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
