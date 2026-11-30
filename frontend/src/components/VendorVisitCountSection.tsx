'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  TrendingUp,
  Calendar,
  Clock,
  Eye,
  Users,
  MessageSquare,
  BarChart2,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  MapPin,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  CheckCircle2,
  Package,
  Phone,
  PhoneCall,
  Filter,
  ExternalLink,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, VendorVisitAnalytics } from '@/lib/types';

interface VendorVisitCountSectionProps {
  myVendors: Vendor[];
  vendorUser?: any;
  onNavigateToTab?: (tab: string) => void;
}

export default function VendorVisitCountSection({
  myVendors,
  vendorUser,
  onNavigateToTab,
}: VendorVisitCountSectionProps) {
  const router = useRouter();

  // Four sub-tabs: 'day', 'month', 'over all', 'monthly lead'
  const [selectedTab, setSelectedTab] = useState<'day' | 'month' | 'over all' | 'monthly lead' | 'lead'>('day');
  const [selectedVendorId, setSelectedVendorId] = useState<string>('all');
  const [analytics, setAnalytics] = useState<VendorVisitAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const subtab = new URLSearchParams(window.location.search).get('subtab');
    if (subtab === 'monthly-lead' || subtab === 'lead') {
      setSelectedTab('monthly lead');
    }
  }, []);

  const openMonthlyLeadsPage = (channelType: 'all' | 'chat' | 'whatsapp' | 'call') => {
    const qs = new URLSearchParams();
    qs.set('type', channelType);
    if (selectedVendorId && selectedVendorId !== 'all') {
      qs.set('vendorId', selectedVendorId);
    }
    router.push(`/vendor-dashboard/leads?${qs.toString()}`);
  };

  const vendorIds = useMemo(() => {
    return Array.from(new Set(myVendors.map((v) => v.id).filter(Boolean)));
  }, [myVendors]);

  const loadAnalytics = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      let targetIds: string[] = [];
      if (selectedVendorId === 'all') {
        targetIds = vendorIds;
      } else {
        targetIds = [selectedVendorId];
      }
      const data = await api.getVendorVisitAnalytics(targetIds);
      if (data) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Error loading vendor visit analytics:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [selectedVendorId, vendorIds.join(',')]);

  const activeVendorName = useMemo(() => {
    if (selectedVendorId === 'all') return 'All Registered Services';
    const v = myVendors.find((item) => item.id === selectedVendorId);
    return v ? v.name : 'All Services';
  }, [selectedVendorId, myVendors]);

  // Format time ago for recent logs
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* ======================================================== */}
      {/* SECTION HEADER BANNER                                    */}
      {/* ======================================================== */}
      <div
        className="vendor-visit-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          padding: '20px 24px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #FAF6F0 0%, #F8F4EE 100%)',
          border: '1px solid #E8E0D5',
          boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(114, 47, 55, 0.3)',
              flexShrink: 0,
            }}
          >
            <TrendingUp size={24} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                visit count/ lead
              </h2>
            </div>
          </div>
        </div>

        {/* Right Controls: Vendor Service Selector */}
        {myVendors.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #E8E0D5',
                color: '#45181C',
                fontSize: '13px',
                fontWeight: 700,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="all">All Services ({myVendors.length})</option>
              {myVendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* THREE TABS: 'day', 'month', 'over all'                   */}
      {/* ======================================================== */}
      <div
        className="vendor-visit-subtabs"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px',
          borderRadius: '12px',
          backgroundColor: '#F1F5F9',
          border: '1px solid #E2E8F0',
          width: 'fit-content',
          maxWidth: '100%',
        }}
      >
        <button
          type="button"
          onClick={() => setSelectedTab('day')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 22px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: selectedTab === 'day' ? '#722F37' : 'transparent',
            color: selectedTab === 'day' ? '#FFFFFF' : '#475569',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: selectedTab === 'day' ? '0 4px 12px rgba(114, 47, 55, 0.28)' : 'none',
            textTransform: 'lowercase',
            whiteSpace: 'nowrap',
          }}
        >
          <Clock size={16} />
          <span>day</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab('month')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 22px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: selectedTab === 'month' ? '#722F37' : 'transparent',
            color: selectedTab === 'month' ? '#FFFFFF' : '#475569',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: selectedTab === 'month' ? '0 4px 12px rgba(114, 47, 55, 0.28)' : 'none',
            textTransform: 'lowercase',
            whiteSpace: 'nowrap',
          }}
        >
          <Calendar size={16} />
          <span>month</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab('over all')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 22px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: selectedTab === 'over all' ? '#722F37' : 'transparent',
            color: selectedTab === 'over all' ? '#FFFFFF' : '#475569',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: selectedTab === 'over all' ? '0 4px 12px rgba(114, 47, 55, 0.28)' : 'none',
            textTransform: 'lowercase',
            whiteSpace: 'nowrap',
          }}
        >
          <Globe size={16} />
          <span>over all</span>
        </button>

        <button
          type="button"
          onClick={() => setSelectedTab('monthly lead')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 22px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: selectedTab === 'monthly lead' || (selectedTab as string) === 'lead' ? '#722F37' : 'transparent',
            color: selectedTab === 'monthly lead' || (selectedTab as string) === 'lead' ? '#FFFFFF' : '#475569',
            fontSize: '14px',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all 0.18s ease',
            boxShadow: selectedTab === 'monthly lead' || (selectedTab as string) === 'lead' ? '0 4px 12px rgba(114, 47, 55, 0.28)' : 'none',
            textTransform: 'lowercase',
            whiteSpace: 'nowrap',
          }}
        >
          <Users size={16} />
          <span>monthly lead</span>
          {analytics?.leads && (analytics.leads.monthLeads > 0 || analytics.leads.totalLeads > 0) && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2px 8px',
                borderRadius: '999px',
                fontSize: '11px',
                fontWeight: 600,
                backgroundColor: selectedTab === 'monthly lead' || (selectedTab as string) === 'lead' ? '#FFFFFF' : '#722F37',
                color: selectedTab === 'monthly lead' || (selectedTab as string) === 'lead' ? '#722F37' : '#FFFFFF',
                marginLeft: '2px',
              }}
            >
              {analytics.leads.monthLeads ?? analytics.leads.totalLeads}
            </span>
          )}
        </button>
      </div>

      {/* Loading Skeleton */}
      {loading && !analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: '16px' }}>
          <div style={{ height: '120px', borderRadius: '14px', backgroundColor: '#F1F5F9' }} className="skeleton" />
          <div style={{ height: '120px', borderRadius: '14px', backgroundColor: '#F1F5F9' }} className="skeleton" />
          <div style={{ height: '120px', borderRadius: '14px', backgroundColor: '#F1F5F9' }} className="skeleton" />
          <div style={{ height: '120px', borderRadius: '14px', backgroundColor: '#F1F5F9' }} className="skeleton" />
        </div>
      )}

      {analytics && (
        <>
          {/* ======================================================== */}
          {/* TAB 1: DAY VIEW                                          */}
          {/* ======================================================== */}
          {selectedTab === 'day' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Day Key Stat Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Today's Total Visits */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Today&apos;s Total Visits</span>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: '#F8F4EE',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Eye size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.day.todayTotal.toLocaleString()}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: analytics.day.percentChange >= 0 ? '#16A34A' : '#DC2626',
                          backgroundColor: analytics.day.percentChange >= 0 ? '#DCFCE7' : '#FEE2E2',
                          padding: '2px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        {analytics.day.percentChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {Math.abs(analytics.day.percentChange)}%
                      </span>
                      <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>vs yesterday ({analytics.day.yesterdayTotal})</span>
                    </div>
                  </div>
                </div>

                {/* Unique Visitors Today */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Unique Visitors</span>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: '#F8F4EE',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Users size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.day.uniqueVisitorsToday.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#5A232A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Individual customer devices
                    </span>
                  </div>
                </div>

                {/* Peak Traffic Hour */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Peak Traffic Hour</span>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: '#F8F4EE',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Clock size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '20px', fontWeight: 600, color: '#722F37', lineHeight: 1.2 }}>
                      {analytics.day.peakHour}
                    </div>
                    <span style={{ fontSize: '12px', color: '#64748B', display: 'block', marginTop: '8px' }}>
                      Highest customer exploration
                    </span>
                  </div>
                </div>

                {/* Direct Inquiries Today */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Chat Inquiries Today</span>
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: '#DCFCE7',
                        color: '#15803D',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MessageSquare size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.overall.totalInquiries}
                    </div>
                    <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Active portal chat inquiries
                    </span>
                  </div>
                </div>
              </div>

              {/* Hourly Traffic Bar Chart */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '24px',
                  border: '1px solid #F8F4EE',
                  boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                      Today&apos;s Hourly Visit Breakdown (00:00 - 23:00)
                    </h3>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#5A232A', fontWeight: 700 }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '3px', backgroundColor: '#722F37', display: 'inline-block' }} />
                    <span>Hourly Visits</span>
                  </div>
                </div>

                {/* Bars Container */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '6px',
                    height: '180px',
                    paddingTop: '20px',
                    borderBottom: '1px solid #F1F5F9',
                  }}
                >
                  {analytics.day.hourly.map((item, idx) => {
                    const maxV = Math.max(...analytics.day.hourly.map((h) => h.visits), 1);
                    const heightPercent = Math.max((item.visits / maxV) * 100, item.visits > 0 ? 12 : 3);
                    const isPeak = item.visits > 0 && item.visits === maxV;

                    return (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          height: '100%',
                          justifyContent: 'flex-end',
                        }}
                        title={`${item.label}: ${item.visits} visits`}
                      >
                        {item.visits > 0 && (
                          <span style={{ fontSize: '10px', fontWeight: 600, color: isPeak ? '#722F37' : '#64748B', marginBottom: '4px' }}>
                            {item.visits}
                          </span>
                        )}
                        <div
                          style={{
                            width: '100%',
                            height: `${heightPercent}%`,
                            borderRadius: '4px 4px 0 0',
                            backgroundColor: isPeak ? '#722F37' : item.visits > 0 ? '#D8C6A2' : '#E2E8F0',
                            transition: 'height 0.3s ease',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                {/* X-axis labels (Every 3 hours) */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: '#94A3B8' }}>
                  <span>12 AM</span>
                  <span>3 AM</span>
                  <span>6 AM</span>
                  <span>9 AM</span>
                  <span>12 PM</span>
                  <span>3 PM</span>
                  <span>6 PM</span>
                  <span>9 PM</span>
                  <span>11 PM</span>
                </div>
              </div>

              {/* Subservices & Recent Logs Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                {/* Subservices Viewed Today */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Package size={17} color="#722F37" />
                    <span>Subservices Visited Today</span>
                  </h3>

                  {analytics.day.subservicesToday.length === 0 ? (
                    <p style={{ fontSize: '13px', color: '#94A3B8', margin: 0 }}>No subservice views recorded yet today.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {analytics.day.subservicesToday.map((sub, idx) => {
                        const total = analytics.day.todayTotal || 1;
                        const pct = Math.round((sub.visits / total) * 100);
                        return (
                          <div key={idx}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                              <span style={{ color: '#252C35' }}>{sub.name}</span>
                              <span style={{ color: '#722F37' }}>{sub.visits} views ({pct}%)</span>
                            </div>
                            <div style={{ height: '7px', borderRadius: '4px', backgroundColor: '#F1F5F9', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', backgroundColor: '#722F37', borderRadius: '4px' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Live Visitors Log */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={17} color="#722F37" />
                    <span>Recent Visitor Activity Stream</span>
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '280px', overflowY: 'auto' }}>
                    {analytics.day.recentLogs.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                        No customer visits recorded yet today.
                      </div>
                    ) : (
                      analytics.day.recentLogs.slice(0, 7).map((log) => (
                        <div
                          key={log.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 12px',
                            borderRadius: '10px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #F1F5F9',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div
                              style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '8px',
                                backgroundColor: '#F8F4EE',
                                color: '#722F37',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '12px',
                                fontWeight: 600,
                              }}
                            >
                              {log.device === 'Mobile' ? <Smartphone size={14} /> : <Monitor size={14} />}
                            </div>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 700, color: '#0F172A' }}>
                                {log.visitorName || 'Guest Visitor'}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748B' }}>
                                {log.city} • {log.subserviceName || 'General'}
                              </div>
                            </div>
                          </div>

                          <span style={{ fontSize: '11.5px', color: '#94A3B8', fontWeight: 600 }}>
                            {formatTimeAgo(log.visitedAt)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: MONTH VIEW                                        */}
          {/* ======================================================== */}
          {selectedTab === 'month' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Month Metric Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Total Monthly Visits */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Visits This Month</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Calendar size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.month.monthTotal.toLocaleString()}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '2px',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          color: analytics.month.percentChange >= 0 ? '#16A34A' : '#DC2626',
                          backgroundColor: analytics.month.percentChange >= 0 ? '#DCFCE7' : '#FEE2E2',
                          padding: '2px 6px',
                          borderRadius: '6px',
                        }}
                      >
                        {analytics.month.percentChange >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                        {Math.abs(analytics.month.percentChange)}%
                      </span>
                      <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>vs last month ({analytics.month.lastMonthTotal})</span>
                    </div>
                  </div>
                </div>

                {/* Unique Monthly Visitors */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Unique Customers</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.month.uniqueVisitorsMonth.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#5A232A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Individual customer reach
                    </span>
                  </div>
                </div>

                {/* Daily Average */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Daily Average</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.month.dailyAverage.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#64748B', display: 'block', marginTop: '8px' }}>
                      Average visits per day
                    </span>
                  </div>
                </div>

                {/* Inquiry Conversion Rate */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Chat Conversion</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <MessageSquare size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#16A34A', lineHeight: 1 }}>
                      {analytics.month.conversionRate}%
                    </div>
                    <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Visits converted to inquiries
                    </span>
                  </div>
                </div>
              </div>

              {/* Month Daily Trend Graph */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '24px',
                  border: '1px solid #F8F4EE',
                  boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                      Day-by-Day Traffic for Current Month
                    </h3>
                    <p style={{ fontSize: '12.5px', color: '#64748B', margin: '3px 0 0 0' }}>
                      Daily visitor trajectory over the calendar month.
                    </p>
                  </div>
                  <span style={{ fontSize: '12px', color: '#5A232A', fontWeight: 700, backgroundColor: '#F8F4EE', padding: '4px 10px', borderRadius: '20px' }}>
                    {analytics.month.monthTotal} Total Monthly Visits
                  </span>
                </div>

                {/* Month Bars */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: '4px',
                    height: '180px',
                    paddingTop: '20px',
                    borderBottom: '1px solid #F1F5F9',
                  }}
                >
                  {analytics.month.daily.map((item, idx) => {
                    const maxV = Math.max(...analytics.month.daily.map((d) => d.visits), 1);
                    const heightPercent = item.visits > 0 ? Math.max((item.visits / maxV) * 100, 8) : 3;
                    const isToday = idx === analytics.month.daily.length - 1;

                    return (
                      <div
                        key={idx}
                        style={{
                          flex: 1,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          height: '100%',
                          justifyContent: 'flex-end',
                        }}
                        title={`${item.label}: ${item.visits} visits`}
                      >
                        <div
                          style={{
                            width: '100%',
                            height: `${heightPercent}%`,
                            borderRadius: '3px 3px 0 0',
                            backgroundColor: item.visits > 0 ? (isToday ? '#722F37' : '#E8E0D5') : '#E2E8F0',
                            transition: 'height 0.3s ease',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '11px', color: '#94A3B8' }}>
                  <span>Day 1</span>
                  <span>Day 7</span>
                  <span>Day 14</span>
                  <span>Day 21</span>
                  <span>Today</span>
                </div>
              </div>

              {/* Weekly and Acquisition Sources */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                {/* Weekly Totals */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <BarChart2 size={17} color="#722F37" />
                    <span>Weekly Traffic Progression</span>
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {analytics.month.weekly.map((w, idx) => {
                      const total = analytics.month.monthTotal || 1;
                      const pct = Math.round((w.visits / total) * 100);
                      return (
                        <div key={idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                            <span style={{ color: '#252C35' }}>{w.week}</span>
                            <span style={{ color: '#722F37' }}>{w.visits} visits ({pct}%)</span>
                          </div>
                          <div style={{ height: '7px', borderRadius: '4px', backgroundColor: '#F1F5F9', overflow: 'hidden' }}>
                            <div style={{ width: `${pct}%`, height: '100%', backgroundColor: '#722F37', borderRadius: '4px' }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top Traffic Acquisition Channels */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Globe size={17} color="#722F37" />
                    <span>Top Traffic Channels</span>
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {analytics.month.topSources.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                        No traffic channels recorded yet this month.
                      </div>
                    ) : (
                      analytics.month.topSources.map((s, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #F1F5F9',
                          }}
                        >
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>{s.source}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#722F37' }}>{s.count} visits</span>
                            <span style={{ fontSize: '11px', color: '#64748B', backgroundColor: '#F8F4EE', padding: '2px 6px', borderRadius: '4px' }}>
                              {s.percentage}%
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: OVER ALL VIEW                                     */}
          {/* ======================================================== */}
          {selectedTab === 'over all' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Overall Metric Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Lifetime Total Visits */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Lifetime Total Visits</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Globe size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.overall.totalVisits.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#722F37', fontWeight: 700, display: 'block', marginTop: '8px' }}>
                      All-time profile & service impressions
                    </span>
                  </div>
                </div>

                {/* Lifetime Unique Visitors */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Unique Visitors</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Users size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#0F172A', lineHeight: 1 }}>
                      {analytics.overall.uniqueVisitors.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#64748B', display: 'block', marginTop: '8px' }}>
                      Total unique prospective clients
                    </span>
                  </div>
                </div>

                {/* Direct Inquiries Generated */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Inquiries Generated</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#DCFCE7', color: '#15803D', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <MessageSquare size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#15803D', lineHeight: 1 }}>
                      {analytics.overall.totalInquiries.toLocaleString()}
                    </div>
                    <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Portal chat leads connected
                    </span>
                  </div>
                </div>

                {/* Overall Conversion Rate */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Conversion Funnel</span>
                    <div style={{ width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <TrendingUp size={18} />
                    </div>
                  </div>
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '32px', fontWeight: 600, color: '#722F37', lineHeight: 1 }}>
                      {analytics.overall.conversionRate}%
                    </div>
                    <span style={{ fontSize: '12px', color: '#5A232A', fontWeight: 600, display: 'block', marginTop: '8px' }}>
                      Visits-to-chat conversion
                    </span>
                  </div>
                </div>
              </div>

              {/* Geographic and Device Analytics Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
                {/* Device Breakdown */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Smartphone size={17} color="#722F37" />
                    <span>Customer Device Distribution</span>
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {analytics.overall.byDevice.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                        No device visits recorded yet.
                      </div>
                    ) : (
                      analytics.overall.byDevice.map((dev, idx) => (
                        <div key={idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                            <span style={{ color: '#252C35', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              {dev.device === 'Mobile' ? <Smartphone size={14} color="#722F37" /> : dev.device === 'Tablet' ? <Tablet size={14} color="#722F37" /> : <Monitor size={14} color="#722F37" />}
                              {dev.device}
                            </span>
                            <span style={{ color: '#722F37' }}>{dev.visits} ({dev.percentage}%)</span>
                          </div>
                          <div style={{ height: '7px', borderRadius: '4px', backgroundColor: '#F1F5F9', overflow: 'hidden' }}>
                            <div style={{ width: `${dev.percentage}%`, height: '100%', backgroundColor: '#722F37', borderRadius: '4px' }} />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Top Visitor Cities */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #F8F4EE',
                    boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  }}
                >
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={17} color="#722F37" />
                    <span>Top Customer Locations</span>
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {analytics.overall.byCity.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                        No customer location visits recorded yet.
                      </div>
                    ) : (
                      analytics.overall.byCity.map((c, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '10px 14px',
                            borderRadius: '10px',
                            backgroundColor: '#F8FAFC',
                            border: '1px solid #F1F5F9',
                          }}
                        >
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>{c.city}</span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#722F37' }}>{c.visits} visits</span>
                            <span style={{ fontSize: '11px', color: '#64748B', backgroundColor: '#F8F4EE', padding: '2px 6px', borderRadius: '4px' }}>
                              {c.percentage}%
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* All-Time Subservices Ranking */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid #F8F4EE',
                  boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                }}
              >
                <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Layers size={17} color="#722F37" />
                  <span>All-Time Subservice Discovery & Popularity</span>
                </h3>

                {analytics.overall.bySubservice.length === 0 ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#94A3B8', fontSize: '13px' }}>
                    No subservice views recorded yet.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                    {analytics.overall.bySubservice.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: '14px',
                          borderRadius: '12px',
                          backgroundColor: '#FAF5FF',
                          border: '1px solid #F8F4EE',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '50%',
                              backgroundColor: idx === 0 ? '#FEF08A' : idx === 1 ? '#E2E8F0' : '#FFEDD5',
                              color: '#713F12',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          >
                            {idx + 1}
                          </div>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#252C35' }}>{item.name}</span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: '#722F37' }}>{item.visits} visits</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* TAB 4: 'monthly lead' - CUSTOMER INQUIRIES & CONTACT LEADS   */}
          {/* ============================================================ */}
          {(selectedTab === 'monthly lead' || (selectedTab as string) === 'lead') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Header Info Banner */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px 24px',
                  border: '1.5px solid #E8E0D5',
                  boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '10px',
                        backgroundColor: '#FDF2F4',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Users size={18} />
                    </div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                      Monthly Leads &amp; Inquiries {analytics.leads?.monthLabel ? `(${analytics.leads.monthLabel})` : ''}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => loadAnalytics(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = '#722F37';
                    e.currentTarget.style.color = '#722F37';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = '#CBD5E1';
                    e.currentTarget.style.color = '#475569';
                  }}
                >
                  <Clock size={14} />
                  <span>Refresh Leads</span>
                </button>
              </div>

              {/* 4 Clickable Metric KPI Cards (open dedicated page for each channel) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px',
                }}
              >
                {[
                  {
                    type: 'all' as const,
                    label: 'Monthly Leads',
                    count: analytics.leads?.monthLeads ?? analytics.leads?.totalLeads ?? 0,
                    countColor: '#722F37',
                    iconBg: '#FDF2F4',
                    iconColor: '#722F37',
                    border: '1.5px solid #F1D4D8',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.05)',
                    hasAccentBar: true,
                    todayCount: analytics.leads?.todayLeads || 0,
                    subtext: 'Auto-resets each month',
                    Icon: Users,
                  },
                  {
                    type: 'chat' as const,
                    label: 'Monthly Portal Chat',
                    count: analytics.leads?.chatLeads || 0,
                    countColor: '#252C35',
                    iconBg: '#FAF6F0',
                    iconColor: '#722F37',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                    subtext: "This month's customer messages",
                    Icon: MessageSquare,
                  },
                  {
                    type: 'whatsapp' as const,
                    label: 'Monthly WhatsApp',
                    count: analytics.leads?.whatsappLeads || 0,
                    countColor: '#16A34A',
                    iconBg: '#F0FDF4',
                    iconColor: '#16A34A',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                    subtext: "This month's WhatsApp clicks",
                    Icon: Smartphone,
                  },
                  {
                    type: 'call' as const,
                    label: 'Monthly Direct Calls',
                    count: analytics.leads?.callLeads || 0,
                    countColor: '#2563EB',
                    iconBg: '#EFF6FF',
                    iconColor: '#2563EB',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                    subtext: "This month's phone call clicks",
                    Icon: PhoneCall,
                  },
                ].map((card) => {
                  const CardIcon = card.Icon;
                  return (
                    <div
                      key={card.type}
                      role="button"
                      tabIndex={0}
                      onClick={() => openMonthlyLeadsPage(card.type)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openMonthlyLeadsPage(card.type);
                        }
                      }}
                      title={`Open ${card.label} details page`}
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '16px',
                        padding: '20px',
                        border: card.border,
                        boxShadow: card.boxShadow,
                        position: 'relative',
                        overflow: 'hidden',
                        cursor: 'pointer',
                        transition: 'transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 10px 24px rgba(114, 47, 55, 0.12)';
                        e.currentTarget.style.borderColor = '#722F37';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = card.boxShadow;
                        e.currentTarget.style.borderColor = card.hasAccentBar ? '#F1D4D8' : '#E8E0D5';
                      }}
                    >
                      {card.hasAccentBar && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '4px',
                            height: '100%',
                            backgroundColor: '#722F37',
                          }}
                        />
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <span>{card.label}</span>
                          <ArrowUpRight size={14} color={card.iconColor} />
                        </span>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '10px',
                            backgroundColor: card.iconBg,
                            color: card.iconColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <CardIcon size={19} />
                        </div>
                      </div>
                      <div style={{ fontSize: '32px', fontWeight: 600, color: card.countColor, marginBottom: '8px' }}>
                        {card.count}
                      </div>
                      {card.hasAccentBar ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: 600,
                              backgroundColor: '#FDF2F4',
                              color: '#722F37',
                            }}
                          >
                            {card.todayCount} today
                          </span>
                          <span style={{ fontSize: '12px', color: '#64748B' }}>
                            {card.subtext}
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '12px', color: '#64748B' }}>
                          {card.subtext}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

