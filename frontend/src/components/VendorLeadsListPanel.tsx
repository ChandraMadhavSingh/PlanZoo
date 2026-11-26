'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  MessageSquare,
  Smartphone,
  Phone,
  Package,
  Mail,
  Calendar,
} from 'lucide-react';
import { VendorLeadItem } from '@/lib/types';

interface VendorLeadsListPanelProps {
  leads: VendorLeadItem[];
  totalMonthCount: number;
  title?: string;
  countSuffix?: string;
  emptyTitle?: string;
  emptySubtitle?: string;
  fallbackVendorName?: string;
  showVendorName?: boolean;
  onOpenChat?: () => void;
}

const formatTimeAgo = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    const diffMs = Date.now() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  } catch {
    return 'Today';
  }
};

const formatLeadDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
};

const getLocalDateKey = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  } catch {
    return '';
  }
};

const getSearchableDateText = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const longDate = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${formatLeadDate(dateStr)} ${longDate} ${y}-${m}-${day} ${day}/${m}/${y} ${day}-${m}-${y} ${formatTimeAgo(dateStr)}`;
  } catch {
    return '';
  }
};

export default function VendorLeadsListPanel({
  leads,
  totalMonthCount,
  title = 'Monthly Inquiries Log',
  countSuffix = 'leads this month',
  emptyTitle = 'No customer leads recorded yet',
  emptySubtitle = 'When customers reach out to your registered services through PlanZoo Customer Chat, click WhatsApp enquiry, or click Call Vendor, they will appear right here with full contact details.',
  fallbackVendorName = 'PlanZoo Partner',
  showVendorName = false,
  onOpenChat,
}: VendorLeadsListPanelProps) {
  const [leadSearch, setLeadSearch] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');

  const filteredLeads = useMemo(() => {
    if (!Array.isArray(leads)) return [];
    const q = leadSearch.toLowerCase().trim();
    const tokens = q ? q.split(/\s+/) : [];

    return leads.filter((lead) => {
      if (selectedDate && getLocalDateKey(lead.createdAt) !== selectedDate) {
        return false;
      }
      if (tokens.length > 0) {
        const channelType = (lead.type || 'chat').toLowerCase();
        const channelLabel =
          channelType === 'chat'
            ? 'portal chat'
            : channelType === 'whatsapp'
            ? 'whatsapp'
            : channelType === 'call'
            ? 'phone call direct call'
            : channelType;
        const searchable = [
          lead.customerName || '',
          lead.customerPhone || '',
          lead.customerEmail || '',
          lead.subserviceName || '',
          lead.vendorName || '',
          lead.notes || '',
          channelLabel,
          getSearchableDateText(lead.createdAt),
        ]
          .join(' ')
          .toLowerCase();

        return tokens.every((token) => searchable.includes(token));
      }
      return true;
    });
  }, [leads, leadSearch, selectedDate]);

  const hasActiveFilter = Boolean(leadSearch.trim() || selectedDate);

  return (
    <div
      className="vendor-leads-panel"
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E8E0D5',
        boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
        overflow: 'hidden',
      }}
    >
      <div
        className="vendor-leads-header"
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #F1F5F9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          backgroundColor: '#FAFAF9',
        }}
      >
        <div className="vendor-leads-title-group" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: '#252C35', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={16} color="#722F37" />
            <span>{title}</span>
          </h4>
        </div>

        <div className="vendor-leads-controls" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div className="vendor-leads-search-wrap" style={{ position: 'relative', width: '270px', maxWidth: '100%' }}>
            <Search
              size={15}
              color="#94A3B8"
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={leadSearch}
              onChange={(e) => setLeadSearch(e.target.value)}
              placeholder="Search name, phone, service, email, date..."
              aria-label="Search leads by customer data or date"
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '7px 28px 7px 34px',
                borderRadius: '8px',
                border: '1.5px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#252C35',
                outline: 'none',
              }}
            />
            {leadSearch && (
              <button
                type="button"
                onClick={() => setLeadSearch('')}
                aria-label="Clear search query"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  fontSize: '14px',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ×
              </button>
            )}
          </div>

          <div className="vendor-leads-date-wrap" style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
            <Calendar
              size={14}
              color="#722F37"
              style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
            />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              aria-label="Filter leads by date"
              title="Search / filter by date"
              style={{
                boxSizing: 'border-box',
                padding: selectedDate ? '6px 26px 6px 32px' : '6px 10px 6px 32px',
                borderRadius: '8px',
                border: selectedDate ? '1.5px solid #722F37' : '1.5px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                fontSize: '12.5px',
                fontWeight: 600,
                color: selectedDate ? '#722F37' : '#475569',
                outline: 'none',
              }}
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate('')}
                aria-label="Clear selected date"
                style={{
                  position: 'absolute',
                  right: '6px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 'none',
                  background: 'none',
                  fontSize: '14px',
                  color: '#722F37',
                  cursor: 'pointer',
                  fontWeight: 800,
                }}
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {filteredLeads.length === 0 ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '16px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              backgroundColor: '#FAF6F0',
              color: '#722F37',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px auto',
            }}
          >
            <Users size={28} />
          </div>
          <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#252C35', margin: '0 0 6px 0' }}>
            {hasActiveFilter ? 'No matching leads found' : emptyTitle}
          </h4>
          <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '480px', margin: '0 auto 16px auto' }}>
            {hasActiveFilter ? 'Try adjusting or clearing your search / date filter to see leads.' : emptySubtitle}
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setLeadSearch('');
                setSelectedDate('');
              }}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <div className="vendor-leads-list" style={{ display: 'flex', flexDirection: 'column' }}>
          {filteredLeads.map((lead, idx) => {
            const channelType = (lead.type || 'chat').toLowerCase();
            const isChat = channelType === 'chat';
            const isWhatsApp = channelType === 'whatsapp';
            const isCall = channelType === 'call';

            const rawPhone = lead.customerPhone || '';
            const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

            return (
              <div
                key={lead.id || idx}
                className="vendor-lead-row"
                style={{
                  padding: '18px 20px',
                  borderBottom: idx < filteredLeads.length - 1 ? '1px solid #F1F5F9' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FAF9F6')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <div className="vendor-lead-customer" style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0, flex: '1 1 220px' }}>
                  <div
                    className="vendor-lead-avatar"
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: isChat ? '#FDF2F4' : isWhatsApp ? '#F0FDF4' : '#EFF6FF',
                      color: isChat ? '#722F37' : isWhatsApp ? '#16A34A' : '#2563EB',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '17px',
                      fontWeight: 900,
                      flexShrink: 0,
                      border: `1.5px solid ${isChat ? '#F1D4D8' : isWhatsApp ? '#BBF7D0' : '#BFDBFE'}`,
                    }}
                  >
                    {(lead.customerName || 'Customer').charAt(0).toUpperCase()}
                  </div>

                  <div className="vendor-lead-info" style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>
                        {lead.customerName || 'PlanZoo Customer'}
                      </span>

                      {isChat && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor: '#FDF2F4',
                            color: '#722F37',
                            border: '1px solid #F1D4D8',
                          }}
                        >
                          <MessageSquare size={11} />
                          <span>Portal Chat</span>
                        </span>
                      )}
                      {isWhatsApp && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor: '#F0FDF4',
                            color: '#15803D',
                            border: '1px solid #BBF7D0',
                          }}
                        >
                          <Smartphone size={11} />
                          <span>WhatsApp</span>
                        </span>
                      )}
                      {isCall && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor: '#EFF6FF',
                            color: '#1D4ED8',
                            border: '1px solid #BFDBFE',
                          }}
                        >
                          <Phone size={11} />
                          <span>Phone Call</span>
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#475569' }}>
                      <Package size={13} color="#722F37" />
                      <span style={{ fontWeight: 600 }}>
                        Inquiry:{' '}
                        <strong style={{ color: '#252C35' }}>
                          {lead.subserviceName || 'General Service Profile'}
                        </strong>
                      </span>
                      {lead.vendorName && showVendorName && (
                        <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                          • {lead.vendorName}
                        </span>
                      )}
                    </div>

                    <div className="vendor-lead-contacts" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginTop: '2px' }}>
                      {lead.customerPhone && (
                        <a
                          href={`tel:${lead.customerPhone}`}
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#2563EB',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Phone size={11} />
                          <span>{lead.customerPhone}</span>
                        </a>
                      )}
                      {lead.customerEmail && (
                        <a
                          href={`mailto:${lead.customerEmail}`}
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#64748B',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Mail size={11} />
                          <span>{lead.customerEmail}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="vendor-lead-actions-col"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div className="vendor-lead-timestamp" style={{ textAlign: 'right', marginRight: '6px' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#252C35' }}>
                      {formatLeadDate(lead.createdAt)}
                    </div>
                    <div className="vendor-lead-timeago" style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                      {formatTimeAgo(lead.createdAt)}
                    </div>
                  </div>

                  <div className="vendor-lead-buttons" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {isChat && (
                      <button
                        type="button"
                        className="vendor-lead-btn"
                        onClick={() => {
                          if (onOpenChat) {
                            onOpenChat();
                          } else {
                            window.location.href = '/vendor-dashboard?tab=chat';
                          }
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#722F37',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          boxShadow: '0 2px 6px rgba(114, 47, 55, 0.2)',
                          transition: 'background-color 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                      >
                        <MessageSquare size={13} />
                        <span>Open Chat</span>
                      </button>
                    )}

                    {cleanPhone && (
                      <a
                        className="vendor-lead-btn"
                        href={`https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${encodeURIComponent(
                          `Hi ${lead.customerName || 'there'}, thank you for contacting ${
                            lead.vendorName || fallbackVendorName
                          } on PlanZoo regarding ${lead.subserviceName || 'our services'}. How may we assist you?`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#16A34A',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          textDecoration: 'none',
                          boxShadow: '0 2px 6px rgba(22, 163, 74, 0.2)',
                          transition: 'background-color 0.15s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#15803D')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#16A34A')}
                      >
                        <Smartphone size={13} />
                        <span>WhatsApp</span>
                      </a>
                    )}

                    {cleanPhone && (
                      <a
                        className="vendor-lead-btn"
                        href={`tel:${cleanPhone}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '8px 14px',
                          borderRadius: '8px',
                          border: '1.5px solid #CBD5E1',
                          backgroundColor: '#FFFFFF',
                          color: '#0F172A',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          textDecoration: 'none',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = '#2563EB';
                          e.currentTarget.style.color = '#2563EB';
                          e.currentTarget.style.backgroundColor = '#EFF6FF';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = '#CBD5E1';
                          e.currentTarget.style.color = '#0F172A';
                          e.currentTarget.style.backgroundColor = '#FFFFFF';
                        }}
                      >
                        <Phone size={13} color="#2563EB" />
                        <span>Call</span>
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
