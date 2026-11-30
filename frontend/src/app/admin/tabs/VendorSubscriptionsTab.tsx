'use client';

import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Search,
  RefreshCw,
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  Building2,
  User,
  ShieldCheck,
  Plus,
  Eye,
  Filter,
  Layers,
  Sparkles,
  Receipt,
  X,
  ChevronRight,
  TrendingUp,
  CalendarDays,
  Info,
} from 'lucide-react';
import { api } from '@/lib/api';
import ActivatePlanPanel from './ActivatePlanPanel';
import {
  AdminSubscribedVendor,
  AdminSubscriptionTransaction,
  AdminSubscriptionsData,
  SubscriptionPlan,
  Vendor,
} from '@/lib/types';

interface VendorSubscriptionsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  onSelectVendor?: (vendor: any) => void;
  onDataChange?: () => void;
}

export default function VendorSubscriptionsTab({
  onBack,
  showToast,
  onSelectVendor,
  onDataChange,
}: VendorSubscriptionsTabProps) {
  const [data, setData] = useState<AdminSubscriptionsData>({
    vendors: [],
    subscriptions: [],
    summary: {
      totalSubscribedVendors: 0,
      activeSubscriptions: 0,
      expiringSoon: 0,
      expiredSubscriptions: 0,
      totalRevenue: 0,
    },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [dbPlans, setDbPlans] = useState<SubscriptionPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expiring_soon' | 'expired'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [activeView, setActiveView] = useState<'vendors' | 'transactions'>('vendors');

  // Extend Plan Modal State
  const [selectedVendorForExtend, setSelectedVendorForExtend] = useState<AdminSubscribedVendor | null>(null);
  const [extendOption, setExtendOption] = useState<'30days' | '6months' | '1year' | 'custom'>('1year');
  const [customExpiryDate, setCustomExpiryDate] = useState('');
  const [selectedPlanTier, setSelectedPlanTier] = useState('Growth');
  const [extendNote, setExtendNote] = useState('');
  const [isSubmittingExtend, setIsSubmittingExtend] = useState(false);

  // Vendor Transactions Drawer State
  const [vendorHistoryModal, setVendorHistoryModal] = useState<{
    vendor: AdminSubscribedVendor;
    transactions: AdminSubscriptionTransaction[];
  } | null>(null);

  // Revenue Filter & Modal States
  const [revenueFilter, setRevenueFilter] = useState<'all' | 'daily' | 'monthly' | 'yearly'>('all');
  const [showRevenueModal, setShowRevenueModal] = useState(false);
  const [timeUntilReset, setTimeUntilReset] = useState('');

  // Live countdown to next 12:00:00 AM midnight
  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      const diffMs = nextMidnight.getTime() - now.getTime();
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
      setTimeUntilReset(`${hours}h ${mins}m ${secs}s`);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, []);

  // Automatic Refresh at 12:00 AM Midnight (Daily, Monthly, Yearly)
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const scheduleMidnightRefresh = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
      const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());

      timeoutId = setTimeout(() => {
        loadData();
        if (onDataChange) onDataChange();
        scheduleMidnightRefresh();
      }, msUntilMidnight);
    };

    scheduleMidnightRefresh();

    // Check every 10s as a fallback for backgrounding or sleep
    const fallbackInterval = setInterval(() => {
      const now = new Date();
      if (now.getHours() === 0 && now.getMinutes() === 0 && now.getSeconds() < 10) {
        loadData();
      }
    }, 10000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(fallbackInterval);
    };
  }, []);



  const loadData = async () => {
    setIsLoading(true);
    try {
      const [res, plansRes]: any[] = await Promise.all([
        api.getAdminSubscriptions(),
        api.getSubscriptionPlans().catch(() => []),
      ]);
      if (Array.isArray(plansRes) && plansRes.length > 0) {
        setDbPlans(plansRes);
      }
      const payload = res?.vendors ? res : (res?.data || res);
      setData({
        vendors: Array.isArray(payload?.vendors) ? payload.vendors : [],
        subscriptions: Array.isArray(payload?.subscriptions) ? payload.subscriptions : [],
        summary: payload?.summary || {
          totalSubscribedVendors: 0,
          activeSubscriptions: 0,
          expiringSoon: 0,
          expiredSubscriptions: 0,
          totalRevenue: 0,
        },
      });
    } catch (err: any) {
      console.error('Failed to load admin subscriptions:', err);
      showToast('Failed to load vendor subscription records', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filtered Vendors
  const categoriesList = Array.from(new Set(data.vendors.map((v) => v.category).filter(Boolean)));

  const filteredVendors = data.vendors.filter((v) => {
    const q = searchQuery.toLowerCase().trim();
    const matchQuery =
      !q ||
      (v.serviceName && v.serviceName.toLowerCase().includes(q)) ||
      (v.ownerName && v.ownerName.toLowerCase().includes(q)) ||
      (v.contactEmail && v.contactEmail.toLowerCase().includes(q)) ||
      (v.contactPhone && v.contactPhone.toLowerCase().includes(q)) ||
      (v.categoryWithSubcategory && v.categoryWithSubcategory.toLowerCase().includes(q)) ||
      (v.planLabel && v.planLabel.toLowerCase().includes(q)) ||
      (v.city && v.city.toLowerCase().includes(q));

    const matchStatus = statusFilter === 'all' || v.status === statusFilter;
    const matchCat = categoryFilter === 'all' || v.category === categoryFilter;

    return matchQuery && matchStatus && matchCat;
  });

  const now = new Date();
  const currentMonthName = now.toLocaleString('en-US', { month: 'long' });
  const currentYear = now.getFullYear();

  const revenueMetrics = React.useMemo(() => {
    const nowObj = new Date();
    const startOfToday = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate(), 0, 0, 0, 0).getTime();
    const startOfMonth = new Date(nowObj.getFullYear(), nowObj.getMonth(), 1, 0, 0, 0, 0).getTime();
    const startOfYear = new Date(nowObj.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();

    let dayRev = 0;
    let dayCount = 0;
    let monthRev = 0;
    let monthCount = 0;
    let yearRev = 0;
    let yearCount = 0;
    let allRev = 0;

    data.subscriptions.forEach((s) => {
      const amt = Number(s.amount) || 0;
      allRev += amt;

      const dateStr = s.createdAt || s.startDate;
      if (!dateStr) return;
      const t = new Date(dateStr).getTime();
      if (isNaN(t)) return;

      if (t >= startOfToday) {
        dayRev += amt;
        dayCount += 1;
      }
      if (t >= startOfMonth) {
        monthRev += amt;
        monthCount += 1;
      }
      if (t >= startOfYear) {
        yearRev += amt;
        yearCount += 1;
      }
    });

    return {
      dailyRevenue: data.summary.dailyRevenue !== undefined ? data.summary.dailyRevenue : dayRev,
      dailyCount: data.summary.dailyTransactionsCount !== undefined ? data.summary.dailyTransactionsCount : dayCount,
      monthlyRevenue: data.summary.monthlyRevenue !== undefined ? data.summary.monthlyRevenue : monthRev,
      monthlyCount: data.summary.monthlyTransactionsCount !== undefined ? data.summary.monthlyTransactionsCount : monthCount,
      yearlyRevenue: data.summary.yearlyRevenue !== undefined ? data.summary.yearlyRevenue : yearRev,
      yearlyCount: data.summary.yearlyTransactionsCount !== undefined ? data.summary.yearlyTransactionsCount : yearCount,
      totalRevenue: data.summary.totalRevenue || allRev,
      totalCount: data.subscriptions.length,
    };
  }, [data.subscriptions, data.summary]);

  // Filtered Transactions
  const filteredTransactions = data.subscriptions.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    const matchQuery =
      !q ||
      (s.serviceName && s.serviceName.toLowerCase().includes(q)) ||
      (s.ownerName && s.ownerName.toLowerCase().includes(q)) ||
      (s.contactEmail && s.contactEmail.toLowerCase().includes(q)) ||
      (s.contactPhone && s.contactPhone.toLowerCase().includes(q)) ||
      (s.transactionId && s.transactionId.toLowerCase().includes(q)) ||
      (s.paymentMethod && s.paymentMethod.toLowerCase().includes(q)) ||
      (s.planLabel && s.planLabel.toLowerCase().includes(q));

    const matchStatus = statusFilter === 'all' || s.status === statusFilter;
    const matchCat = categoryFilter === 'all' || s.category === categoryFilter;

    let matchPeriod = true;
    if (revenueFilter !== 'all') {
      const dateStr = s.createdAt || s.startDate;
      if (!dateStr) {
        matchPeriod = false;
      } else {
        const t = new Date(dateStr).getTime();
        if (isNaN(t)) {
          matchPeriod = false;
        } else {
          const nowObj = new Date();
          if (revenueFilter === 'daily') {
            const startOfToday = new Date(nowObj.getFullYear(), nowObj.getMonth(), nowObj.getDate(), 0, 0, 0, 0).getTime();
            matchPeriod = t >= startOfToday;
          } else if (revenueFilter === 'monthly') {
            const startOfMonth = new Date(nowObj.getFullYear(), nowObj.getMonth(), 1, 0, 0, 0, 0).getTime();
            matchPeriod = t >= startOfMonth;
          } else if (revenueFilter === 'yearly') {
            const startOfYear = new Date(nowObj.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();
            matchPeriod = t >= startOfYear;
          }
        }
      }
    }

    return matchQuery && matchStatus && matchCat && matchPeriod;
  });

  // Open Extend Modal
  const openExtendModal = (vendor: AdminSubscribedVendor) => {
    setSelectedVendorForExtend(vendor);
    setSelectedPlanTier(vendor.planTier || 'Growth');
    setExtendOption('1year');
    setExtendNote('');
    // default custom date to 1 year ahead
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    setCustomExpiryDate(d.toISOString().slice(0, 10));
  };

  // Submit Extend
  const handleExtendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendorForExtend) return;

    setIsSubmittingExtend(true);
    try {
      const payload: any = {
        planTier: selectedPlanTier,
        note: extendNote.trim() || undefined,
      };

      if (extendOption === '30days') payload.days = 30;
      else if (extendOption === '6months') payload.months = 6;
      else if (extendOption === '1year') payload.years = 1;
      else if (extendOption === 'custom' && customExpiryDate) {
        payload.newExpiresAt = new Date(customExpiryDate + 'T23:59:59').toISOString();
      }

      const res = await api.extendVendorSubscription(selectedVendorForExtend.vendorId, payload);
      showToast(res.message || 'Subscription validity extended successfully!', 'success');
      setSelectedVendorForExtend(null);
      await loadData();
      if (onDataChange) onDataChange();
    } catch (err: any) {
      console.error('Failed to extend subscription:', err);
      showToast(err.message || 'Failed to extend subscription validity', 'error');
    } finally {
      setIsSubmittingExtend(false);
    }
  };

  // Open Transaction History for a Vendor
  const openVendorHistory = (vendor: AdminSubscribedVendor) => {
    const vendorTxns = data.subscriptions.filter((s) => s.vendorId === vendor.vendorId);
    setVendorHistoryModal({
      vendor,
      transactions: vendorTxns,
    });
  };

  return (
    <div style={{ padding: '0 0 50px' }}>
      {/* Top Header / Breadcrumb */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#FAF6F0',
              border: '1.5px solid #E8E0D5',
              borderRadius: '10px',
              padding: '8px 14px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#722F37',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </button>

          <div>
            <h2
              style={{
                fontSize: 'clamp(19px, 4.5vw, 24px)',
                fontWeight: 900,
                color: '#252C35',
                margin: 0,
                letterSpacing: '-0.5px',
              }}
            >
              Vendor Subscriptions & Plan Validity
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={loadData}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#FAF6F0',
              border: '1.5px solid #E8E0D5',
              borderRadius: '10px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: 700,
              color: '#722F37',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <ActivatePlanPanel
        plans={dbPlans}
        showToast={showToast}
        onActivated={() => {
          loadData();
          if (onDataChange) onDataChange();
        }}
      />

      {/* TOP REVENUE BUTTONS: DAY, MONTHLY, YEARLY, ALL-TIME REVENUE */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        {/* BUTTON 1: DAY / TODAY REVENUE */}
        <button
          type="button"
          onClick={() => {
            setRevenueFilter((prev) => (prev === 'daily' ? 'all' : 'daily'));
            if (activeView !== 'transactions') setActiveView('transactions');
          }}
          style={{
            backgroundColor: revenueFilter === 'daily' ? '#FAF6F0' : '#FFFFFF',
            borderRadius: '16px',
            padding: '18px 20px',
            border: revenueFilter === 'daily' ? '2.5px solid #722F37' : '1.5px solid #E8E0D5',
            boxShadow: revenueFilter === 'daily' ? '0 6px 20px rgba(114, 47, 55, 0.12)' : '0 2px 8px rgba(0,0,0,0.03)',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Daily Revenue (Today)
            </span>
          </div>

          <div style={{ fontSize: '26px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
            ₹{revenueMetrics.dailyRevenue.toLocaleString('en-IN')}
          </div>

          <div style={{ marginTop: '6px' }}>
            <span style={{ fontSize: '11.5px', color: '#5A6573' }}>
              {revenueMetrics.dailyCount} transaction{revenueMetrics.dailyCount !== 1 ? 's' : ''} today
            </span>
          </div>
        </button>

        {/* BUTTON 2: MONTHLY REVENUE */}
        <button
          type="button"
          onClick={() => {
            setRevenueFilter((prev) => (prev === 'monthly' ? 'all' : 'monthly'));
            if (activeView !== 'transactions') setActiveView('transactions');
          }}
          style={{
            backgroundColor: revenueFilter === 'monthly' ? '#FAF6F0' : '#FFFFFF',
            borderRadius: '16px',
            padding: '18px 20px',
            border: revenueFilter === 'monthly' ? '2.5px solid #722F37' : '1.5px solid #E8E0D5',
            boxShadow: revenueFilter === 'monthly' ? '0 6px 20px rgba(114, 47, 55, 0.12)' : '0 2px 8px rgba(0,0,0,0.03)',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Monthly Revenue ({currentMonthName})
            </span>
          </div>

          <div style={{ fontSize: '26px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
            ₹{revenueMetrics.monthlyRevenue.toLocaleString('en-IN')}
          </div>

          <div style={{ marginTop: '6px' }}>
            <span style={{ fontSize: '11.5px', color: '#5A6573' }}>
              {revenueMetrics.monthlyCount} transaction{revenueMetrics.monthlyCount !== 1 ? 's' : ''} in {currentMonthName}
            </span>
          </div>
        </button>

        {/* BUTTON 3: YEARLY REVENUE */}
        <button
          type="button"
          onClick={() => {
            setRevenueFilter((prev) => (prev === 'yearly' ? 'all' : 'yearly'));
            if (activeView !== 'transactions') setActiveView('transactions');
          }}
          style={{
            backgroundColor: revenueFilter === 'yearly' ? '#FAF6F0' : '#FFFFFF',
            borderRadius: '16px',
            padding: '18px 20px',
            border: revenueFilter === 'yearly' ? '2.5px solid #722F37' : '1.5px solid #E8E0D5',
            boxShadow: revenueFilter === 'yearly' ? '0 6px 20px rgba(114, 47, 55, 0.12)' : '0 2px 8px rgba(0,0,0,0.03)',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              Yearly Revenue ({currentYear})
            </span>
          </div>

          <div style={{ fontSize: '26px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
            ₹{revenueMetrics.yearlyRevenue.toLocaleString('en-IN')}
          </div>

          <div style={{ marginTop: '6px' }}>
            <span style={{ fontSize: '11.5px', color: '#5A6573' }}>
              {revenueMetrics.yearlyCount} transaction{revenueMetrics.yearlyCount !== 1 ? 's' : ''} in {currentYear}
            </span>
          </div>
        </button>

        {/* BUTTON 4: TOTAL REVENUE & INFLOW BREAKDOWN */}
        <button
          type="button"
          onClick={() => setShowRevenueModal(true)}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            padding: '18px 20px',
            border: '1.5px solid #E8E0D5',
            boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#722F37')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#E8E0D5')}
        >
          <div style={{ marginBottom: '8px' }}>
            <span style={{ fontSize: '11px', fontWeight: 900, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
              All-Time Revenue
            </span>
          </div>

          <div style={{ fontSize: '26px', fontWeight: 900, color: '#722F37', margin: '4px 0' }}>
            ₹{revenueMetrics.totalRevenue.toLocaleString('en-IN')}
          </div>

          <div style={{ marginTop: '6px' }}>
            <span style={{ fontSize: '11.5px', color: '#5A6573' }}>
              {revenueMetrics.totalCount} total transaction{revenueMetrics.totalCount !== 1 ? 's' : ''}
            </span>
          </div>
        </button>
      </div>

      {/* Main Container Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          border: '1.5px solid #E8E0D5',
          boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
          overflow: 'hidden',
        }}
      >
        {/* Navigation / Filter Toolbar */}
        <div
          className="vendor-subs-toolbar"
          style={{
            padding: '20px 24px',
            borderBottom: '1.5px solid #E8E0D5',
            backgroundColor: '#FCFAF7',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Top row: View Switch Tabs + Search */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            {/* View Switch Pills */}
            <div
              className="vendor-subs-view-tabs"
              style={{
                display: 'inline-flex',
                flexWrap: 'wrap',
                backgroundColor: '#EDE8E0',
                borderRadius: '12px',
                padding: '4px',
                gap: '4px',
                maxWidth: '100%',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveView('vendors')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 800,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeView === 'vendors' ? '#FFFFFF' : 'transparent',
                  color: activeView === 'vendors' ? '#722F37' : '#5A6573',
                  boxShadow: activeView === 'vendors' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Building2 size={16} />
                <span>Subscribed Vendors ({data.vendors.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('transactions')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '8px 14px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 800,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeView === 'transactions' ? '#FFFFFF' : 'transparent',
                  color: activeView === 'transactions' ? '#722F37' : '#5A6573',
                  boxShadow: activeView === 'transactions' ? '0 2px 6px rgba(0,0,0,0.06)' : 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Receipt size={16} />
                <span>Payment & Renewal History ({data.subscriptions.length})</span>
              </button>
            </div>

            {/* Search Input */}
            <div
              style={{
                position: 'relative',
                minWidth: 'min(100%, 240px)',
                flex: '1 1 240px',
                maxWidth: '420px',
              }}
            >
              <Search
                size={16}
                color="#8C95A3"
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search service, owner, contact, phone..."
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  borderRadius: '10px',
                  border: '1.5px solid #E8E0D5',
                  backgroundColor: '#FFFFFF',
                  fontSize: '13px',
                  color: '#252C35',
                  outline: 'none',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#8C95A3',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Bottom row: Category & Status Filters */}
          <div
            className="vendor-subs-filters-row"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            {/* Status Pills */}
            <div
              className="vendor-subs-status-group"
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                flex: '1 1 320px',
                minWidth: 0,
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 800, color: '#6E7B8D', whiteSpace: 'nowrap' }}>
                Status:
              </span>
              {(['all', 'active', 'expiring_soon', 'expired'] as const).map((st) => {
                const isSelected = statusFilter === st;
                const count =
                  activeView === 'vendors'
                    ? st === 'all'
                      ? data.vendors.length
                      : data.vendors.filter((v) => v.status === st).length
                    : st === 'all'
                    ? data.subscriptions.length
                    : data.subscriptions.filter((s) => s.status === st).length;
                const labels: Record<string, string> = {
                  all: 'All Statuses',
                  active: 'Active',
                  expiring_soon: 'Expiring Soon (≤5 days)',
                  expired: 'Expired',
                };
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 800,
                      border: isSelected ? '1.5px solid #722F37' : '1px solid #E8E0D5',
                      backgroundColor: isSelected ? '#FAF6F0' : '#FFFFFF',
                      color: isSelected ? '#722F37' : '#5A6573',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                    }}
                  >
                    <span>{labels[st]}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? '#722F37' : '#F3F4F6',
                        color: isSelected ? '#FFFFFF' : '#6B7280',
                        fontWeight: 800,
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Category Dropdown */}
            {categoriesList.length > 0 && (
              <div
                className="vendor-subs-category-group"
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', flexShrink: 0 }}
              >
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#6E7B8D', whiteSpace: 'nowrap' }}>
                  Category:
                </span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '8px',
                    border: '1.5px solid #E8E0D5',
                    backgroundColor: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    color: '#252C35',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <option value="all">All Categories</option>
                  {categoriesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Active Revenue Period Filter Pill */}
            {revenueFilter !== 'all' && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#FAF6F0',
                  border: '1.5px solid #722F37',
                  padding: '5px 12px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: 800,
                  color: '#722F37',
                }}
              >
                <span>
                  Showing:{' '}
                  {revenueFilter === 'daily'
                    ? "Today's Transactions"
                    : revenueFilter === 'monthly'
                    ? `Transactions in ${currentMonthName}`
                    : `Transactions in ${currentYear}`}
                </span>
                <button
                  type="button"
                  onClick={() => setRevenueFilter('all')}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#722F37',
                    padding: 0,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  title="Show all periods"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* View 1: Subscribed Vendors Overview Table */}
        {activeView === 'vendors' && (
          <div>
            {isLoading ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', color: '#722F37' }}>
                <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                <div style={{ fontWeight: 800 }}>Loading subscribed vendor records from database...</div>
              </div>
            ) : filteredVendors.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                <Building2 size={36} color="#8C95A3" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#252C35', margin: 0 }}>
                  No subscribed vendors found
                </h4>
                <p style={{ fontSize: '13px', color: '#5A6573', margin: '4px 0 0' }}>
                  {searchQuery || statusFilter !== 'all' || categoryFilter !== 'all'
                    ? 'Try adjusting your search query or filter options.'
                    : 'When a vendor subscribes to any plan at the vendor portal, their details and validity will appear here automatically.'}
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table
                  style={{
                    width: '100%',
                    minWidth: '920px',
                    borderCollapse: 'collapse',
                    textAlign: 'left',
                    fontSize: '13px',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#FAF6F0',
                        borderBottom: '1.5px solid #E8E0D5',
                        color: '#6E7B8D',
                        fontSize: '11px',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      <th style={{ padding: '14px 20px' }}>Service Name</th>
                      <th style={{ padding: '14px 16px' }}>Category & Subcategory</th>
                      <th style={{ padding: '14px 16px' }}>Owner Name</th>
                      <th style={{ padding: '14px 16px' }}>Contact Details</th>
                      <th style={{ padding: '14px 16px' }}>Plan Taken</th>
                      <th style={{ padding: '14px 16px' }}>Plan Valid Till</th>
                      <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVendors.map((vendor, idx) => {
                      const isEven = idx % 2 === 0;
                      return (
                        <tr
                          key={vendor.id}
                          style={{
                            backgroundColor: isEven ? '#FFFFFF' : '#FCFAF7',
                            borderBottom: '1px solid #F0EAE1',
                            transition: 'background-color 0.15s ease',
                          }}
                        >
                          {/* 1. Service Name */}
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              {vendor.logo ? (
                                <img
                                  src={vendor.logo}
                                  alt={vendor.serviceName}
                                  style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '10px',
                                    objectFit: 'cover',
                                    border: '1px solid #E8E0D5',
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '10px',
                                    backgroundColor: '#FAF6F0',
                                    border: '1px solid #E8E0D5',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#722F37',
                                    fontWeight: 900,
                                    fontSize: '16px',
                                  }}
                                >
                                  {vendor.serviceName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#252C35' }}>
                                    {vendor.serviceName}
                                  </span>
                                  {vendor.verified && (
                                    <ShieldCheck size={14} color="#059669" />
                                  )}
                                </div>
                                <div style={{ fontSize: '11px', color: '#8C95A3', marginTop: '2px' }}>
                                  ID: {vendor.vendorId}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. Category with Subcategory */}
                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  backgroundColor: '#FAF6F0',
                                  border: '1px solid #E8E0D5',
                                  borderRadius: '6px',
                                  padding: '3px 8px',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  color: '#722F37',
                                  width: 'fit-content',
                                }}
                              >
                                {vendor.category}
                              </span>
                              {vendor.subcategory ? (
                                <span style={{ fontSize: '12px', fontWeight: 700, color: '#5A6573' }}>
                                  • {vendor.subcategory}
                                </span>
                              ) : (
                                <span style={{ fontSize: '11px', color: '#8C95A3' }}>
                                  All Subcategories
                                </span>
                              )}
                            </div>
                          </td>

                          {/* 3. Owner Name */}
                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div
                                style={{
                                  width: '30px',
                                  height: '30px',
                                  borderRadius: '50%',
                                  backgroundColor: '#EDE8E0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#722F37',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                }}
                              >
                                <User size={14} />
                              </div>
                              <span style={{ fontSize: '13px', fontWeight: 800, color: '#252C35' }}>
                                {vendor.ownerName}
                              </span>
                            </div>
                          </td>

                          {/* 4. Contact Details */}
                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {vendor.contactPhone && vendor.contactPhone !== 'N/A' && (
                                <a
                                  href={`tel:${vendor.contactPhone}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#252C35',
                                    textDecoration: 'none',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                  }}
                                >
                                  <Phone size={13} color="#059669" />
                                  <span>{vendor.contactPhone}</span>
                                </a>
                              )}
                              {vendor.contactEmail && vendor.contactEmail !== 'N/A' && (
                                <a
                                  href={`mailto:${vendor.contactEmail}`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#5A6573',
                                    textDecoration: 'none',
                                    fontSize: '12px',
                                  }}
                                >
                                  <Mail size={13} color="#722F37" />
                                  <span style={{ maxWidth: '170px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {vendor.contactEmail}
                                  </span>
                                </a>
                              )}
                              {vendor.city && (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#8C95A3' }}>
                                  <MapPin size={12} />
                                  <span>{vendor.city}{vendor.area ? `, ${vendor.area}` : ''}</span>
                                </div>
                              )}
                            </div>
                          </td>

                          {/* 5. Plan Taken */}
                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              <span style={{ fontSize: '13px', fontWeight: 900, color: '#722F37' }}>
                                {vendor.planLabel}
                              </span>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span style={{ fontSize: '12px', fontWeight: 800, color: '#059669' }}>
                                  ₹{vendor.amount.toLocaleString('en-IN')}
                                </span>
                                <span style={{ fontSize: '10px', color: '#8C95A3', backgroundColor: '#F0EAE1', padding: '1px 5px', borderRadius: '4px' }}>
                                  {vendor.lastPaymentMethod}
                                </span>
                              </div>
                              <span style={{ fontSize: '11px', color: '#8C95A3' }}>
                                Subscribed: {vendor.startDateFormatted || 'N/A'}
                              </span>
                            </div>
                          </td>

                          {/* 6. Plan Valid Till */}
                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <Calendar size={14} color="#722F37" />
                                <span style={{ fontSize: '13px', fontWeight: 900, color: '#252C35' }}>
                                  {vendor.planValidTillFormatted}
                                </span>
                              </div>
                              <div style={{ fontSize: '11px', color: '#5A6573' }}>
                                {vendor.daysRemaining > 0
                                  ? `${vendor.daysRemaining.toLocaleString('en-IN')} days remaining`
                                  : 'Validity has expired'}
                              </div>
                            </div>
                          </td>

                          {/* 7. Actions */}
                          <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              {/* View Payment History */}
                              <button
                                type="button"
                                onClick={() => openVendorHistory(vendor)}
                                title="View Payment Receipts"
                                style={{
                                  backgroundColor: '#FFFFFF',
                                  border: '1.5px solid #E8E0D5',
                                  borderRadius: '8px',
                                  padding: '6px 8px',
                                  color: '#5A6573',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                <Receipt size={14} />
                              </button>

                              {/* View Full Vendor Profile */}
                              {onSelectVendor && (
                                <button
                                  type="button"
                                  onClick={() => onSelectVendor(vendor)}
                                  title="View Vendor Details"
                                  style={{
                                    backgroundColor: '#FFFFFF',
                                    border: '1.5px solid #E8E0D5',
                                    borderRadius: '8px',
                                    padding: '6px 8px',
                                    color: '#5A6573',
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  <Eye size={14} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* View 2: Payment & Renewal History Table */}
        {activeView === 'transactions' && (
          <div>
            {isLoading ? (
              <div style={{ padding: '60px 20px', textAlign: 'center', color: '#722F37' }}>
                <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                <div style={{ fontWeight: 800 }}>Loading subscription payment history...</div>
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                <Receipt size={36} color="#8C95A3" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#252C35', margin: 0 }}>
                  No transaction records found
                </h4>
                <p style={{ fontSize: '13px', color: '#5A6573', margin: '4px 0 0' }}>
                  No payment receipts match your current filters.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
                <table
                  style={{
                    width: '100%',
                    minWidth: '920px',
                    borderCollapse: 'collapse',
                    textAlign: 'left',
                    fontSize: '13px',
                  }}
                >
                  <thead>
                    <tr
                      style={{
                        backgroundColor: '#FAF6F0',
                        borderBottom: '1.5px solid #E8E0D5',
                        color: '#6E7B8D',
                        fontSize: '11px',
                        fontWeight: 900,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      <th style={{ padding: '14px 20px' }}>Transaction ID</th>
                      <th style={{ padding: '14px 16px' }}>Service & Owner</th>
                      <th style={{ padding: '14px 16px' }}>Category</th>
                      <th style={{ padding: '14px 16px' }}>Plan Duration</th>
                      <th style={{ padding: '14px 16px' }}>Amount Paid</th>
                      <th style={{ padding: '14px 16px' }}>Payment Method</th>
                      <th style={{ padding: '14px 16px' }}>Valid From - Till</th>
                      <th style={{ padding: '14px 20px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((sub, idx) => {
                      const isEven = idx % 2 === 0;
                      return (
                        <tr
                          key={sub.id}
                          style={{
                            backgroundColor: isEven ? '#FFFFFF' : '#FCFAF7',
                            borderBottom: '1px solid #F0EAE1',
                          }}
                        >
                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#722F37' }}>
                              {sub.transactionId}
                            </div>
                            <div style={{ fontSize: '11px', color: '#8C95A3', marginTop: '2px' }}>
                              Sub ID: {sub.subscriptionId}
                            </div>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ fontSize: '14px', fontWeight: 800, color: '#252C35' }}>
                              {sub.serviceName}
                            </div>
                            <div style={{ fontSize: '12px', color: '#5A6573' }}>
                              Owner: {sub.ownerName}
                            </div>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                backgroundColor: '#FAF6F0',
                                border: '1px solid #E8E0D5',
                                borderRadius: '6px',
                                padding: '2px 8px',
                                fontSize: '11px',
                                fontWeight: 800,
                                color: '#722F37',
                              }}
                            >
                              {sub.categoryWithSubcategory}
                            </span>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ fontSize: '13px', fontWeight: 800, color: '#252C35' }}>
                              {sub.planLabel}
                            </div>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <span style={{ fontSize: '14px', fontWeight: 900, color: '#059669' }}>
                              ₹{sub.amount.toLocaleString('en-IN')}
                            </span>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <span
                              style={{
                                fontSize: '11px',
                                fontWeight: 800,
                                padding: '3px 8px',
                                borderRadius: '6px',
                                backgroundColor: '#ECFDF5',
                                color: '#059669',
                                border: '1px solid #A7F3D0',
                              }}
                            >
                              {sub.paymentMethod}
                            </span>
                          </td>

                          <td style={{ padding: '16px 16px' }}>
                            <div style={{ fontSize: '12px', color: '#252C35', fontWeight: 700 }}>
                              {sub.startDateFormatted} → {sub.planValidTillFormatted}
                            </div>
                            <div style={{ fontSize: '11px', color: '#8C95A3' }}>
                              {sub.daysRemaining > 0 ? `${sub.daysRemaining} days left` : 'Expired'}
                            </div>
                          </td>

                          <td style={{ padding: '16px 20px' }}>
                            <div style={{ fontSize: '12px', color: '#5A6573', fontWeight: 600 }}>
                              {sub.createdAtFormatted}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* EXTEND / RENEW SUBSCRIPTION MODAL */}
      {selectedVendorForExtend && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.65)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setSelectedVendorForExtend(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              maxWidth: '560px',
              width: '100%',
              boxShadow: '0 25px 60px rgba(0,0,0,0.2)',
              border: '2px solid #E8E0D5',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '22px 28px',
                borderBottom: '1.5px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '12px',
                    backgroundColor: '#ECFDF5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#059669',
                  }}
                >
                  <CalendarCheck size={22} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#252C35', margin: 0 }}>
                    Extend Plan Validity
                  </h3>
                  <p style={{ fontSize: '13px', color: '#5A6573', margin: '2px 0 0' }}>
                    {selectedVendorForExtend.serviceName} ({selectedVendorForExtend.ownerName})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVendorForExtend(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#8C95A3',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleExtendSubmit} style={{ padding: '24px 28px' }}>
              {/* Current Validity Summary Box */}
              <div
                style={{
                  backgroundColor: '#FAF6F0',
                  border: '1.5px solid #E8E0D5',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#6E7B8D', textTransform: 'uppercase' }}>
                    Current Valid Till
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#722F37', marginTop: '2px' }}>
                    {selectedVendorForExtend.planValidTillFormatted}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#6E7B8D', textTransform: 'uppercase' }}>
                    Category & Subcategory
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: '#252C35', marginTop: '2px' }}>
                    {selectedVendorForExtend.categoryWithSubcategory}
                  </div>
                </div>
              </div>

              {/* Choose Extension Period */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '8px' }}>
                  Select Validity Extension Duration
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                  {[
                    { id: '30days', label: '+30 Days' },
                    { id: '6months', label: '+6 Months' },
                    { id: '1year', label: '+1 Year' },
                    { id: 'custom', label: 'Custom' },
                  ].map((opt) => {
                    const isSelected = extendOption === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExtendOption(opt.id as any)}
                        style={{
                          padding: '10px 8px',
                          borderRadius: '10px',
                          border: isSelected ? '2px solid #722F37' : '1.5px solid #E8E0D5',
                          backgroundColor: isSelected ? '#FAF6F0' : '#FFFFFF',
                          color: isSelected ? '#722F37' : '#252C35',
                          fontWeight: 800,
                          fontSize: '13px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Date Input if selected */}
              {extendOption === 'custom' && (
                <div style={{ marginBottom: '18px' }}>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                    New Expiration Date
                  </label>
                  <input
                    type="date"
                    required
                    value={customExpiryDate}
                    onChange={(e) => setCustomExpiryDate(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #E8E0D5',
                      fontSize: '14px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* Plan Tier Selection */}
              <div style={{ marginBottom: '18px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                  Subscription Tier Level
                </label>
                <select
                  value={selectedPlanTier}
                  onChange={(e) => setSelectedPlanTier(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #E8E0D5',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#252C35',
                    backgroundColor: '#FFFFFF',
                    outline: 'none',
                    cursor: 'pointer',
                  }}
                >
                  {(dbPlans.length > 0
                    ? dbPlans
                    : [
                        { id: 'starter', name: 'Starter', isPopular: false },
                        { id: 'growth', name: 'Growth', isPopular: true },
                        { id: 'premium', name: 'Premium', isPopular: false },
                      ]
                  ).map((plan) => (
                    <option key={plan.id} value={plan.name}>
                      {plan.name} Tier{plan.isPopular ? ' (Recommended)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Admin Note */}
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                  Reason / Note (Optional)
                </label>
                <input
                  type="text"
                  value={extendNote}
                  onChange={(e) => setExtendNote(e.target.value)}
                  placeholder="e.g. Offline cash payment received / Promotional extension"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #E8E0D5',
                    fontSize: '13px',
                    color: '#252C35',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Modal Actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setSelectedVendorForExtend(null)}
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: '1.5px solid #E8E0D5',
                    backgroundColor: '#FAF6F0',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#5A6573',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmittingExtend}
                  style={{
                    padding: '10px 24px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#722F37',
                    fontSize: '13px',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    cursor: isSubmittingExtend ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                  }}
                >
                  {isSubmittingExtend ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" />
                      <span>Saving Extension...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Confirm & Update Validity</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VENDOR TRANSACTION HISTORY DRAWER / MODAL */}
      {vendorHistoryModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.65)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setVendorHistoryModal(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 60px rgba(0,0,0,0.2)',
              border: '2px solid #E8E0D5',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1.5px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#252C35', margin: 0 }}>
                  Subscription History: {vendorHistoryModal.vendor.serviceName}
                </h3>
                <p style={{ fontSize: '12px', color: '#5A6573', margin: '2px 0 0' }}>
                  Owner: {vendorHistoryModal.vendor.ownerName} • Category: {vendorHistoryModal.vendor.categoryWithSubcategory}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVendorHistoryModal(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#8C95A3',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* List */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>
              {vendorHistoryModal.transactions.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px 0', color: '#5A6573' }}>
                  No payment records found for this vendor.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {vendorHistoryModal.transactions.map((txn) => (
                    <div
                      key={txn.id}
                      style={{
                        backgroundColor: '#FCFAF7',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '14px',
                        padding: '16px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '14px', fontWeight: 900, color: '#722F37' }}>
                            {txn.planLabel}
                          </span>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 800,
                              padding: '2px 6px',
                              borderRadius: '4px',
                              backgroundColor: '#ECFDF5',
                              color: '#059669',
                            }}
                          >
                            {txn.paymentMethod}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', fontFamily: 'monospace', color: '#8C95A3', marginTop: '3px' }}>
                          Txn: {txn.transactionId}
                        </div>
                        <div style={{ fontSize: '12px', color: '#5A6573', marginTop: '4px' }}>
                          Period: {txn.startDateFormatted} → {txn.planValidTillFormatted}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#059669' }}>
                          ₹{txn.amount.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8C95A3', marginTop: '2px' }}>
                          {txn.createdAtFormatted}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '14px 24px',
                borderTop: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button
                type="button"
                onClick={() => setVendorHistoryModal(null)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '8px',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REVENUE INFLOW & CALENDAR REFRESH AUDIT MODAL */}
      {showRevenueModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            backgroundColor: 'rgba(37, 44, 53, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setShowRevenueModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(37, 44, 53, 0.3)',
              border: '1.5px solid #E8E0D5',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1.5px solid #E8E0D5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FAF6F0',
              }}
            >
              <div>
                <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#252C35', margin: 0 }}>
                  Subscription Revenue &amp; Reset Schedule
                </h3>
                <p style={{ fontSize: '12px', color: '#5A6573', margin: '2px 0 0' }}>
                  Live tracking of daily, monthly, and yearly revenue with automated calendar resets
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRevenueModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#8C95A3',
                  padding: '4px',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Top 3 Summary Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
                <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: '#FAF6F0', border: '1px solid #E8E0D5', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#722F37', textTransform: 'uppercase' }}>Daily Revenue</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
                    ₹{revenueMetrics.dailyRevenue.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#059669', fontWeight: 700 }}>Resets 12:00 AM tonight</div>
                </div>

                <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: '#FAF6F0', border: '1px solid #E8E0D5', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#722F37', textTransform: 'uppercase' }}>Monthly Revenue</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
                    ₹{revenueMetrics.monthlyRevenue.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#2563EB', fontWeight: 700 }}>Resets 1st of next month</div>
                </div>

                <div style={{ padding: '14px', borderRadius: '12px', backgroundColor: '#FAF6F0', border: '1px solid #E8E0D5', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#722F37', textTransform: 'uppercase' }}>Yearly Revenue</div>
                  <div style={{ fontSize: '20px', fontWeight: 900, color: '#252C35', margin: '4px 0' }}>
                    ₹{revenueMetrics.yearlyRevenue.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '10.5px', color: '#7C3AED', fontWeight: 700 }}>Resets Jan 1st 12:00 AM</div>
                </div>
              </div>

              {/* Automatic Refresh Rules Box */}
              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: '12px',
                  backgroundColor: '#F0FDF4',
                  border: '1.5px solid #BBF7D0',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#166534', fontWeight: 800, fontSize: '13.5px' }}>
                  <Clock size={16} />
                  <span>Automated Calendar Reset Rules</span>
                </div>
                <div style={{ fontSize: '12.5px', color: '#166534', lineHeight: '1.6' }}>
                  <div>• <strong>Daily Revenue:</strong> Automatically resets every day at <strong>12:00 AM midnight</strong> (Time remaining until next reset: <strong>{timeUntilReset}</strong>).</div>
                  <div>• <strong>Monthly Revenue:</strong> Automatically resets at <strong>12:00 AM on the 1st day of next month</strong>.</div>
                  <div>• <strong>Yearly Revenue:</strong> Automatically resets at <strong>12:00 AM on the 1st day of next year (January 1st)</strong>.</div>
                </div>
              </div>

              {/* Revenue Inflow Breakdown by Tier */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Inflow by Subscription Tier
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {(dbPlans.length > 0 ? dbPlans.map((p) => p.name) : ['Starter', 'Growth', 'Premium']).map((tier) => {
                    const tData = data.summary.revenueByTier?.[tier] || { revenue: 0, count: 0 };
                    return (
                      <div key={tier} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #E8E0D5', backgroundColor: '#FFFFFF' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#5A6573' }}>{tier} Plan</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#252C35', marginTop: '2px' }}>
                          ₹{tData.revenue.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8C95A3' }}>{tData.count} subscription(s)</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Revenue Inflow Breakdown by Duration */}
              <div>
                <h4 style={{ fontSize: '13px', fontWeight: 800, color: '#252C35', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Inflow by Billing Duration
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {(['Monthly', '6 Months', 'Yearly'] as const).map((dur) => {
                    const dData = data.summary.revenueByDuration?.[dur] || { revenue: 0, count: 0 };
                    return (
                      <div key={dur} style={{ padding: '12px', borderRadius: '10px', border: '1px solid #E8E0D5', backgroundColor: '#FFFFFF' }}>
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#5A6573' }}>{dur}</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#252C35', marginTop: '2px' }}>
                          ₹{dData.revenue.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8C95A3' }}>{dData.count} subscription(s)</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '14px 24px',
                borderTop: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>
                All-Time Revenue: ₹{revenueMetrics.totalRevenue.toLocaleString('en-IN')}
              </div>
              <button
                type="button"
                onClick={() => setShowRevenueModal(false)}
                style={{
                  padding: '8px 20px',
                  borderRadius: '8px',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '13px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

