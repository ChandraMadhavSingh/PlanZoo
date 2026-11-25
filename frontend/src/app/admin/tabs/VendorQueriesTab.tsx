'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Ticket,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Building2,
  Clock,
  CheckCircle2,
  Send,
  Trash2,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import { VendorQuery } from '@/lib/types';

interface VendorQueriesTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  onDataChange?: () => void;
}

export default function VendorQueriesTab({
  onBack,
  showToast,
  onDataChange,
}: VendorQueriesTabProps) {
  const [queries, setQueries] = useState<VendorQuery[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'in_progress' | 'resolved'>('all');
  const [actionId, setActionId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const loadQueries = async () => {
    setIsLoading(true);
    try {
      const list = await api.getVendorQueries();
      setQueries(Array.isArray(list) ? list : []);
    } catch (err) {
      console.error('Failed to load vendor queries:', err);
      showToast('Failed to load vendor queries', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQueries();
  }, []);

  const counts = useMemo(() => {
    let open = 0;
    let inProgress = 0;
    let resolved = 0;
    queries.forEach((q) => {
      const s = (q.status || 'open').toLowerCase();
      if (s === 'resolved') resolved++;
      else if (s === 'in_progress') inProgress++;
      else open++;
    });
    return { total: queries.length, open, inProgress, resolved };
  }, [queries]);

  const filteredQueries = useMemo(() => {
    return queries.filter((q) => {
      const s = (q.status || 'open').toLowerCase();
      if (statusFilter !== 'all' && s !== statusFilter) return false;

      if (searchQuery.trim()) {
        const term = searchQuery.toLowerCase().trim();
        const haystack = [
          q.ticketCode,
          q.vendorName,
          q.vendorEmail,
          q.vendorPhone,
          q.serviceName,
          q.category,
          q.subject,
          q.queryText,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      return true;
    });
  }, [queries, statusFilter, searchQuery]);

  const handleStatusChange = async (query: VendorQuery, newStatus: string) => {
    setActionId(query.id);
    try {
      const updated = await api.updateVendorQuery(query.id, { status: newStatus });
      setQueries((prev) => prev.map((item) => (item.id === query.id ? updated : item)));
      showToast(`Ticket ${query.ticketCode} marked as ${newStatus.replace('_', ' ')}`);
      onDataChange?.();
    } catch {
      showToast('Failed to update query status', 'error');
    } finally {
      setActionId(null);
    }
  };

  const handleSendReply = async (query: VendorQuery) => {
    const text = (replyDrafts[query.id] ?? '').trim();
    if (!text) {
      showToast('Please write a reply before sending', 'error');
      return;
    }

    setActionId(query.id);
    try {
      const nextStatus = query.status === 'open' ? 'in_progress' : query.status;
      const updated = await api.updateVendorQuery(query.id, {
        adminReply: text,
        status: nextStatus,
      });
      setQueries((prev) => prev.map((item) => (item.id === query.id ? updated : item)));
      setReplyingId(null);
      setReplyDrafts((prev) => {
        const copy = { ...prev };
        delete copy[query.id];
        return copy;
      });
      showToast(`Reply sent to ${query.vendorName} (${query.ticketCode})`);
      onDataChange?.();
    } catch {
      showToast('Failed to send reply', 'error');
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (query: VendorQuery) => {
    if (!confirm(`Delete query ${query.ticketCode} from ${query.vendorName}?`)) return;
    setActionId(query.id);
    try {
      await api.deleteVendorQuery(query.id);
      setQueries((prev) => prev.filter((item) => item.id !== query.id));
      showToast(`Deleted query ${query.ticketCode}`, 'info');
      onDataChange?.();
    } catch {
      showToast('Failed to delete query', 'error');
    } finally {
      setActionId(null);
    }
  };

  const getStatusStyle = (status: string) => {
    const s = (status || 'open').toLowerCase();
    if (s === 'resolved') {
      return { label: 'Resolved', bg: '#DCFCE7', color: '#15803D', border: '#BBF7D0' };
    }
    if (s === 'in_progress') {
      return { label: 'In Progress', bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
    }
    return { label: 'Open', bg: '#FEE2E2', color: '#B91C1C', border: '#FECACA' };
  };

  return (
    <div>
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #E8E0D5',
              backgroundColor: '#FFFFFF',
              color: '#722F37',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </button>

          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#252C35', margin: 0 }}>
            vendor querry
          </h1>
        </div>

        <button
          type="button"
          onClick={loadQueries}
          disabled={isLoading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid #E8E0D5',
            backgroundColor: '#FFFFFF',
            color: '#722F37',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={14} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filters & Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          border: '1px solid #E8E0D5',
          padding: '16px 20px',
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
              { key: 'all', label: `All (${counts.total})` },
              { key: 'open', label: `Open (${counts.open})` },
              { key: 'in_progress', label: `In Progress (${counts.inProgress})` },
              { key: 'resolved', label: `Resolved (${counts.resolved})` },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '8px',
                  border: active ? '1.5px solid #722F37' : '1px solid #E8E0D5',
                  backgroundColor: active ? '#722F37' : '#FAF6F0',
                  color: active ? '#FFFFFF' : '#252C35',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: 'min(100%, 220px)', flex: '1', maxWidth: '380px' }}>
          <Search
            size={15}
            color="#6E7B8D"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by vendor, ticket, email, or query..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 36px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              backgroundColor: '#FAF9F7',
              fontSize: '13px',
              color: '#252C35',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
      </div>

      {/* Queries List */}
      {isLoading ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E8E0D5',
            padding: '48px 20px',
            textAlign: 'center',
            color: '#6E7B8D',
            fontSize: '14px',
          }}
        >
          Loading vendor queries...
        </div>
      ) : filteredQueries.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E8E0D5',
            padding: '56px 24px',
            textAlign: 'center',
          }}
        >
          <Ticket size={38} color="#C5A880" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', marginBottom: '4px' }}>
            No vendor queries found
          </div>
          <div style={{ fontSize: '13px', color: '#6E7B8D' }}>
            {queries.length === 0
              ? 'Queries sent by vendors from the "raise a ticket" tab will appear here.'
              : 'Try adjusting your search or status filter.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filteredQueries.map((q) => {
            const st = getStatusStyle(q.status);
            const isReplying = replyingId === q.id;
            const isBusy = actionId === q.id;

            return (
              <div
                key={q.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '14px',
                  border: '1px solid #E8E0D5',
                  padding: '20px 24px',
                  boxShadow: '0 2px 8px rgba(37, 44, 53, 0.04)',
                }}
              >
                {/* Top Meta Bar */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        backgroundColor: '#FAF6F0',
                        color: '#722F37',
                        border: '1px solid #E8E0D5',
                        padding: '3px 9px',
                        borderRadius: '6px',
                      }}
                    >
                      {q.ticketCode}
                    </span>

                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        backgroundColor: '#F1F5F9',
                        color: '#334155',
                        padding: '3px 9px',
                        borderRadius: '6px',
                      }}
                    >
                      {q.category || 'General Query'}
                    </span>

                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 700,
                        backgroundColor: st.bg,
                        color: st.color,
                        border: `1px solid ${st.border}`,
                        padding: '3px 10px',
                        borderRadius: '9999px',
                      }}
                    >
                      {st.label}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '12px',
                        color: '#6E7B8D',
                      }}
                    >
                      <Clock size={13} />
                      {new Date(q.createdAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Vendor Contact Details */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#FAF6F0',
                    border: '1px solid #E8E0D5',
                    marginBottom: '14px',
                    fontSize: '12.5px',
                    color: '#252C35',
                  }}
                >
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                    <Building2 size={14} color="#722F37" />
                    <span>{q.vendorName}</span>
                    {q.serviceName && (
                      <span style={{ color: '#6E7B8D', fontWeight: 600 }}>({q.serviceName})</span>
                    )}
                  </div>

                  {q.vendorEmail && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#475569' }}>
                      <Mail size={13} color="#722F37" />
                      <span>{q.vendorEmail}</span>
                    </div>
                  )}

                  {q.vendorPhone && (
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#475569' }}>
                      <Phone size={13} color="#722F37" />
                      <span>{q.vendorPhone}</span>
                    </div>
                  )}
                </div>

                {/* Subject & Query Content */}
                {q.subject && (
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                    {q.subject}
                  </div>
                )}
                <div
                  style={{
                    fontSize: '14px',
                    color: '#334155',
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    backgroundColor: '#F8FAFC',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  {q.queryText}
                </div>

                {/* Existing Admin Reply */}
                {q.adminReply && (
                  <div
                    style={{
                      marginTop: '12px',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        color: '#065F46',
                        textTransform: 'uppercase',
                        marginBottom: '4px',
                      }}
                    >
                      <CheckCircle2 size={13} />
                      <span>Admin Reply</span>
                    </div>
                    <div style={{ fontSize: '13.5px', color: '#064E3B', whiteSpace: 'pre-wrap' }}>
                      {q.adminReply}
                    </div>
                  </div>
                )}

                {/* Inline Reply Editor */}
                {isReplying && (
                  <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <textarea
                      rows={3}
                      value={replyDrafts[q.id] ?? q.adminReply ?? ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder="Write your reply to the vendor..."
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1.5px solid #722F37',
                        fontSize: '13.5px',
                        fontFamily: 'inherit',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        onClick={() => setReplyingId(null)}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '8px',
                          border: '1px solid #E8E0D5',
                          backgroundColor: '#FFFFFF',
                          color: '#475569',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSendReply(q)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: '#722F37',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        <Send size={13} />
                        <span>Send Reply</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Action Footer */}
                <div
                  style={{
                    marginTop: '14px',
                    paddingTop: '12px',
                    borderTop: '1px solid #F1F5F9',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#6E7B8D' }}>
                      Status:
                    </span>
                    <select
                      value={q.status || 'open'}
                      disabled={isBusy}
                      onChange={(e) => handleStatusChange(q, e.target.value)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '7px',
                        border: '1px solid #E8E0D5',
                        backgroundColor: '#FFFFFF',
                        color: '#252C35',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(isReplying ? null : q.id);
                        if (!isReplying && replyDrafts[q.id] === undefined) {
                          setReplyDrafts((prev) => ({ ...prev, [q.id]: q.adminReply || '' }));
                        }
                      }}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #E8E0D5',
                        backgroundColor: '#FAF6F0',
                        color: '#722F37',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <MessageSquare size={13} />
                      <span>{q.adminReply ? 'Edit Reply' : 'Reply'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDelete(q)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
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
