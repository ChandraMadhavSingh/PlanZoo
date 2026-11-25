'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Search,
  Filter,
  Mail,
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
  // Four sub-tabs: 'day', 'month', 'over all', 'monthly lead'
  const [selectedTab, setSelectedTab] = useState<'day' | 'month' | 'over all' | 'monthly lead' | 'lead'>('day');
  const [leadSearch, setLeadSearch] = useState<string>('');
  const [selectedVendorId, setSelectedVendorId] = useState<string>('all');
  const [analytics, setAnalytics] = useState<VendorVisitAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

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

  const filteredLeads = useMemo(() => {
    if (!analytics?.leads?.leads) return [];
    return analytics.leads.leads.filter((lead) => {
      if (leadSearch.trim()) {
        const q = leadSearch.toLowerCase().trim();
        const nameMatch = lead.customerName?.toLowerCase().includes(q);
        const phoneMatch = lead.customerPhone?.toLowerCase().includes(q);
        const emailMatch = lead.customerEmail?.toLowerCase().includes(q);
        const serviceMatch = lead.subserviceName?.toLowerCase().includes(q);
        const vendorMatch = lead.vendorName?.toLowerCase().includes(q);
        return Boolean(nameMatch || phoneMatch || emailMatch || serviceMatch || vendorMatch);
      }
      return true;
    });
  }, [analytics?.leads?.leads, leadSearch]);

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
              <h2 style={{ fontSize: '20px', fontWeight: 800, color: '#252C35', margin: 0 }}>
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
            fontWeight: 800,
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
            fontWeight: 800,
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
            fontWeight: 800,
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
            fontWeight: 800,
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
                fontWeight: 900,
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '20px', fontWeight: 800, color: '#722F37', lineHeight: 1.2 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#252C35', margin: 0 }}>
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
                          <span style={{ fontSize: '10px', fontWeight: 800, color: isPeak ? '#722F37' : '#64748B', marginBottom: '4px' }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                                fontWeight: 800,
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#16A34A', lineHeight: 1 }}>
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
                    <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#252C35', margin: 0 }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                            <span style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>{s.count} visits</span>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#0F172A', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#15803D', lineHeight: 1 }}>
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
                    <div style={{ fontSize: '32px', fontWeight: 900, color: '#722F37', lineHeight: 1 }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                  <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                            <span style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>{c.visits} visits</span>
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
                <h3 style={{ fontSize: '15px', fontWeight: 800, color: '#252C35', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                              fontWeight: 800,
                            }}
                          >
                            {idx + 1}
                          </div>
                          <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#252C35' }}>{item.name}</span>
                        </div>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>{item.visits} visits</span>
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
                    <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#252C35', margin: 0 }}>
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

              {/* 4 Metric KPI Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '16px',
                }}
              >
                {/* Monthly Leads */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1.5px solid #F1D4D8',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.05)',
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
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
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Monthly Leads</span>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#FDF2F4',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Users size={19} />
                    </div>
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 900, color: '#722F37', marginBottom: '8px' }}>
                    {analytics.leads?.monthLeads ?? analytics.leads?.totalLeads ?? 0}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: 800,
                        backgroundColor: '#FDF2F4',
                        color: '#722F37',
                      }}
                    >
                      {analytics.leads?.todayLeads || 0} today
                    </span>
                    <span style={{ fontSize: '12px', color: '#64748B' }}>
                      Auto-resets each month
                    </span>
                  </div>
                </div>

                {/* Monthly Portal Chat Leads */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Monthly Portal Chat</span>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#FAF6F0',
                        color: '#722F37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <MessageSquare size={19} />
                    </div>
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 900, color: '#252C35', marginBottom: '8px' }}>
                    {analytics.leads?.chatLeads || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
                    This month&apos;s customer messages
                  </span>
                </div>

                {/* Monthly WhatsApp Inquiries */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Monthly WhatsApp</span>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#F0FDF4',
                        color: '#16A34A',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Smartphone size={19} />
                    </div>
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 900, color: '#16A34A', marginBottom: '8px' }}>
                    {analytics.leads?.whatsappLeads || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
                    This month&apos;s WhatsApp clicks
                  </span>
                </div>

                {/* Monthly Direct Phone Calls */}
                <div
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    padding: '20px',
                    border: '1px solid #E8E0D5',
                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#64748B' }}>Monthly Direct Calls</span>
                    <div
                      style={{
                        width: '38px',
                        height: '38px',
                        borderRadius: '10px',
                        backgroundColor: '#EFF6FF',
                        color: '#2563EB',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <PhoneCall size={19} />
                    </div>
                  </div>
                  <div style={{ fontSize: '32px', fontWeight: 900, color: '#2563EB', marginBottom: '8px' }}>
                    {analytics.leads?.callLeads || 0}
                  </div>
                  <span style={{ fontSize: '12px', color: '#64748B' }}>
                    This month&apos;s phone call clicks
                  </span>
                </div>
              </div>

              {/* Detailed Customer Leads List */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1px solid #E8E0D5',
                  boxShadow: '0 2px 10px rgba(114, 47, 55, 0.04)',
                  overflow: 'hidden',
                }}
              >
                <div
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 800, color: '#252C35', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Users size={16} color="#722F37" />
                      <span>Monthly Inquiries Log</span>
                    </h4>
                    <span style={{ fontSize: '12.5px', color: '#64748B', fontWeight: 600 }}>
                      Showing {filteredLeads.length} of {analytics.leads?.monthLeads ?? analytics.leads?.totalLeads ?? 0} leads this month
                    </span>
                  </div>

                  {/* Search Input Box */}
                  <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
                    <Search
                      size={15}
                      color="#94A3B8"
                      style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
                    />
                    <input
                      type="text"
                      value={leadSearch}
                      onChange={(e) => setLeadSearch(e.target.value)}
                      placeholder="Search customer, phone, service..."
                      style={{
                        width: '100%',
                        padding: '7px 12px 7px 34px',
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
                        style={{
                          position: 'absolute',
                          right: '10px',
                          top: '50%',
                          transform: 'translateY(-50%)',
                          border: 'none',
                          background: 'none',
                          fontSize: '13px',
                          color: '#94A3B8',
                          cursor: 'pointer',
                          fontWeight: 800,
                        }}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                {filteredLeads.length === 0 ? (
                  <div style={{ padding: '60px 20px', textAlign: 'center' }}>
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
                      {leadSearch ? 'No matching leads found' : 'No customer leads recorded yet'}
                    </h4>
                    <p style={{ fontSize: '13px', color: '#64748B', maxWidth: '480px', margin: '0 auto 16px auto' }}>
                      {leadSearch
                        ? 'Try clearing your search query to see all customer leads.'
                        : 'When customers reach out to your registered services through PlanZoo Customer Chat, click WhatsApp enquiry, or click Call Vendor, they will appear right here with full contact details.'}
                    </p>
                    {leadSearch && (
                      <button
                        type="button"
                        onClick={() => setLeadSearch('')}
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
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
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
                          {/* Customer & Inquiry Details */}
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', minWidth: 0, flex: '1 1 220px' }}>
                            {/* Avatar Circle */}
                            <div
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

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>
                                  {lead.customerName || 'PlanZoo Customer'}
                                </span>

                                {/* Channel Badge */}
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

                              {/* Inquired Subservice or Service */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: '#475569' }}>
                                <Package size={13} color="#722F37" />
                                <span style={{ fontWeight: 600 }}>
                                  Inquiry:{' '}
                                  <strong style={{ color: '#252C35' }}>
                                    {lead.subserviceName || 'General Service Profile'}
                                  </strong>
                                </span>
                                {lead.vendorName && myVendors.length > 1 && (
                                  <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>
                                    • {lead.vendorName}
                                  </span>
                                )}
                              </div>

                              {/* Customer Contact Details */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', marginTop: '2px' }}>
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

                          {/* Timestamp & Direct Contact Actions */}
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ textAlign: 'right', marginRight: '6px' }}>
                              <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#252C35' }}>
                                {formatLeadDate(lead.createdAt)}
                              </div>
                              <div style={{ fontSize: '11px', color: '#94A3B8', marginTop: '2px' }}>
                                {formatTimeAgo(lead.createdAt)}
                              </div>
                            </div>

                            {/* Action Buttons */}
                            {/* 1. Open Portal Chat */}
                            {isChat && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (onNavigateToTab) {
                                    onNavigateToTab('chat');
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

                            {/* 2. WhatsApp Customer */}
                            {cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}?text=${encodeURIComponent(
                                  `Hi ${lead.customerName || 'there'}, thank you for contacting ${
                                    lead.vendorName || activeVendorName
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

                            {/* 3. Call Customer */}
                            {cleanPhone && (
                              <a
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
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

