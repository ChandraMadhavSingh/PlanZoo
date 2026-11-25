'use client';

import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  CheckCircle2,
  FileText,
  CreditCard,
  ShieldCheck,
  Check,
  Sparkles,
  Phone,
  Video,
  Info,
  ChevronLeft,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import { ChatThread, ChatMessage } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';

function MessagesContent() {
  const searchParams = useSearchParams();
  const urlThreadId = searchParams.get('threadId') || '';
  const { user } = useAuth();
  const { t } = useLanguage();

  // Active customer account holder name resolution
  const activeCustomer = useMemo(() => {
    if (user && user.id) return user;
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return null;
  }, [user]);

  const customerName = (activeCustomer?.name || '').trim();
  const customerEmail = (activeCustomer?.email || '').toLowerCase().trim();
  const customerId = activeCustomer?.id || '';

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('chat');
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const loadThreads = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const allThreads = await api.getChatThreads();
      if (allThreads && Array.isArray(allThreads)) {
        // Filter threads strictly for this customer account: only past and present chats with vendors
        const myThreads = allThreads.filter((t) => {
          if (customerId && t.customerId === customerId) return true;
          if (customerEmail && (t.customerEmail || '').toLowerCase().trim() === customerEmail) return true;
          if (customerName && (t.customerName || '').toLowerCase().trim() === customerName.toLowerCase()) return true;
          return false;
        });

        setThreads(myThreads);

        setActiveThreadId((curr) => {
          if (urlThreadId && myThreads.some((t) => t.id === urlThreadId)) return urlThreadId;
          if (curr && myThreads.some((t) => t.id === curr)) return curr;
          return myThreads[0]?.id || '';
        });
      } else {
        setThreads([]);
        setActiveThreadId('');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadThreads();

    const handleAuthChange = () => {
      loadThreads(true);
    };
    window.addEventListener('planzoo_auth_changed', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    // Continuous background sync every 3 seconds for new vendor messages
    const syncInterval = setInterval(() => {
      loadThreads(true);
    }, 3000);

    return () => {
      window.removeEventListener('planzoo_auth_changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
      clearInterval(syncInterval);
    };
  }, [customerId, customerEmail, customerName]);

  useEffect(() => {
    if (!activeThreadId) return;

    // Load messages immediately & mark thread as read by customer
    api.getChatMessages(activeThreadId).then((msgs) => {
      if (msgs) setMessages(msgs);
      api.markChatThreadAsRead(activeThreadId, 'customer');
    });

    // Real-time live polling every 2.5 seconds for vendor responses from Vendor Portal
    const interval = setInterval(() => {
      api.getChatMessages(activeThreadId).then((msgs) => {
        if (msgs && Array.isArray(msgs)) {
          setMessages((prev) => {
            if (msgs.length !== prev.length || (msgs.length > 0 && msgs[msgs.length - 1]?.id !== prev[prev.length - 1]?.id)) {
              return msgs;
            }
            return prev;
          });
        }
      });
    }, 2500);

    return () => clearInterval(interval);
  }, [activeThreadId]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages.length]);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeThread) return;

    const textToSend = inputText;
    setInputText('');

    // Send real customer message to backend database with active customer's account name
    const newMsg = await api.sendChatMessage(activeThread.id, textToSend, 'customer', {
      senderName: customerName,
    });
    setMessages((prev) => [...prev, newMsg]);

    // Update local thread preview
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? { ...t, lastMessage: textToSend, lastMessageTime: 'Just now' }
          : t
      )
    );
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div style={{ height: '480px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
      </div>
    );
  }

  return (
    <div style={{ paddingTop: '16px', paddingBottom: '20px', boxSizing: 'border-box' }} className="customer-messages-page">
      <div className="container" style={{ maxWidth: '1280px' }}>
        
        {/* Chat Window Container */}
        <div
          style={{
            backgroundColor: '#FFF',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-md)',
            display: 'grid',
            gridTemplateColumns: '320px minmax(0, 1fr)',
            height: 'calc(100dvh - 120px)',
            maxHeight: 'calc(100dvh - 120px)',
            minHeight: '480px',
            overflow: 'hidden',
            boxSizing: 'border-box',
          }}
          className="chat-window-layout"
        >
          {/* Left Column: Vendor Threads List */}
          <div
            className={mobileView === 'chat' ? 'chat-thread-list-mobile-hidden' : ''}
            style={{
              borderRight: '1px solid var(--border-light)',
              display: 'flex',
              flexDirection: 'column',
              backgroundColor: '#FAFAFB',
              height: '100%',
              minHeight: 0,
              overflow: 'hidden',
              boxSizing: 'border-box',
            }}
          >
            {/* Thread Header */}
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-light)', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0, color: '#252C35' }}>{t('My Chats', 'My Chats')}</h2>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#722F37', backgroundColor: '#F8F4EE', padding: '2px 8px', borderRadius: '12px' }}>
                  {threads.length} {threads.length === 1 ? t('Vendor', 'Vendor') : t('Vendors', 'Vendors')}
                </span>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '4px 0 0 0' }}>
                {t('Past & present vendor conversations', 'Past & present vendor conversations')}
              </p>
            </div>

            {/* Threads Scrollable */}
            <div style={{ flex: '1 1 0%', minHeight: 0, overflowY: 'auto' }}>
              {threads.length === 0 ? (
                <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748B' }}>
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: '#F8F4EE',
                      color: '#722F37',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '10px',
                    }}
                  >
                    <MessageSquare size={20} />
                  </div>
                  <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#252C35', margin: '0 0 4px' }}>
                    {t('No Chats Yet', 'No Chats Yet')}
                  </h4>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: 0, lineHeight: 1.4 }}>
                    {t('Past and ongoing conversations with vendors will appear here.', 'Past and ongoing conversations with vendors will appear here.')}
                  </p>
                </div>
              ) : (
                threads.map((thread) => {
                  const isActive = thread.id === activeThread?.id;
                  return (
                    <div
                      key={thread.id}
                      onClick={() => {
                        setActiveThreadId(thread.id);
                        setMobileView('chat');
                      }}
                      style={{
                        padding: '16px 20px',
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'center',
                        cursor: 'pointer',
                        borderBottom: '1px solid var(--border-light)',
                        backgroundColor: isActive ? '#FFF' : 'transparent',
                        borderLeft: isActive ? '4px solid var(--brand-primary)' : '4px solid transparent',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ position: 'relative', flexShrink: 0 }}>
                        <img
                          src={thread.vendorLogo}
                          alt={thread.vendorName}
                          style={{ width: '46px', height: '46px', borderRadius: '12px', objectFit: 'cover' }}
                        />
                        {thread.online && (
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '-2px',
                              right: '-2px',
                              width: '12px',
                              height: '12px',
                              borderRadius: '50%',
                              backgroundColor: '#10B981',
                              border: '2px solid #FFF',
                            }}
                          />
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h4 style={{ fontSize: '14px', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>
                            {thread.vendorName}
                          </h4>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{thread.lastMessageTime}</span>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: '2px 0 0 0' }}>
                          {thread.lastMessage}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Conversation */}
          {activeThread ? (
            <div
              className={mobileView === 'list' ? 'chat-conversation-mobile-hidden' : ''}
              style={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                maxHeight: '100%',
                minHeight: 0,
                overflow: 'hidden',
                backgroundColor: '#FFF',
                position: 'relative',
                boxSizing: 'border-box',
              }}
            >
              
              {/* Chat Header Bar */}
              <div
                style={{
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--border-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#FFF',
                  flexShrink: 0,
                  minHeight: '64px',
                  boxSizing: 'border-box',
                  gap: '10px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    className="chat-mobile-back-btn"
                    style={{
                      alignItems: 'center',
                      gap: '4px',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#F3F4F6',
                      border: '1px solid var(--border-light)',
                      color: '#374151',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <ChevronLeft size={16} />
                    <span>Inquiries</span>
                  </button>

                  <img
                    src={activeThread.vendorLogo}
                    alt={activeThread.vendorName}
                    style={{ width: '42px', height: '42px', borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 800, margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {activeThread.vendorName}
                      </h3>
                    </div>
                    <span style={{ fontSize: '12px', color: '#10B981', fontWeight: 600 }}>● Online • Typically replies in 24 hours</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexShrink: 0 }}>
                  <span
                    style={{
                      fontSize: '12px',
                      color: '#4B5563',
                      backgroundColor: '#F3F4F6',
                      padding: '5px 12px',
                      borderRadius: '20px',
                      fontWeight: 600,
                    }}
                  >
                    Messaging as: <strong style={{ color: '#111827' }}>{customerName}</strong>
                  </span>
                  <Link
                    href={`/vendors/${activeThread.vendorId}`}
                    className="btn-primary"
                    style={{ padding: '6px 14px', fontSize: '12px' }}
                  >
                    View Portfolio
                  </Link>
                </div>
              </div>

              {/* Messages Body */}
              <div
                ref={messagesContainerRef}
                className="chat-messages-container"
                style={{
                  flex: '1 1 0%',
                  minHeight: 0,
                  padding: '20px',
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  backgroundColor: '#FAFAF9',
                  width: '100%',
                  maxWidth: '100%',
                  boxSizing: 'border-box',
                }}
              >
                {messages.map((msg) => {
                  if (msg.sender === 'system') {
                    return (
                      <div key={msg.id} style={{ display: 'flex', justifyContent: 'center', margin: '8px 0', width: '100%' }}>
                        <div
                          style={{
                            backgroundColor: '#F3F4F6',
                            border: '1px solid var(--border-light)',
                            borderRadius: 'var(--radius-pill)',
                            padding: '6px 16px',
                            fontSize: '12px',
                            color: 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            maxWidth: '90%',
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                            lineHeight: 1.4,
                          }}
                        >
                          <ShieldCheck size={14} color="#059669" style={{ flexShrink: 0 }} />
                          <span>{msg.text}</span>
                        </div>
                      </div>
                    );
                  }

                  const isCustomer = msg.sender === 'customer';

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isCustomer ? 'flex-end' : 'flex-start',
                        width: '100%',
                        maxWidth: '100%',
                        boxSizing: 'border-box',
                      }}
                    >
                      {/* Message Bubble */}
                      <div
                        style={{
                          maxWidth: '80%',
                          padding: '14px 18px',
                          borderRadius: isCustomer ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                          backgroundColor: isCustomer ? '#111827' : '#FFF',
                          color: isCustomer ? '#FFF' : 'var(--text-primary)',
                          boxShadow: 'var(--shadow-xs)',
                          border: isCustomer ? 'none' : '1px solid var(--border-light)',
                          fontSize: '14px',
                          lineHeight: 1.5,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                          overflowWrap: 'anywhere',
                          boxSizing: 'border-box',
                        }}
                      >
                        <p style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{msg.text}</p>



                        {/* Embed Payment Request Card */}
                        {msg.paymentCard && (
                          <div
                            style={{
                              marginTop: '12px',
                              padding: '14px',
                              borderRadius: 'var(--radius-md)',
                              backgroundColor: '#FEF3C7',
                              border: '1px solid #FDE68A',
                              color: '#78350F',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px' }}>
                              <CreditCard size={15} /> Advance Payment Request
                            </div>
                            <p style={{ fontSize: '13px', marginTop: '4px' }}>{msg.paymentCard.reason}</p>
                            <p style={{ fontSize: '16px', fontWeight: 800, marginTop: '4px', color: '#111827' }}>
                              ₹{msg.paymentCard.amount.toLocaleString()}
                            </p>
                            <Link
                              href={`/vendors/${activeThread.vendorId}`}
                              style={{
                                display: 'inline-block',
                                marginTop: '10px',
                                padding: '6px 14px',
                                borderRadius: 'var(--radius-pill)',
                                backgroundColor: '#D97706',
                                color: '#FFF',
                                fontWeight: 700,
                                fontSize: '12px',
                              }}
                            >
                              View Vendor
                            </Link>
                          </div>
                        )}
                      </div>

                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', padding: '0 4px' }}>
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Chat Input Bar */}
              <form
                onSubmit={handleSendMessage}
                className="chat-input-bar"
                style={{
                  padding: '14px 20px',
                  borderTop: '1px solid var(--border-light)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  backgroundColor: '#FFF',
                  flexShrink: 0,
                  minHeight: '72px',
                  boxSizing: 'border-box',
                  zIndex: 20,
                  width: '100%',
                }}
              >
                <button
                  type="button"
                  style={{ color: '#6B7280', padding: '6px' }}
                  title="Attach Photo or Document"
                >
                  <Paperclip size={20} />
                </button>

                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={`Type a message to ${activeThread?.vendorName || 'vendor'} as ${customerName}...`}
                  style={{
                    flex: 1,
                    borderRadius: 'var(--radius-pill)',
                    padding: '12px 20px',
                    fontSize: '14px',
                    border: '1px solid var(--border-light)',
                  }}
                />

                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Send size={18} />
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
                padding: '40px 24px',
                textAlign: 'center',
                backgroundColor: '#FAF5FF',
                height: '100%',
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
                <MessageSquare size={30} />
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#252C35', margin: '0 0 8px 0' }}>
                {t('My Vendor Chats', 'My Vendor Chats')}
              </h3>
              <p style={{ fontSize: '13.5px', color: '#64748B', maxWidth: '380px', margin: '0 0 20px 0', lineHeight: 1.5 }}>
                {t('Connect directly with vendors on PlanZoo. All past and ongoing messages with decorators, caterers, venues, and photographers appear here.', 'Connect directly with vendors on PlanZoo. All past and ongoing messages with decorators, caterers, venues, and photographers appear here.')}
              </p>
              <Link
                href="/explore"
                className="btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 22px',
                  borderRadius: '10px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  textDecoration: 'none',
                }}
              >
                <span>{t('Explore Vendors', 'Explore Vendors')}</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: '60px 20px' }}>
          <div style={{ height: '480px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
