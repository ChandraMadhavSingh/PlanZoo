'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Users,
  MessageSquare,
  Smartphone,
  PhoneCall,
  RefreshCw,
  type LucideProps,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, VendorLeadAnalytics } from '@/lib/types';
import PlanZooLogo from '@/components/PlanZooLogo';
import VendorLeadsListPanel from '@/components/VendorLeadsListPanel';
import { shouldVendorLogoutDueToCustomer, clearVendorSession } from '@/lib/auth-sync';

type LeadChannelType = 'all' | 'chat' | 'whatsapp' | 'call';

const CHANNEL_CONFIG: Record<
  LeadChannelType,
  {
    title: string;
    subtitle: string;
    logTitle: string;
    countSuffix: string;
    emptyTitle: string;
    emptySubtitle: string;
    accentColor: string;
    iconBg: string;
    badgeBorder: string;
    Icon: React.ComponentType<LucideProps>;
  }
> = {
  all: {
    title: 'Monthly Leads',
    subtitle: 'All customer inquiries received across Portal Chat, WhatsApp, and Direct Calls this month.',
    logTitle: 'All Monthly Inquiries',
    countSuffix: 'leads this month',
    emptyTitle: 'No monthly leads yet',
    emptySubtitle: 'Customer inquiries across Portal Chat, WhatsApp, and Direct Calls will appear here.',
    accentColor: '#722F37',
    iconBg: '#FDF2F4',
    badgeBorder: '#F1D4D8',
    Icon: Users,
  },
  chat: {
    title: 'Monthly Portal Chat',
    subtitle: 'Customers who messaged your services directly through PlanZoo Customer Chat this month.',
    logTitle: 'Portal Chat Inquiries',
    countSuffix: 'Portal Chat leads this month',
    emptyTitle: 'No Portal Chat leads this month',
    emptySubtitle: 'When customers send a message via PlanZoo Portal Chat, those leads will appear here.',
    accentColor: '#722F37',
    iconBg: '#FAF6F0',
    badgeBorder: '#E8E0D5',
    Icon: MessageSquare,
  },
  whatsapp: {
    title: 'Monthly WhatsApp',
    subtitle: 'Customers who clicked WhatsApp to connect with your business this month.',
    logTitle: 'WhatsApp Inquiries',
    countSuffix: 'WhatsApp leads this month',
    emptyTitle: 'No WhatsApp leads this month',
    emptySubtitle: 'When customers click WhatsApp enquiry on your listing, those leads will appear here.',
    accentColor: '#16A34A',
    iconBg: '#F0FDF4',
    badgeBorder: '#BBF7D0',
    Icon: Smartphone,
  },
  call: {
    title: 'Monthly Direct Calls',
    subtitle: 'Customers who tapped Call to phone your business directly this month.',
    logTitle: 'Direct Phone Call Inquiries',
    countSuffix: 'phone call leads this month',
    emptyTitle: 'No Direct Call leads this month',
    emptySubtitle: 'When customers click Call on your service listing, those leads will appear here.',
    accentColor: '#2563EB',
    iconBg: '#EFF6FF',
    badgeBorder: '#BFDBFE',
    Icon: PhoneCall,
  },
};

function VendorMonthlyLeadsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawType = (searchParams.get('type') || 'all').toLowerCase();
  const activeChannel: LeadChannelType =
    rawType === 'chat' || rawType === 'whatsapp' || rawType === 'call' ? rawType : 'all';
  const vendorIdQuery = searchParams.get('vendorId') || 'all';

  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [myVendors, setMyVendors] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>(vendorIdQuery);
  const [leadAnalytics, setLeadAnalytics] = useState<VendorLeadAnalytics | null>(null);

  useEffect(() => {
    setSelectedVendorId(vendorIdQuery || 'all');
  }, [vendorIdQuery]);

  // Verify vendor authentication and load registered services
  useEffect(() => {
    let isMounted = true;

    const init = async () => {
      if (typeof window === 'undefined') return;
      const stored = localStorage.getItem('planzoo_vendor_user') || localStorage.getItem('planzo_vendor_user');
      let parsed: any = null;
      if (stored) {
        try {
          parsed = JSON.parse(stored);
        } catch {}
      }

      const vendorToken = localStorage.getItem('planzoo_vendor_token') || localStorage.getItem('planzo_vendor_token');
      if (!parsed || !parsed.id || !vendorToken || !vendorToken.includes('.')) {
        clearVendorSession();
        router.replace('/vendor/login');
        return;
      }

      if (shouldVendorLogoutDueToCustomer(parsed)) {
        clearVendorSession();
        router.replace('/vendor/login?error=switched_to_customer');
        return;
      }

      try {
        const liveVendor = await api.getUserProfile(parsed.id);
        if (!liveVendor || !liveVendor.id) {
          clearVendorSession();
          router.replace('/vendor/login?error=account_deleted');
          return;
        }
        parsed = liveVendor;
      } catch {}

      let storedIds: string[] = [];
      try {
        const rawIds =
          localStorage.getItem(`planzoo_my_vendor_ids_${parsed.id}`) ||
          localStorage.getItem(`planzo_my_vendor_ids_${parsed.id}`);
        if (rawIds) storedIds = JSON.parse(rawIds);
      } catch {}

      try {
        const allVendors = await api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]);
        const matched = allVendors.filter((v) => {
          if (storedIds.includes(v.id)) return true;
          const vOwner = (v.businessOwner || '').trim().toLowerCase();
          const uName = (parsed?.name || '').trim().toLowerCase();
          if (vOwner && uName && vOwner === uName) return true;
          if (
            parsed?.email &&
            v.contactEmail &&
            v.contactEmail.toLowerCase().trim() === parsed.email.toLowerCase().trim()
          ) {
            return true;
          }
          if (
            parsed?.preferences?.businessName &&
            v.name &&
            v.name.toLowerCase().trim() === parsed.preferences.businessName.toLowerCase().trim()
          ) {
            return true;
          }
          if (parsed?.phone && v.contactPhone) {
            const uDigits = parsed.phone.replace(/\D/g, '');
            const vDigits = v.contactPhone.replace(/\D/g, '');
            if (uDigits.length >= 10 && vDigits.length >= 10 && uDigits.slice(-10) === vDigits.slice(-10)) {
              return true;
            }
          }
          return false;
        });

        const verifiedList = matched.filter((v) => Boolean(v.verified));
        if (isMounted) {
          setMyVendors(verifiedList.length > 0 ? verifiedList : matched);
        }
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    };

    init();
    return () => {
      isMounted = false;
    };
  }, [router]);

  const targetVendorIds = useMemo(() => {
    if (selectedVendorId && selectedVendorId !== 'all') {
      return [selectedVendorId];
    }
    return Array.from(new Set(myVendors.map((v) => v.id).filter(Boolean)));
  }, [myVendors, selectedVendorId]);

  const loadLeadAnalytics = async () => {
    if (targetVendorIds.length === 0) {
      setLeadAnalytics({
        totalLeads: 0,
        chatLeads: 0,
        whatsappLeads: 0,
        callLeads: 0,
        todayLeads: 0,
        monthLeads: 0,
        leads: [],
      });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.getVendorLeadAnalytics(targetVendorIds);
      if (res) {
        setLeadAnalytics(res);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isCheckingAuth) {
      loadLeadAnalytics();
    }
  }, [isCheckingAuth, targetVendorIds.join(',')]);

  const updateRouteParams = (nextChannel: LeadChannelType, nextVendorId = selectedVendorId) => {
    const qs = new URLSearchParams();
    qs.set('type', nextChannel);
    if (nextVendorId && nextVendorId !== 'all') {
      qs.set('vendorId', nextVendorId);
    }
    router.replace(`/vendor-dashboard/leads?${qs.toString()}`, { scroll: false });
  };

  const channelMeta = CHANNEL_CONFIG[activeChannel];
  const ChannelIcon = channelMeta.Icon;

  const channelFilteredLeads = useMemo(() => {
    const all = Array.isArray(leadAnalytics?.leads) ? leadAnalytics.leads : [];
    if (activeChannel === 'all') return all;
    return all.filter((l) => (l.type || 'chat').toLowerCase() === activeChannel);
  }, [leadAnalytics?.leads, activeChannel]);

  const activeChannelTotal = useMemo(() => {
    if (!leadAnalytics) return 0;
    if (activeChannel === 'chat') return leadAnalytics.chatLeads || 0;
    if (activeChannel === 'whatsapp') return leadAnalytics.whatsappLeads || 0;
    if (activeChannel === 'call') return leadAnalytics.callLeads || 0;
    return leadAnalytics.monthLeads ?? leadAnalytics.totalLeads ?? 0;
  }, [leadAnalytics, activeChannel]);

  const activeVendorName = useMemo(() => {
    if (!selectedVendorId || selectedVendorId === 'all') return 'All Registered Services';
    return myVendors.find((v) => v.id === selectedVendorId)?.name || 'All Registered Services';
  }, [myVendors, selectedVendorId]);

  if (isCheckingAuth) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FAF6F0',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          color: '#722F37',
        }}
      >
        <RefreshCw size={24} className="animate-spin" />
        <span style={{ fontSize: '14px', fontWeight: 700 }}>Loading Monthly Leads...</span>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF6F0',
        color: '#252C35',
        fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
      }}
    >
      {/* Top Header */}
      <header
        className="vendor-portal-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          borderBottom: '1px solid #E8E0D5',
          padding: '0 24px',
        }}
      >
        <div
          className="vendor-portal-header-inner"
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            height: '68px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <Link
            href="/vendor-dashboard?tab=visits&subtab=monthly-lead"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
          >
            <PlanZooLogo size="sm" variant="theme" showTagline={true} badge="VENDOR STUDIO" />
          </Link>

          <Link
            href="/vendor-dashboard?tab=visits&subtab=monthly-lead"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '10px',
              backgroundColor: '#FAF6F0',
              border: '1px solid #E8E0D5',
              color: '#722F37',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Monthly Leads</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main
        className="vendor-main-container"
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px 24px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        {/* Channel Summary Header Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '18px',
            border: `1.5px solid ${channelMeta.badgeBorder}`,
            padding: '20px 22px',
            boxShadow: '0 4px 16px rgba(114, 47, 55, 0.05)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flex: '1 1 280px' }}>
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '14px',
                backgroundColor: channelMeta.iconBg,
                color: channelMeta.accentColor,
                border: `1px solid ${channelMeta.badgeBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ChannelIcon size={22} color={channelMeta.accentColor} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 900, color: '#252C35' }}>
                  {channelMeta.title}
                </h1>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 800,
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    backgroundColor: channelMeta.iconBg,
                    color: channelMeta.accentColor,
                    border: `1px solid ${channelMeta.badgeBorder}`,
                  }}
                >
                  {activeChannelTotal} {leadAnalytics?.monthLabel ? `in ${leadAnalytics.monthLabel}` : 'This Month'}
                </span>
              </div>
            </div>
          </div>

          {myVendors.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <select
                value={selectedVendorId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setSelectedVendorId(nextId);
                  updateRouteParams(activeChannel, nextId);
                }}
                aria-label="Filter by registered service"
                style={{
                  padding: '8px 12px',
                  borderRadius: '10px',
                  border: '1px solid #E8E0D5',
                  backgroundColor: '#FAF6F0',
                  color: '#252C35',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  outline: 'none',
                  maxWidth: '240px',
                }}
              >
                <option value="all">All Registered Services ({myVendors.length})</option>
                {myVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Channel Switcher Tabs */}
        <div
          className="vendor-leads-channel-tabs"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '10px',
          }}
        >
          {(
            [
              { key: 'all' as const, label: 'Monthly Leads', count: leadAnalytics?.monthLeads ?? leadAnalytics?.totalLeads ?? 0 },
              { key: 'chat' as const, label: 'Monthly Portal Chat', count: leadAnalytics?.chatLeads || 0 },
              { key: 'whatsapp' as const, label: 'Monthly WhatsApp', count: leadAnalytics?.whatsappLeads || 0 },
              { key: 'call' as const, label: 'Monthly Direct Calls', count: leadAnalytics?.callLeads || 0 },
            ]
          ).map((item) => {
            const isSelected = activeChannel === item.key;
            const meta = CHANNEL_CONFIG[item.key];
            const TabIcon = meta.Icon;
            return (
              <button
                key={item.key}
                type="button"
                className="vendor-leads-channel-tab"
                onClick={() => updateRouteParams(item.key)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  border: isSelected ? `1.5px solid ${meta.accentColor}` : '1px solid #E8E0D5',
                  backgroundColor: isSelected ? '#FFFFFF' : '#FAF6F0',
                  color: isSelected ? meta.accentColor : '#475569',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  boxShadow: isSelected ? '0 4px 12px rgba(114, 47, 55, 0.08)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <span className="vendor-leads-channel-label-wrap" style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', minWidth: 0 }}>
                  <TabIcon size={15} color={isSelected ? meta.accentColor : '#64748B'} />
                  <span className="vendor-leads-channel-label" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {item.label}
                  </span>
                </span>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    backgroundColor: isSelected ? meta.iconBg : '#FFFFFF',
                    color: isSelected ? meta.accentColor : '#475569',
                    border: `1px solid ${isSelected ? meta.badgeBorder : '#E8E0D5'}`,
                    flexShrink: 0,
                  }}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Leads List */}
        {isLoading ? (
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #E8E0D5',
              padding: '56px 20px',
              textAlign: 'center',
              color: '#722F37',
            }}
          >
            <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontSize: '14px', fontWeight: 700 }}>Loading {channelMeta.title}...</div>
          </div>
        ) : (
          <VendorLeadsListPanel
            leads={channelFilteredLeads}
            totalMonthCount={activeChannelTotal}
            title={channelMeta.logTitle}
            countSuffix={channelMeta.countSuffix}
            emptyTitle={channelMeta.emptyTitle}
            emptySubtitle={channelMeta.emptySubtitle}
            fallbackVendorName={activeVendorName}
            showVendorName={myVendors.length > 1}
            onOpenChat={() => router.push('/vendor-dashboard?tab=chat')}
          />
        )}
      </main>
    </div>
  );
}

export default function VendorMonthlyLeadsPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            backgroundColor: '#FAF6F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#722F37',
            fontWeight: 700,
          }}
        >
          Loading Monthly Leads...
        </div>
      }
    >
      <VendorMonthlyLeadsContent />
    </Suspense>
  );
}
