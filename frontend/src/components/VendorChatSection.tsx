'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Send,
  Search,
  Phone,
  Mail,
  Clock,
  Sparkles,
  CheckCheck,
  User,
  ShieldCheck,
  ChevronRight,
  Filter,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ChatThread, ChatMessage, Vendor } from '@/lib/types';

interface VendorChatSectionProps {
  myVendors: Vendor[];
  vendorUser?: any;
  initialThreadId?: string;
  onUnreadCountChange?: (count: number) => void;
}

const QUICK_REPLY_TEMPLATES = [
  '👋 Hello! Yes, we are available on your requested date. How many guests are you expecting?',
  '🍽️ Thank you for reaching out! We provide full buffet setups, live counters, and trained staff.',
  '📞 Let us connect over a brief phone call or schedule a tasting session at your convenience.',
  '📍 Please share your event date, venue location, and service preferences so we can prepare a quote.',
  '✨ Our packages are fully customizable to your celebration theme and budget.',
];

export default function VendorChatSection({
  myVendors,
  vendorUser,
  initialThreadId,
  onUnreadCountChange,
}: VendorChatSectionProps) {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>(initialThreadId || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [filterUnreadOnly, setFilterUnreadOnly] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Compute vendor IDs owned by this account
  const vendorIds = useMemo(() => {
    return Array.from(new Set(myVendors.map((v) => v.id).filter(Boolean)));
  }, [myVendors]);

  // Load threads for this vendor
  const loadThreads = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      let data: ChatThread[] = [];
      if (vendorIds.length > 0) {
        data = await api.getVendorChatThreads(vendorIds);
      }

      setThreads(data || []);

      // Calculate total unread
      const totalUnread = (data || []).reduce(
        (sum, t) => sum + (t.vendorUnreadCount || 0),
        0
      );
      if (onUnreadCountChange) onUnreadCountChange(totalUnread);

      // Select initial or first thread if none selected
      if (data && data.length > 0) {
        setActiveThreadId((curr) => {
          if (curr && data.some((t) => t.id === curr)) return curr;
          if (initialThreadId && data.some((t) => t.id === initialThreadId)) return initialThreadId;
          return data[0].id;
        });
      }
    } catch (err) {
      console.error('Error loading vendor chat threads:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadThreads();

    const handleAuthOrStorageChange = () => {
      loadThreads(true);
    };
    window.addEventListener('planzoo_auth_changed', handleAuthOrStorageChange);
    window.addEventListener('storage', handleAuthOrStorageChange);

    // Continuous background sync every 3 seconds to keep customer profile avatars, names, and new inquiries fresh
    const syncInterval = setInterval(() => {
      loadThreads(true);
    }, 3000);

    return () => {
      window.removeEventListener('planzoo_auth_changed', handleAuthOrStorageChange);
      window.removeEventListener('storage', handleAuthOrStorageChange);
      clearInterval(syncInterval);
    };
  }, [vendorIds.join(',')]);

  // Load messages when activeThreadId changes & mark read by vendor
  useEffect(() => {
    if (!activeThreadId) return;

    api.getChatMessages(activeThreadId).then((msgs) => {
      if (msgs) setMessages(msgs);
      api.markChatThreadAsRead(activeThreadId, 'vendor');

      // Zero out unread count in local state
      setThreads((prev) =>
        prev.map((t) => (t.id === activeThreadId ? { ...t, vendorUnreadCount: 0 } : t))
      );
    });

    // Real-time polling every 2.5 seconds to receive customer messages live
    const interval = setInterval(() => {
      api.getChatMessages(activeThreadId).then((msgs) => {
        if (msgs && Array.isArray(msgs)) {
          setMessages((prev) => {
            if (
              msgs.length !== prev.length ||
              (msgs.length > 0 && msgs[msgs.length - 1]?.id !== prev[prev.length - 1]?.id)
            ) {
              return msgs;
            }
            return prev;
          });
        }
      });
      loadThreads(true);
    }, 2500);

    return () => clearInterval(interval);
  }, [activeThreadId]);

  // Scroll to bottom on new messages (vertical scroll strictly inside container)
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages.length]);

  const activeThread = useMemo(() => {
    return threads.find((t) => t.id === activeThreadId) || threads[0];
  }, [threads, activeThreadId]);

  // Filtered threads list
  const filteredThreads = useMemo(() => {
    let result = threads;
    if (filterUnreadOnly) {
      result = result.filter((t) => (t.vendorUnreadCount || 0) > 0);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((t) => {
        const cName = (t.customerName || '').toLowerCase();
        const vName = (t.vendorName || '').toLowerCase();
        const lMsg = (t.lastMessage || '').toLowerCase();
        const phone = (t.customerPhone || '').toLowerCase();
        return cName.includes(q) || vName.includes(q) || lMsg.includes(q) || phone.includes(q);
      });
    }
    return result;
  }, [threads, filterUnreadOnly, searchQuery]);

  // Send vendor reply
  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !activeThread || isSending) return;

    setIsSending(true);
    setInputText('');

    try {
      const vendorName =
        activeThread.vendorName ||
        myVendors[0]?.name ||
        vendorUser?.preferences?.businessName ||
        'Vendor Representative';

      const newMsg = await api.sendChatMessage(activeThread.id, text, 'vendor', {
        senderName: vendorName,
      });

      setMessages((prev) => [...prev, newMsg]);

      // Update thread preview
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? { ...t, lastMessage: text, lastMessageTime: 'Just now' }
            : t
        )
      );
    } catch (err) {
      console.error('Error sending message as vendor:', err);
    } finally {
      setIsSending(false);
    }
  };

  const getInitials = (name?: string) => {
    if (!name) return 'CU';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  };

  if (loading) {
    return (
      <div
        className="vendor-chat-layout"
        style={{
          display: 'grid',
          gridTemplateColumns: '340px 1fr',
          gap: '20px',
          height: '620px',
          background: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #F8F4EE',
          padding: '20px',
        }}
      >
        <div style={{ height: '100%', borderRadius: '12px', background: '#F1F5F9' }} className="skeleton" />
        <div style={{ height: '100%', borderRadius: '12px', background: '#F8FAFC' }} className="skeleton" />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Info Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '14px 20px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg, #FAF6F0 0%, #F8F4EE 100%)',
          border: '1px solid #E8E0D5',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(114, 47, 55, 0.25)',
            }}
          >
            <MessageSquare size={20} />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#252C35', margin: 0 }}>
            Customer Inquiries & Live Chat
          </h2>
        </div>
      </div>

      {/* Main Two-Pane Chat Container */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '320px minmax(0, 1fr)',
          gap: '0',
          height: '660px',
          width: '100%',
          maxWidth: '100%',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #F8F4EE',
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(114, 47, 55, 0.06)',
          boxSizing: 'border-box',
        }}
        className="vendor-chat-layout"
      >
        {/* ======================================================== */}
        {/* LEFT COLUMN: CONVERSATIONS LIST                           */}
        {/* ======================================================== */}
        <div
          style={{
            borderRight: '1px solid #F8F4EE',
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#FAFAFD',
            height: '100%',
            minWidth: 0,
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
        >
          {/* Search & Filter Header */}
          <div style={{ padding: '16px', borderBottom: '1px solid #F8F4EE', backgroundColor: '#FFFFFF' }}>
            <div style={{ position: 'relative', marginBottom: '10px' }}>
              <Search
                size={16}
                color="#94A3B8"
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customers or inquiries..."
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  fontSize: '13px',
                  outline: 'none',
                  backgroundColor: '#F8FAFC',
                }}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>
                {filteredThreads.length} {filteredThreads.length === 1 ? 'Conversation' : 'Conversations'}
              </span>

              <button
                type="button"
                onClick={() => setFilterUnreadOnly((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  border: `1px solid ${filterUnreadOnly ? '#722F37' : '#E2E8F0'}`,
                  backgroundColor: filterUnreadOnly ? '#F8F4EE' : '#FFFFFF',
                  color: filterUnreadOnly ? '#722F37' : '#64748B',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Filter size={12} />
                <span>Unread Only</span>
              </button>
            </div>
          </div>

          {/* Conversations Scrollable List */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {filteredThreads.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748B' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    backgroundColor: '#F8F4EE',
                    color: '#722F37',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <MessageSquare size={22} />
                </div>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#252C35', margin: '0 0 4px 0' }}>
                  No Inquiries Found
                </h4>
                <p style={{ fontSize: '12.5px', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  {searchQuery || filterUnreadOnly
                    ? 'No conversations match your current search or filter.'
                    : 'When customers click "Chat Directly with Vendor", inquiries will appear here.'}
                </p>
              </div>
            ) : (
              filteredThreads.map((thread) => {
                const isSelected = thread.id === activeThreadId;
                const hasUnread = (thread.vendorUnreadCount || 0) > 0;
                const initials = getInitials(thread.customerName);

                return (
                  <div
                    key={thread.id}
                    onClick={() => setActiveThreadId(thread.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      padding: '14px 16px',
                      borderBottom: '1px solid #F1F5F9',
                      backgroundColor: isSelected ? '#F8F4EE' : hasUnread ? '#FAF6F0' : 'transparent',
                      borderLeft: isSelected ? '4px solid #722F37' : '4px solid transparent',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#FAF6F0';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected)
                        e.currentTarget.style.backgroundColor = hasUnread ? '#FAF6F0' : 'transparent';
                    }}
                  >
                    {/* Customer Avatar / Initial Circle */}
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      {thread.customerAvatar && !thread.customerAvatar.includes('default') ? (
                        <img
                          src={thread.customerAvatar}
                          alt={thread.customerName || 'Customer'}
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1.5px solid #E8E0D5',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '44px',
                            height: '44px',
                            borderRadius: '50%',
                            background: 'linear-gradient(135deg, #722F37 0%, #4F46E5 100%)',
                            color: '#FFFFFF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '14px',
                            letterSpacing: '0.02em',
                          }}
                        >
                          {initials}
                        </div>
                      )}
                      {/* Active green dot */}
                      <span
                        style={{
                          position: 'absolute',
                          bottom: 0,
                          right: 0,
                          width: '11px',
                          height: '11px',
                          borderRadius: '50%',
                          backgroundColor: '#10B981',
                          border: '2px solid #FFFFFF',
                        }}
                      />
                    </div>

                    {/* Customer Info & Message Preview */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: hasUnread ? 800 : 700,
                            color: isSelected ? '#252C35' : '#0F172A',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {thread.customerName || 'Customer'}
                        </span>
                        <span style={{ fontSize: '11px', color: hasUnread ? '#722F37' : '#94A3B8', fontWeight: hasUnread ? 700 : 500 }}>
                          {thread.lastMessageTime || 'Just now'}
                        </span>
                      </div>

                      {/* Inquiring Service Tag */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: '#5A232A',
                            backgroundColor: '#FFFFFF',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            border: '1px solid #E8E0D5',
                            maxWidth: '180px',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {thread.vendorName || 'Service Inquiry'}
                        </span>
                      </div>

                      {/* Last Message Snippet */}
                      <p
                        style={{
                          fontSize: '12.5px',
                          color: hasUnread ? '#252C35' : '#64748B',
                          fontWeight: hasUnread ? 600 : 400,
                          margin: 0,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {thread.lastMessage || 'New inquiry received'}
                      </p>
                    </div>

                    {/* Unread Badge Pill */}
                    {hasUnread && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: '20px',
                          height: '20px',
                          padding: '0 6px',
                          borderRadius: '9999px',
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                          flexShrink: 0,
                          marginTop: '4px',
                          boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
                        }}
                      >
                        {thread.vendorUnreadCount}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* RIGHT COLUMN: ACTIVE CHAT CONVERSATION WINDOW             */}
        {/* ======================================================== */}
        {activeThread ? (
          <div
            className="vendor-chat-right-pane"
            style={{
              display: 'flex',
              flexDirection: 'column',
              height: '100%',
              minWidth: 0,
              width: '100%',
              maxWidth: '100%',
              overflow: 'hidden',
              backgroundColor: '#FFFFFF',
              boxSizing: 'border-box',
            }}
          >
            {/* Active Thread Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 24px',
                borderBottom: '1px solid #F8F4EE',
                backgroundColor: '#FFFFFF',
                flexWrap: 'wrap',
                gap: '12px',
                minWidth: 0,
                width: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* Customer Identity */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  {activeThread.customerAvatar && !activeThread.customerAvatar.includes('default') ? (
                    <img
                      src={activeThread.customerAvatar}
                      alt={activeThread.customerName || 'Customer'}
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid #722F37',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #722F37 0%, #4F46E5 100%)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 800,
                        fontSize: '15px',
                      }}
                    >
                      {getInitials(activeThread.customerName)}
                    </div>
                  )}
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 0,
                      right: 0,
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                      border: '2px solid #FFFFFF',
                    }}
                  />
                </div>

                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                      {activeThread.customerName || 'Customer'}
                    </h3>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#059669',
                        backgroundColor: '#ECFDF5',
                        padding: '2px 8px',
                        borderRadius: '20px',
                        border: '1px solid #A7F3D0',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Portal Verified Customer
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '3px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12.5px', color: '#5A232A', fontWeight: 600 }}>
                      Inquiry for: <strong>{activeThread.vendorName}</strong>
                    </span>
                    {activeThread.customerPhone && (
                      <span style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Phone size={12} /> {activeThread.customerPhone}
                      </span>
                    )}
                    {activeThread.customerEmail && (
                      <span style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Mail size={12} /> {activeThread.customerEmail}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {activeThread.customerPhone && (
                  <a
                    href={`tel:${activeThread.customerPhone.replace(/[^0-9+]/g, '')}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      backgroundColor: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      color: '#15803D',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <Phone size={13} />
                    <span>Call Customer</span>
                  </a>
                )}
              </div>
            </div>

            {/* Conversation Messages Scroll Area */}
            <div
              ref={messagesContainerRef}
              className="vendor-chat-messages-area"
              style={{
                flex: 1,
                overflowY: 'auto',
                overflowX: 'hidden',
                padding: '24px',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                minWidth: 0,
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
              }}
            >
              {/* Security Pill */}
              <div style={{ textAlign: 'center', margin: '4px 0 12px 0', width: '100%', boxSizing: 'border-box' }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '6px 16px',
                    borderRadius: '20px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    fontSize: '11.5px',
                    color: '#64748B',
                    fontWeight: 600,
                    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                    maxWidth: '92%',
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere',
                    lineHeight: 1.4,
                    boxSizing: 'border-box',
                  }}
                >
                  <ShieldCheck size={14} color="#059669" style={{ display: 'inline', verticalAlign: '-2px', marginRight: '6px' }} />
                  <span>PlanZoo Verified Portal Chat. Responses appear directly on customer dashboard.</span>
                </span>
              </div>

              {/* Message Feed */}
              {messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#94A3B8', marginTop: '60px' }}>
                  <MessageSquare size={36} color="#CBD5E1" style={{ margin: '0 auto 10px auto' }} />
                  <p style={{ fontSize: '14px', margin: 0 }}>Start by typing a message below or using a quick template.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isVendor = msg.sender === 'vendor';
                  const isSystem = msg.sender === 'system';

                  if (isSystem) {
                    return (
                      <div key={msg.id} style={{ textAlign: 'center', margin: '8px 0', width: '100%', boxSizing: 'border-box' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#F8F4EE',
                            color: '#5B21B6',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '8px 16px',
                            borderRadius: '12px',
                            border: '1px solid #E8E0D5',
                            maxWidth: '90%',
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                            lineHeight: 1.5,
                            boxSizing: 'border-box',
                          }}
                        >
                          {msg.text}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isVendor ? 'flex-end' : 'flex-start',
                        width: '100%',
                        maxWidth: '100%',
                        minWidth: 0,
                        boxSizing: 'border-box',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '11.5px',
                          color: '#64748B',
                          marginBottom: '4px',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          maxWidth: '100%',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>{isVendor ? 'You (Vendor Representative)' : msg.senderName || activeThread.customerName || 'Customer'}</span>
                        <span>•</span>
                        <span>{msg.timestamp || 'Just now'}</span>
                      </div>

                      <div
                        className="vendor-chat-bubble"
                        style={{
                          maxWidth: '82%',
                          width: 'fit-content',
                          padding: '12px 18px',
                          borderRadius: isVendor ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                          backgroundColor: isVendor ? '#722F37' : '#FFFFFF',
                          color: isVendor ? '#FFFFFF' : '#0F172A',
                          border: isVendor ? 'none' : '1px solid #E2E8F0',
                          boxShadow: isVendor
                            ? '0 4px 14px rgba(114, 47, 55, 0.25)'
                            : '0 2px 8px rgba(0, 0, 0, 0.04)',
                          fontSize: '14px',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                          boxSizing: 'border-box',
                        }}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Reply Pills */}
            <div
              style={{
                padding: '10px 20px',
                borderTop: '1px solid #F8F4EE',
                backgroundColor: '#FAF6F0',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                overflowX: 'auto',
                minWidth: 0,
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  color: '#722F37',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  whiteSpace: 'nowrap',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  flexShrink: 0,
                }}
              >
                <Sparkles size={12} />
                Quick Reply:
              </span>

              {QUICK_REPLY_TEMPLATES.map((tmpl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(tmpl)}
                  disabled={isSending}
                  style={{
                    padding: '5px 12px',
                    borderRadius: '20px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#5A232A',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.15s ease',
                    boxShadow: '0 1px 3px rgba(90, 35, 42, 0.05)',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#722F37';
                    e.currentTarget.style.color = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#FFFFFF';
                    e.currentTarget.style.color = '#5A232A';
                  }}
                >
                  {tmpl.slice(0, 42)}...
                </button>
              ))}
            </div>

            {/* Message Composer Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="vendor-chat-input-bar"
              style={{
                padding: '16px 20px',
                borderTop: '1px solid #F8F4EE',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                minWidth: 0,
                width: '100%',
                maxWidth: '100%',
                boxSizing: 'border-box',
                flexShrink: 0,
              }}
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type your reply to customer..."
                disabled={isSending}
                style={{
                  flex: 1,
                  padding: '13px 20px',
                  borderRadius: '12px',
                  border: '1.5px solid #E2E8F0',
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: '#F8FAFC',
                  transition: 'border 0.2s',
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#E2E8F0')}
              />

              <button
                type="submit"
                disabled={!inputText.trim() || isSending}
                style={{
                  padding: '13px 24px',
                  borderRadius: '12px',
                  background: inputText.trim() && !isSending
                    ? 'linear-gradient(135deg, #722F37 0%, #5A232A 100%)'
                    : '#CBD5E1',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '14px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: inputText.trim() && !isSending ? 'pointer' : 'not-allowed',
                  boxShadow: inputText.trim() && !isSending ? '0 4px 14px rgba(114, 47, 55, 0.3)' : 'none',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
              >
                <span>Send Reply</span>
                <Send size={16} />
              </button>
            </form>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              backgroundColor: '#FAFAFD',
              padding: '40px',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                backgroundColor: '#F8F4EE',
                color: '#722F37',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '16px',
              }}
            >
              <MessageSquare size={32} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#252C35', margin: '0 0 6px 0' }}>
              Select a Customer Conversation
            </h3>
            <p style={{ fontSize: '14px', color: '#64748B', maxWidth: '380px', margin: 0, lineHeight: 1.5 }}>
              Choose an inquiry from the left sidebar to start chatting directly with the customer.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

