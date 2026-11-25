'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Shield,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  Eye,
  MapPin,
  Mail,
  Phone,
  Building2,
  AlertTriangle,
  X,
  Layers,
  Sparkles,
  LayoutDashboard,
  ArrowLeft,
  Package,
  Users,
  Grid,
  CreditCard,
  ExternalLink,
  Navigation,
  Star,
  Calendar,
  Layout,
  Bell,
  CalendarCheck,
  LogOut,
  Ticket,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, UserProfile } from '@/lib/types';
import VendorMapEmbed from '@/components/VendorMapEmbed';
import VendorsTab from './tabs/VendorsTab';
import PackagesTab from './tabs/PackagesTab';
import UsersTab from './tabs/UsersTab';
import CategoriesTab from './tabs/CategoriesTab';
import ReviewsTab from './tabs/ReviewsTab';
import EventsTab from './tabs/EventsTab';
import LocationsTab from './tabs/LocationsTab';
import ContentTab from './tabs/ContentTab';
import NotificationsTab from './tabs/NotificationsTab';
import SubscriptionPlansTab from './tabs/SubscriptionPlansTab';
import VendorSubscriptionsTab from './tabs/VendorSubscriptionsTab';
import VendorQueriesTab from './tabs/VendorQueriesTab';
import PlanZooLogo from '@/components/PlanZooLogo';

type AdminTab =
  | 'dashboard'
  | 'vendor-verification'
  | 'vendors'
  | 'packages'
  | 'users'
  | 'categories'
  | 'reviews'
  | 'events'
  | 'locations'
  | 'content'
  | 'notifications'
  | 'subscription-plans'
  | 'vendor-subscriptions'
  | 'vendor-querry';

function AdminPortalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Admin authentication guard
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('planzoo_admin_user');
      const token = localStorage.getItem('planzoo_admin_token');
      if (!stored || !token) {
        router.replace('/admin/login');
        return;
      }
      const parsed = JSON.parse(stored);
      if (parsed.role !== 'admin') {
        router.replace('/admin/login');
        return;
      }
      setIsAdminAuthenticated(true);
    } catch {
      router.replace('/admin/login');
      return;
    } finally {
      setIsAuthChecking(false);
    }
  }, [router]);

  const handleAdminLogout = () => {
    localStorage.removeItem('planzoo_admin_user');
    localStorage.removeItem('planzoo_admin_token');
    router.replace('/admin/login');
  };

  // Active tab state: default is 'dashboard', supports all administrative tabs
  const tabParam = searchParams.get('tab') as AdminTab | null;
  const validTabs: AdminTab[] = [
    'dashboard',
    'vendor-verification',
    'vendors',
    'packages',
    'users',
    'categories',
    'reviews',
    'events',
    'locations',
    'content',
    'notifications',
    'subscription-plans',
    'vendor-subscriptions',
    'vendor-querry',
  ];
  const normalizedTabParam = tabParam === ('vendor-query' as any) ? 'vendor-querry' : tabParam;
  const initialTab = normalizedTabParam && validTabs.includes(normalizedTabParam) ? normalizedTabParam : 'dashboard';
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  // Sync tab with URL query parameter
  const switchTab = (tab: AdminTab) => {
    setActiveTab(tab);
    const params = new URLSearchParams(window.location.search);
    if (tab === 'dashboard') {
      params.delete('tab');
    } else {
      params.set('tab', tab);
    }
    const newQuery = params.toString() ? `?${params.toString()}` : '';
    router.replace(`/admin${newQuery}`, { scroll: false });
  };

  // Data states
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [categoriesCount, setCategoriesCount] = useState<number>(12);
  const [packagesCount, setPackagesCount] = useState<number>(1);
  const [reviewsCount, setReviewsCount] = useState<number>(1);
  const [eventsCount, setEventsCount] = useState<number>(5);
  const [locationsCount, setLocationsCount] = useState<number>(10);
  const [sectionsCount, setSectionsCount] = useState<number>(5);
  const [notifsCount, setNotifsCount] = useState<number>(4);
  const [adminNotifications, setAdminNotifications] = useState<any[]>([]);
  const [openVendorQueriesCount, setOpenVendorQueriesCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Unread admin notifications count for navigation bar badge
  const adminUnreadCount = useMemo(() => {
    return adminNotifications.filter((n) => !n.isRead && !n.is_read && !n.read).length;
  }, [adminNotifications]);

  // Pending vendor review count for navigation bar badge
  const pendingReviewCount = useMemo(() => {
    return vendors.filter((v) => !v.verified || v.verificationStatus === 'PENDING').length;
  }, [vendors]);

  // Verification filtering states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Load all platform data from MySQL
  const loadAllData = async () => {
    setIsLoading(true);
    try {
      const [
        vendorsRes,
        customersRes,
        catsRes,
        reviewsRes,
        eventsRes,
        locsRes,
        sectionsRes,
        notifsRes,
        vendorQueriesRes,
      ] = await Promise.all([
        api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]),
        api.getAllUsers().catch(() => [] as UserProfile[]),
        api.getCategories().catch(() => [] as any[]),
        api.getReviews().catch(() => [] as any[]),
        api.getEvents().catch(() => [] as any[]),
        api.getPopularLocations().catch(() => [] as any[]),
        api.getSiteSections().catch(() => ({} as Record<string, any>)),
        api.getAllNotificationsAdmin().catch(() => [] as any[]),
        api.getVendorQueries().catch(() => [] as any[]),
      ]);

      const vList = Array.isArray(vendorsRes) ? vendorsRes : [];
      setVendors(vList);
      setCustomers(Array.isArray(customersRes) ? customersRes : []);
      setCategoriesCount(Array.isArray(catsRes) ? catsRes.length : 12);
      setReviewsCount(Array.isArray(reviewsRes) ? reviewsRes.length : 1);
      setEventsCount(Array.isArray(eventsRes) ? eventsRes.length : 5);
      setLocationsCount(Array.isArray(locsRes) ? locsRes.length : 10);
      setSectionsCount(sectionsRes ? Object.keys(sectionsRes).length : 5);
      setAdminNotifications(Array.isArray(notifsRes) ? notifsRes : []);
      setNotifsCount(Array.isArray(notifsRes) ? notifsRes.length : 4);
      setOpenVendorQueriesCount(
        Array.isArray(vendorQueriesRes)
          ? vendorQueriesRes.filter((q: any) => (q.status || 'open').toLowerCase() !== 'resolved').length
          : 0
      );

      if (vList.length > 0) {
        api.getVendorPackages(vList[0].id).then((pkgs) => {
          if (Array.isArray(pkgs)) setPackagesCount(pkgs.length);
        }).catch(() => {});
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
      showToast('Could not load data from database.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Update vendor verification status
  const handleToggleVerification = async (vendor: Vendor, newVerifiedState: boolean) => {
    setActionInProgressId(vendor.id);
    try {
      const newBadge = newVerifiedState ? 'Verified Partner' : 'Pending Review';
      const newStatus = newVerifiedState ? 'VERIFIED' : 'PENDING';
      await api.updateVendor(vendor.id, {
        verified: newVerifiedState,
        badge: newBadge,
        verificationStatus: newStatus,
      });

      // Update local state
      setVendors((prev) =>
        prev.map((v) => (v.id === vendor.id ? { ...v, verified: newVerifiedState, badge: newBadge, verificationStatus: newStatus } : v))
      );

      if (selectedVendor && selectedVendor.id === vendor.id) {
        setSelectedVendor((prev) => (prev ? { ...prev, verified: newVerifiedState, badge: newBadge, verificationStatus: newStatus } : null));
      }

      // Send notification back to vendor that service is approved and now visible at their dashboard
      if (newVerifiedState) {
        await api
          .createNotification({
            userId: vendor.contactEmail || vendor.id,
            targetRole: 'vendor',
            title: 'Service Approved & Live on Dashboard',
            message: `Congratulations! Your service "${vendor.name}" has been verified and approved by admin. It is now visible on your dashboard and live for customers.`,
            type: 'success',
            link: '/vendor-dashboard?tab=services',
          })
          .catch(() => {});
      } else {
        await api
          .createNotification({
            userId: vendor.contactEmail || vendor.id,
            targetRole: 'vendor',
            title: 'Service Verification Revoked',
            message: `Admin has updated verification status for "${vendor.name}". Your service is currently in review.`,
            type: 'alert',
            link: '/vendor-dashboard?tab=services',
          })
          .catch(() => {});
      }

      showToast(
        newVerifiedState
          ? `Verified ${vendor.name} as official PlanZoo Partner.`
          : `Revoked verification for ${vendor.name}.`,
        newVerifiedState ? 'success' : 'info'
      );
    } catch (err: any) {
      console.error('Failed to update verification status:', err);
      showToast('Failed to update verification status. Please try again.', 'error');
    } finally {
      setActionInProgressId(null);
    }
  };

  // Pending vendor approval notifications and pending vendor list
  const pendingApprovalNotifs = useMemo(() => {
    return adminNotifications.filter((n) => {
      const title = (n.title || '').toLowerCase();
      return title.includes('pending vendor approval') || title.includes('vendor approval');
    });
  }, [adminNotifications]);

  const pendingVendorsList = useMemo(() => {
    return vendors.filter((v) => !v.verified);
  }, [vendors]);

  // Computed metrics
  const metrics = useMemo(() => {
    const totalVendors = vendors.length;
    const verifiedVendors = vendors.filter((v) => Boolean(v.verified)).length;
    const pendingVendors = vendors.filter((v) => !v.verified).length;
    const liveVendors = vendors.filter((v) => v.isLive !== false).length;
    const totalCustomers = customers.length;

    return {
      totalVendors,
      verifiedVendors,
      pendingVendors,
      liveVendors,
      totalCustomers,
    };
  }, [vendors, customers]);

  // Filtered vendors for Vendor Verification tab
  const filteredVendors = useMemo(() => {
    return vendors.filter((vendor) => {
      if (statusFilter === 'verified' && !vendor.verified) return false;
      if (statusFilter === 'pending' && vendor.verified) return false;

      if (categoryFilter !== 'all' && vendor.category !== categoryFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = vendor.name?.toLowerCase().includes(q);
        const matchesOwner = (vendor as any).businessOwner?.toLowerCase().includes(q);
        const matchesEmail = vendor.contactEmail?.toLowerCase().includes(q);
        const matchesPhone = vendor.contactPhone?.toLowerCase().includes(q);
        const matchesCity = vendor.location?.city?.toLowerCase().includes(q);
        const matchesPincode = (vendor.pincode || vendor.location?.pincode || '')?.toLowerCase().includes(q);
        const matchesCategory = vendor.category?.toLowerCase().includes(q);
        const matchesSubcategory = vendor.subcategory?.toLowerCase().includes(q);

        if (
          !matchesName &&
          !matchesOwner &&
          !matchesEmail &&
          !matchesPhone &&
          !matchesCity &&
          !matchesPincode &&
          !matchesCategory &&
          !matchesSubcategory
        ) {
          return false;
        }
      }

      return true;
    });
  }, [vendors, statusFilter, categoryFilter, searchQuery]);

  const categories = ['Venues', 'Photographers', 'Catering', 'Decorators', 'DJ & Sound', 'Makeup & Beauty'];

  if (isAuthChecking || !isAdminAuthenticated) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#F8F4EE',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'var(--font-primary), "Plus Jakarta Sans", system-ui, sans-serif',
        }}
      >
        <div
          style={{
            width: '42px',
            height: '42px',
            border: '3px solid #E8E0D5',
            borderTopColor: '#722F37',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <div style={{ marginTop: '16px', fontSize: '14px', fontWeight: 700, color: '#722F37' }}>
          Verifying Administrator Session...
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F8F4EE',
        color: '#252C35',
        fontFamily: 'var(--font-primary), "Plus Jakarta Sans", system-ui, sans-serif',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            zIndex: 9999,
            backgroundColor:
              toastMessage.type === 'success'
                ? '#722F37'
                : toastMessage.type === 'error'
                ? '#DC2626'
                : '#252C35',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(37, 44, 53, 0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13.5px',
            fontWeight: 600,
          }}
        >
          {toastMessage.type === 'success' && <CheckCircle2 size={18} color="#D8C6A2" />}
          {toastMessage.type === 'error' && <AlertTriangle size={18} />}
          {toastMessage.type === 'info' && <Shield size={18} />}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Top Admin Header matching Customer Portal theme with Navigation Bar */}
      <header
        className="admin-portal-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E8E0D5',
          padding: '0 28px',
          height: '66px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          boxShadow: '0 1px 3px rgba(37, 44, 53, 0.04)',
        }}
      >
        {/* Left Side: Brand Identity & Navigation Bar */}
        <div className="admin-portal-brand" style={{ display: 'flex', alignItems: 'center', gap: '28px', minWidth: 0, flexShrink: 0 }}>
          {/* Brand Identity with PlanZoo Brand Logo */}
          <div
            onClick={() => switchTab('dashboard')}
            style={{
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
            }}
            title="PlanZoo Admin Portal — Your Party Our Operation"
          >
            <PlanZooLogo size="md" variant="theme" showTagline={true} badge="ADMIN" />
          </div>
        </div>

        {/* Right Side: Notifications Tab */}
        <div className="admin-portal-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
          <button
            type="button"
            className="admin-notif-btn"
            onClick={() => switchTab('notifications')}
            style={{
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '7px 14px',
              borderRadius: '8px',
              border: activeTab === 'notifications' ? '1.5px solid #722F37' : '1px solid #E8E0D5',
              backgroundColor: activeTab === 'notifications' ? '#722F37' : '#FAF6F0',
              color: activeTab === 'notifications' ? '#FFFFFF' : '#252C35',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: activeTab === 'notifications' ? '0 2px 8px rgba(114, 47, 55, 0.25)' : 'none',
              whiteSpace: 'nowrap',
            }}
          >
            <Bell size={15} color={activeTab === 'notifications' ? '#FFFFFF' : '#722F37'} />
            <span className="admin-notif-label">Notifications</span>
            {adminUnreadCount > 0 ? (
              <span
                style={{
                  backgroundColor: activeTab === 'notifications' ? '#FFFFFF' : '#DC2626',
                  color: activeTab === 'notifications' ? '#722F37' : '#FFFFFF',
                  borderRadius: '9999px',
                  padding: '1px 7px',
                  fontSize: '11px',
                  fontWeight: 800,
                  lineHeight: 1.2,
                  boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
                }}
              >
                {adminUnreadCount}
              </span>
            ) : (
              <span
                style={{
                  backgroundColor: activeTab === 'notifications' ? 'rgba(255,255,255,0.25)' : '#E8E0D5',
                  color: activeTab === 'notifications' ? '#FFFFFF' : '#6E7B8D',
                  borderRadius: '9999px',
                  padding: '1px 6px',
                  fontSize: '10px',
                  fontWeight: 700,
                }}
              >
                {adminNotifications.length}
              </span>
            )}
          </button>

          {/* Sign Out Button */}
          <div
            className="admin-signout-wrap"
            style={{
              display: 'flex',
              alignItems: 'center',
              paddingLeft: '14px',
              borderLeft: '1px solid #E8E0D5',
            }}
          >
            <button
              type="button"
              className="admin-signout-btn"
              onClick={handleAdminLogout}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid #E8E0D5',
                backgroundColor: '#FFFFFF',
                color: '#722F37',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#FEF2F2';
                e.currentTarget.style.borderColor = '#FCA5A5';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF';
                e.currentTarget.style.borderColor = '#E8E0D5';
              }}
              title="Sign out of Admin Portal"
            >
              <LogOut size={13} color="#722F37" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main
        className="admin-main-container"
        style={{
          flex: 1,
          padding: '28px',
          maxWidth: '1600px',
          width: '100%',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}
      >
        {/* ============================================================ */}
        {/* VIEW 1: ADMIN DASHBOARD PAGE                                 */}
        {/* ============================================================ */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Dashboard Tabs Grid matching the user's reference format */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
                gap: '16px',
                marginBottom: '28px',
              }}
            >
              {/* 1st Tab: Vendor Verification */}
              <div
                onClick={() => switchTab('vendor-verification')}
                style={{
                  backgroundColor: '#722F37',
                  backgroundImage: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(114, 47, 55, 0.28)',
                  border: '1.5px solid #5A232A',
                  transition: 'all 0.2s ease',
                }}
              >
                {/* Left Side: Icon & Title/Subtitle */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      flexShrink: 0,
                    }}
                  >
                    <ShieldCheck size={24} color="#FFFFFF" />
                  </div>
                  <div>
                    <div
                      style={{
                        fontSize: '16px',
                        fontWeight: 800,
                        color: '#FFFFFF',
                        lineHeight: 1.25,
                        letterSpacing: '-0.01em',
                      }}
                    >
                      vendor verification
                    </div>
                  </div>
                </div>
              </div>

              {/* Tab 2: Vendors Directory */}
              <div
                onClick={() => switchTab('vendors')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#F8F4EE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#722F37',
                    }}
                  >
                    <Building2 size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Vendors Directory</div>
                  </div>
                </div>
              </div>

              {/* Tab 3: Subservices & Packages */}
              <div
                onClick={() => switchTab('packages')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FEF3C7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#D97706',
                    }}
                  >
                    <Package size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Subservices & Packages</div>
                  </div>
                </div>
              </div>

              {/* Tab 5: Customers & Users */}
              <div
                onClick={() => switchTab('users')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FAF6F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#722F37',
                    }}
                  >
                    <Users size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Customers & Users</div>
                  </div>
                </div>
              </div>

              {/* Tab 6: Service Categories */}
              <div
                onClick={() => switchTab('categories')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#F3E8FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#9333EA',
                    }}
                  >
                    <Grid size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Service Categories</div>
                  </div>
                </div>
              </div>

              {/* Tab 8: Reviews & Ratings */}
              <div
                onClick={() => switchTab('reviews')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FFEDD5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#EA580C',
                    }}
                  >
                    <Star size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Reviews & Ratings</div>
                  </div>
                </div>
              </div>

              {/* Tab 9: Events & Planner Projects */}
              <div
                onClick={() => switchTab('events')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#E0E7FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#4F46E5',
                    }}
                  >
                    <Calendar size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Events & Planner</div>
                  </div>
                </div>
              </div>

              {/* Tab 10: Service Locations & Pincodes */}
              <div
                onClick={() => switchTab('locations')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#E0F2FE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#0284C7',
                    }}
                  >
                    <MapPin size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Locations & Pincodes</div>
                  </div>
                </div>
              </div>

              {/* Tab 11: Site CMS & Content */}
              <div
                onClick={() => switchTab('content')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FAE8FF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#C026D3',
                    }}
                  >
                    <Layout size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Site CMS & Content</div>
                  </div>
                </div>
              </div>

              {/* Tab 12: Notifications & Broadcasts */}
              <div
                onClick={() => switchTab('notifications')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FEE2E2',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#DC2626',
                    }}
                  >
                    <Bell size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Broadcasts & Alerts</div>
                  </div>
                </div>
              </div>

              {/* Tab 13: Subscription Plans & Pricing */}
              <div
                onClick={() => switchTab('subscription-plans')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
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
                    <CreditCard size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Subscription Plans</div>
                  </div>
                </div>
              </div>

              {/* Tab 14: Subscribed Vendors & Plan Validity */}
              <div
                onClick={() => switchTab('vendor-subscriptions')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FAF6F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#722F37',
                    }}
                  >
                    <CalendarCheck size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>Vendor Subscriptions</div>
                  </div>
                </div>
              </div>

              {/* Tab 15: Vendor Querry */}
              <div
                onClick={() => switchTab('vendor-querry')}
                role="button"
                tabIndex={0}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '18px 22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  border: '1px solid #E8E0D5',
                  cursor: 'pointer',
                  boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      backgroundColor: '#FEF3C7',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#B45309',
                    }}
                  >
                    <Ticket size={22} />
                  </div>
                  <div>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: '#252C35' }}>vendor querry</div>
                  </div>
                </div>
                {openVendorQueriesCount > 0 && (
                  <span
                    style={{
                      backgroundColor: '#DC2626',
                      color: '#FFFFFF',
                      borderRadius: '9999px',
                      padding: '2px 9px',
                      fontSize: '11.5px',
                      fontWeight: 800,
                    }}
                  >
                    {openVendorQueriesCount}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* VIEW 2: VENDOR VERIFICATION DETAILS PAGE                      */}
        {/* ============================================================ */}
        {activeTab === 'vendor-verification' && (
          <div>
            {/* Top Navigation & Breadcrumbs */}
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
                  onClick={() => switchTab('dashboard')}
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
                    boxShadow: '0 1px 2px rgba(37, 44, 53, 0.04)',
                    transition: 'background-color 0.15s ease',
                  }}
                >
                  <ArrowLeft size={15} color="#722F37" />
                  <span>Back to Dashboard</span>
                </button>

                <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '6px' }}>
                  <span>Dashboard</span>
                  <span style={{ margin: '0 6px' }}>/</span>
                  <span style={{ color: '#252C35', fontWeight: 700 }}>Vendor Verification Details</span>
                </div>
              </div>
            </div>

            {/* Page Title */}
            <div style={{ marginBottom: '24px' }}>
              <h1
                style={{
                  fontSize: '26px',
                  fontWeight: 800,
                  fontFamily: 'var(--font-heading), "Outfit", sans-serif',
                  color: '#252C35',
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                Vendor Verification
              </h1>
            </div>

            {/* Notification Banner: pending vendor approval */}
            {(pendingApprovalNotifs.length > 0 || pendingVendorsList.length > 0) && (
              <div
                style={{
                  backgroundColor: '#FFFBEB',
                  border: '1.5px solid #FCD34D',
                  borderRadius: '16px',
                  padding: '14px 20px',
                  marginBottom: '24px',
                  boxShadow: '0 4px 14px rgba(217, 119, 6, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 320px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '12px',
                      backgroundColor: '#FEF3C7',
                      color: '#D97706',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Bell size={20} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          backgroundColor: '#FEF3C7',
                          color: '#B45309',
                          padding: '3px 9px',
                          borderRadius: '6px',
                          border: '1px solid #FCD34D',
                        }}
                      >
                        pending vendor approval
                      </span>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#92400E' }}>
                        {pendingVendorsList.length} Vendor{pendingVendorsList.length === 1 ? '' : 's'} Awaiting Review
                      </span>
                    </div>
                  </div>
                </div>

                {pendingVendorsList.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedVendor(pendingVendorsList[0])}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        backgroundColor: '#722F37',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 6px rgba(114, 47, 55, 0.25)',
                      }}
                    >
                      <Eye size={15} />
                      <span>Review Documents</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionInProgressId === pendingVendorsList[0].id}
                      onClick={() => handleToggleVerification(pendingVendorsList[0], true)}
                      style={{
                        padding: '8px 16px',
                        borderRadius: '8px',
                        backgroundColor: '#10B981',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 6px rgba(16, 185, 129, 0.25)',
                      }}
                    >
                      <CheckCircle2 size={15} />
                      <span>Approve Now</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Metrics Row */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              {/* Card 1: Total Vendors */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid #E8E0D5',
                  boxShadow: '0 1px 3px rgba(37, 44, 53, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#6E7B8D', marginBottom: '4px' }}>
                    Total Vendors
                  </div>
                  <div
                    style={{
                      fontSize: '28px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-heading)',
                      color: '#252C35',
                    }}
                  >
                    {metrics.totalVendors}
                  </div>
                </div>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#F8F4EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#722F37',
                  }}
                >
                  <Building2 size={22} />
                </div>
              </div>

              {/* Card 2: Pending Verification */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px',
                  border: metrics.pendingVendors > 0 ? '1.5px solid #FCD34D' : '1px solid #E8E0D5',
                  boxShadow: '0 1px 3px rgba(37, 44, 53, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#B45309', marginBottom: '4px' }}>
                    Pending Verification
                  </div>
                  <div
                    style={{
                      fontSize: '28px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-heading)',
                      color: '#D97706',
                    }}
                  >
                    {metrics.pendingVendors}
                  </div>
                </div>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#FEF3C7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#D97706',
                  }}
                >
                  <Clock size={22} />
                </div>
              </div>

              {/* Card 3: Verified Partners */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid #E8E0D5',
                  boxShadow: '0 1px 3px rgba(37, 44, 53, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#15803D', marginBottom: '4px' }}>
                    Verified Partners
                  </div>
                  <div
                    style={{
                      fontSize: '28px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-heading)',
                      color: '#16A34A',
                    }}
                  >
                    {metrics.verifiedVendors}
                  </div>
                </div>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#DCFCE7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#16A34A',
                  }}
                >
                  <CheckCircle2 size={22} />
                </div>
              </div>

              {/* Card 4: Live on Catalog */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  padding: '20px',
                  border: '1px solid #E8E0D5',
                  boxShadow: '0 1px 3px rgba(37, 44, 53, 0.03)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#722F37', marginBottom: '4px' }}>
                    Live in Catalog
                  </div>
                  <div
                    style={{
                      fontSize: '28px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-heading)',
                      color: '#722F37',
                    }}
                  >
                    {metrics.liveVendors}
                  </div>
                </div>
                <div
                  style={{
                    width: '46px',
                    height: '46px',
                    borderRadius: '12px',
                    backgroundColor: '#FAF6F0',
                    border: '1px solid #E8E0D5',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#D8C6A2',
                  }}
                >
                  <Sparkles size={22} color="#722F37" />
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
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
              {/* Search Input */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  backgroundColor: '#F8F4EE',
                  border: '1px solid #E8E0D5',
                  borderRadius: '8px',
                  padding: '8px 14px',
                  minWidth: 'min(100%, 220px)',
                  flex: '1 1 220px',
                }}
              >
                <Search size={16} color="#722F37" />
                <input
                  type="text"
                  placeholder="Search by vendor, owner, city, email, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '13.5px',
                    color: '#252C35',
                    width: '100%',
                  }}
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    style={{
                      border: 'none',
                      background: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      color: '#6E7B8D',
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Category Filter Dropdown */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#6E7B8D' }}>Category:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    border: '1px solid #E8E0D5',
                    backgroundColor: '#FFFFFF',
                    color: '#252C35',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Vendor Verification Table */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E8E0D5',
                overflow: 'hidden',
                boxShadow: '0 1px 3px rgba(37, 44, 53, 0.03)',
              }}
            >
              {isLoading ? (
                <div
                  style={{
                    padding: '60px 20px',
                    textAlign: 'center',
                    color: '#6E7B8D',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <RefreshCw size={24} className="animate-spin" color="#722F37" />
                  <span style={{ fontSize: '14px', fontWeight: 600 }}>Loading vendor records from database...</span>
                </div>
              ) : filteredVendors.length === 0 ? (
                <div
                  style={{
                    padding: '60px 20px',
                    textAlign: 'center',
                    color: '#9AA6B7',
                  }}
                >
                  <Building2 size={36} color="#D8C6A2" style={{ marginBottom: '12px' }} />
                  <div style={{ fontSize: '16px', fontWeight: 700, color: '#252C35' }}>No vendors found</div>
                  <p style={{ fontSize: '13.5px', color: '#6E7B8D', marginTop: '4px' }}>
                    Try clearing search terms or selecting a different status filter.
                  </p>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontSize: '13.5px',
                      textAlign: 'left',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          backgroundColor: '#F8F4EE',
                          borderBottom: '1px solid #E8E0D5',
                          color: '#4A5565',
                          fontWeight: 700,
                          fontSize: '12px',
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                        }}
                      >
                        <th style={{ padding: '14px 20px' }}>Vendor & Business</th>
                        <th style={{ padding: '14px 16px' }}>Category</th>
                        <th style={{ padding: '14px 16px' }}>Location</th>
                        <th style={{ padding: '14px 16px' }}>Contact Info</th>
                        <th style={{ padding: '14px 16px' }}>Verification Status</th>
                        <th style={{ padding: '14px 20px', textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredVendors.map((vendor, index) => {
                        const isVerified = Boolean(vendor.verified);
                        const isActionRunning = actionInProgressId === vendor.id;

                        return (
                          <tr
                            key={vendor.id}
                            style={{
                              borderBottom: index < filteredVendors.length - 1 ? '1px solid #F8F4EE' : 'none',
                              backgroundColor: '#FFFFFF',
                              transition: 'background-color 0.15s ease',
                            }}
                          >
                            {/* Vendor Business & Logo */}
                            <td style={{ padding: '16px 20px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                <div
                                  style={{
                                    width: '46px',
                                    height: '46px',
                                    borderRadius: '10px',
                                    backgroundColor: '#F8F4EE',
                                    overflow: 'hidden',
                                    flexShrink: 0,
                                    border: '1px solid #E8E0D5',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                  }}
                                >
                                  {vendor.coverImage || vendor.logo ? (
                                    <img
                                      src={vendor.coverImage || vendor.logo}
                                      alt={vendor.name}
                                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                  ) : (
                                    <Building2 size={22} color="#722F37" />
                                  )}
                                </div>
                                <div>
                                  <div
                                    style={{
                                      fontWeight: 700,
                                      color: '#252C35',
                                      fontSize: '14.5px',
                                      lineHeight: 1.3,
                                    }}
                                  >
                                    {vendor.name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '12px',
                                      color: '#6E7B8D',
                                      marginTop: '2px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                    }}
                                  >
                                    <span>Owner: {(vendor as any).businessOwner || 'Registered Partner'}</span>
                                    <span>•</span>
                                    <span style={{ fontFamily: 'monospace', color: '#9AA6B7' }}>{vendor.id}</span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Category & Subcategory */}
                            <td style={{ padding: '16px 16px' }}>
                              <span
                                style={{
                                  display: 'inline-block',
                                  padding: '3px 9px',
                                  borderRadius: '6px',
                                  backgroundColor: '#F8F4EE',
                                  color: '#722F37',
                                  border: '1px solid #E8E0D5',
                                  fontWeight: 600,
                                  fontSize: '12px',
                                }}
                              >
                                {vendor.category}
                              </span>
                              {vendor.subcategory && (
                                <div style={{ fontSize: '11.5px', color: '#9AA6B7', marginTop: '3px' }}>
                                  {vendor.subcategory}
                                </div>
                              )}
                            </td>

                            {/* Location */}
                            <td style={{ padding: '16px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#252C35' }}>
                                <MapPin size={13} color="#722F37" />
                                <span style={{ fontWeight: 600 }}>{vendor.location?.city || 'India'}</span>
                              </div>
                              <div style={{ fontSize: '12px', color: '#6E7B8D', marginTop: '2px' }}>
                                {vendor.location?.area || ''}
                                {vendor.pincode ? ` (${vendor.pincode})` : ''}
                              </div>
                              <a
                                href={getVendorNavigationUrl(vendor)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open Google Maps Route & Turn-by-Turn Navigation for verification field visit"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  marginTop: '6px',
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  backgroundColor: '#F8F4EE',
                                  color: '#722F37',
                                  border: '1px solid #E8E0D5',
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                }}
                              >
                                <Navigation size={11} color="#722F37" />
                                <span>Map & Route ↗</span>
                              </a>
                            </td>

                            {/* Contact Info */}
                            <td style={{ padding: '16px 16px' }}>
                              {vendor.contactEmail && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#4A5565',
                                    fontSize: '12px',
                                  }}
                                >
                                  <Mail size={12} color="#722F37" />
                                  <span>{vendor.contactEmail}</span>
                                </div>
                              )}
                              {vendor.contactPhone && (
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    color: '#4A5565',
                                    fontSize: '12px',
                                    marginTop: '4px',
                                  }}
                                >
                                  <Phone size={12} color="#722F37" />
                                  <span>{vendor.contactPhone}</span>
                                </div>
                              )}
                            </td>

                            {/* Verification Status */}
                            <td style={{ padding: '16px 16px' }}>
                              {isVerified ? (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: '9999px',
                                    backgroundColor: '#DCFCE7',
                                    color: '#15803D',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    border: '1px solid #BBF7D0',
                                  }}
                                >
                                  <CheckCircle2 size={14} />
                                  <span>{vendor.badge || 'Verified Partner'}</span>
                                </span>
                              ) : (
                                <span
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '4px 10px',
                                    borderRadius: '9999px',
                                    backgroundColor: '#FEF3C7',
                                    color: '#B45309',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    border: '1px solid #FDE68A',
                                  }}
                                >
                                  <Clock size={14} />
                                  <span>Pending Verification</span>
                                </span>
                              )}
                            </td>

                            {/* Action Buttons */}
                            <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                              <div
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'flex-end',
                                  gap: '8px',
                                }}
                              >
                                {/* Quick Inspect / Details Button */}
                                <button
                                  onClick={() => setSelectedVendor(vendor)}
                                  title="View full vendor profile and services"
                                  style={{
                                    padding: '6px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #E8E0D5',
                                    backgroundColor: '#FFFFFF',
                                    color: '#252C35',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <Eye size={13} color="#722F37" />
                                  <span>View Details</span>
                                </button>

                                {/* Verify or Unverify Action Button */}
                                {isVerified ? (
                                  <button
                                    onClick={() => handleToggleVerification(vendor, false)}
                                    disabled={isActionRunning}
                                    title="Revoke verification badge"
                                    style={{
                                      padding: '6px 12px',
                                      borderRadius: '6px',
                                      border: '1px solid #FECACA',
                                      backgroundColor: '#FEF2F2',
                                      color: '#DC2626',
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      cursor: isActionRunning ? 'not-allowed' : 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      opacity: isActionRunning ? 0.6 : 1,
                                    }}
                                  >
                                    <XCircle size={13} />
                                    <span>Unverify</span>
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleToggleVerification(vendor, true)}
                                    disabled={isActionRunning}
                                    title="Approve and verify vendor"
                                    style={{
                                      padding: '6px 14px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      backgroundColor: '#722F37',
                                      backgroundImage: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                                      color: '#FFFFFF',
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      cursor: isActionRunning ? 'not-allowed' : 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px',
                                      boxShadow: '0 2px 6px rgba(114, 47, 55, 0.25)',
                                      opacity: isActionRunning ? 0.6 : 1,
                                    }}
                                  >
                                    <CheckCircle2 size={13} color="#D8C6A2" />
                                    <span>Approve & Verify</span>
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
          </div>
        )}

        {/* VIEW 3: VENDORS DIRECTORY */}
        {activeTab === 'vendors' && (
          <VendorsTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 4: SUBSERVICES & PACKAGES */}
        {activeTab === 'packages' && (
          <PackagesTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 6: CUSTOMERS & USERS */}
        {activeTab === 'users' && (
          <UsersTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 7: SERVICE CATEGORIES & SUBCATEGORIES */}
        {activeTab === 'categories' && (
          <CategoriesTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 9: REVIEWS & RATINGS MODERATION */}
        {activeTab === 'reviews' && (
          <ReviewsTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 10: EVENTS & PLANNER PROJECTS */}
        {activeTab === 'events' && (
          <EventsTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 11: SERVICE LOCATIONS & PINCODES */}
        {activeTab === 'locations' && (
          <LocationsTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 12: SITE CMS & CONTENT */}
        {activeTab === 'content' && (
          <ContentTab onBack={() => switchTab('dashboard')} showToast={showToast} />
        )}

        {/* VIEW 13: NOTIFICATIONS & BROADCASTS */}
        {activeTab === 'notifications' && (
          <NotificationsTab
            onBack={() => switchTab('dashboard')}
            showToast={showToast}
            onNavigate={(tab) => switchTab(tab as AdminTab)}
            onDataChange={() => loadAllData()}
          />
        )}

        {/* VIEW 14: SUBSCRIPTION PLANS & PRICING */}
        {activeTab === 'subscription-plans' && (
          <SubscriptionPlansTab
            onBack={() => switchTab('dashboard')}
            showToast={showToast}
          />
        )}

        {/* VIEW 15: VENDOR SUBSCRIPTIONS & PLAN VALIDITY */}
        {activeTab === 'vendor-subscriptions' && (
          <VendorSubscriptionsTab
            onBack={() => switchTab('dashboard')}
            showToast={showToast}
            onDataChange={() => loadAllData()}
            onSelectVendor={(v) => {
              const fullVendor = vendors.find((vend) => vend.id === v.id || vend.id === v.vendorId);
              if (fullVendor) setSelectedVendor(fullVendor);
            }}
          />
        )}

        {/* VIEW 16: VENDOR QUERRY */}
        {activeTab === 'vendor-querry' && (
          <VendorQueriesTab
            onBack={() => switchTab('dashboard')}
            showToast={showToast}
            onDataChange={() => loadAllData()}
          />
        )}
      </main>

      {/* Vendor Profile & Verification Inspection Modal */}
      {selectedVendor && (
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
          onClick={() => setSelectedVendor(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '720px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(37, 44, 53, 0.3)',
              border: '1px solid #E8E0D5',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Cover */}
            <div
              style={{
                height: '140px',
                backgroundColor: '#252C35',
                backgroundImage: selectedVendor.coverImage ? `url(${selectedVendor.coverImage})` : 'none',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                position: 'relative',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                padding: '16px 20px',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(37, 44, 53, 0.45)',
                }}
              />
              <span
                style={{
                  position: 'relative',
                  backgroundColor: 'rgba(248, 244, 238, 0.95)',
                  color: '#722F37',
                  border: '1px solid #E8E0D5',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {selectedVendor.category}
              </span>

              <button
                onClick={() => setSelectedVendor(null)}
                style={{
                  position: 'relative',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#252C35',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px 28px' }}>
              {/* Vendor Title & Verification Pill */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '16px',
                  marginBottom: '16px',
                }}
              >
                <div>
                  <h2
                    style={{
                      fontSize: '20px',
                      fontWeight: 800,
                      fontFamily: 'var(--font-heading)',
                      color: '#252C35',
                      margin: 0,
                    }}
                  >
                    {selectedVendor.name}
                  </h2>
                  <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '4px' }}>
                    Owner: {(selectedVendor as any).businessOwner || 'Registered Vendor Partner'} • ID:{' '}
                    <span style={{ fontFamily: 'monospace' }}>{selectedVendor.id}</span>
                  </div>
                </div>

                {selectedVendor.verified ? (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      backgroundColor: '#DCFCE7',
                      color: '#15803D',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: '1px solid #BBF7D0',
                    }}
                  >
                    <CheckCircle2 size={14} />
                    <span>Verified Partner</span>
                  </span>
                ) : (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      backgroundColor: '#FEF3C7',
                      color: '#B45309',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: '1px solid #FDE68A',
                    }}
                  >
                    <Clock size={14} />
                    <span>Pending Verification</span>
                  </span>
                )}
              </div>

              {/* Contact & Location Info Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                  backgroundColor: '#F8F4EE',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '20px',
                  border: '1px solid #E8E0D5',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#722F37', textTransform: 'uppercase' }}>
                    City & Pincode
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#252C35', marginTop: '2px' }}>
                    {selectedVendor.location?.city || 'India'}
                    {selectedVendor.pincode ? ` (${selectedVendor.pincode})` : ''}
                  </div>
                  <div style={{ fontSize: '12px', color: '#6E7B8D' }}>
                    {selectedVendor.location?.area || 'Primary Region'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#722F37', textTransform: 'uppercase' }}>
                    Email
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#252C35', marginTop: '2px' }}>
                    {selectedVendor.contactEmail || 'Not provided'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#722F37', textTransform: 'uppercase' }}>
                    Phone
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#252C35', marginTop: '2px' }}>
                    {selectedVendor.contactPhone || 'Not provided'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#722F37', textTransform: 'uppercase' }}>
                    Starting Price
                  </div>
                  <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#722F37', marginTop: '2px' }}>
                    ₹{selectedVendor.startingPrice?.toLocaleString()}{' '}
                    <span style={{ fontSize: '11.5px', color: '#6E7B8D' }}>/ {selectedVendor.priceUnit || 'event'}</span>
                  </div>
                </div>
              </div>

              {/* Google Map Location & Physical Verification Card */}
              <div style={{ marginBottom: '24px' }}>
                <VendorMapEmbed
                  vendor={selectedVendor}
                  isAdminView={true}
                  title="Google Map Location & Physical Verification Route"
                  subtitle="Pinpoint for field inspection and vendor address verification"
                  height={250}
                />
              </div>

              {/* About Vendor */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                  About Service
                </div>
                <p
                  style={{
                    fontSize: '13px',
                    lineHeight: 1.5,
                    color: '#4A5565',
                    backgroundColor: '#F8F4EE',
                    border: '1px solid #E8E0D5',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    margin: 0,
                  }}
                >
                  {selectedVendor.about || 'No detailed description provided by vendor.'}
                </p>
              </div>

              {/* Registered Packages */}
              {Array.isArray(selectedVendor.packages) && selectedVendor.packages.length > 0 && (
                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '8px' }}>
                    Registered Packages ({selectedVendor.packages.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {selectedVendor.packages.map((pkg, idx) => (
                      <div
                        key={pkg.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          backgroundColor: '#F8F4EE',
                          border: '1px solid #E8E0D5',
                          fontSize: '13px',
                        }}
                      >
                        <div>
                          <span style={{ fontWeight: 600, color: '#252C35' }}>{pkg.name}</span>
                          {pkg.description && (
                            <div style={{ fontSize: '12px', color: '#6E7B8D', marginTop: '2px' }}>
                              {pkg.description}
                            </div>
                          )}
                        </div>
                        <span style={{ fontWeight: 700, color: '#722F37' }}>
                          ₹{Number(pkg.price)?.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modal Footer Verification Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  paddingTop: '16px',
                  borderTop: '1px solid #E8E0D5',
                }}
              >
                <button
                  onClick={() => setSelectedVendor(null)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: '1px solid #E8E0D5',
                    backgroundColor: '#FFFFFF',
                    color: '#252C35',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>

                <div style={{ display: 'flex', gap: '10px' }}>
                  {selectedVendor.verified ? (
                    <button
                      onClick={() => handleToggleVerification(selectedVendor, false)}
                      disabled={actionInProgressId === selectedVendor.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '9px 18px',
                        borderRadius: '8px',
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        color: '#DC2626',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <XCircle size={15} />
                      <span>Revoke Verification</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleToggleVerification(selectedVendor, true)}
                      disabled={actionInProgressId === selectedVendor.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '9px 20px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#722F37',
                        backgroundImage: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(114, 47, 55, 0.3)',
                      }}
                    >
                      <CheckCircle2 size={15} color="#D8C6A2" />
                      <span>Approve & Verify Vendor</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// Helper to generate clean Google Maps Location URL (Exact Pinpoint without driving route blue line)
function getVendorNavigationUrl(vendor: any): string {
  if (!vendor) return 'https://www.google.com/maps?q=21.229818,81.345520';

  let lat = vendor.latitude ?? vendor.location?.latitude ?? null;
  let lng = vendor.longitude ?? vendor.location?.longitude ?? null;

  const rawUrl = vendor.googleMapsUrl || vendor.google_maps_url || vendor.location?.googleMapsUrl || '';
  if ((lat === null || lng === null) && rawUrl && typeof rawUrl === 'string') {
    const qMatch = rawUrl.match(/[?&]q=(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
    if (qMatch) {
      lat = parseFloat(qMatch[1]);
      lng = parseFloat(qMatch[3]);
    } else {
      const atMatch = rawUrl.match(/@(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
      if (atMatch) {
        lat = parseFloat(atMatch[1]);
        lng = parseFloat(atMatch[3]);
      }
    }
  }

  // If valid coordinates exist, drop pin directly on exact location (no driving blue line)
  if (lat !== null && lng !== null && !isNaN(Number(lat)) && !isNaN(Number(lng))) {
    return `https://www.google.com/maps?q=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
  }

  // Fallback to exact street address, area, city, pincode
  const cityStr = vendor.location?.city || vendor.city || 'Bhilai';
  const cleanCity = String(cityStr).toLowerCase();
  if (cleanCity.includes('bhilai')) {
    return 'https://www.google.com/maps?q=21.229818,81.345520';
  }
  if (cleanCity.includes('raipur')) {
    return 'https://www.google.com/maps?q=21.251384,81.629641';
  }
  if (cleanCity.includes('durg')) {
    return 'https://www.google.com/maps?q=21.190449,81.284920';
  }

  const addressQuery = [
    vendor.mapAddress || vendor.map_address || vendor.location?.mapAddress,
    vendor.location?.area || vendor.area,
    cityStr,
    vendor.pincode || vendor.location?.pincode,
    'Chhattisgarh, India',
  ].filter(Boolean).join(', ');

  return `https://www.google.com/maps?q=${encodeURIComponent(addressQuery)}`;
}

export default function AdminPortalPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#F8F4EE',
            color: '#722F37',
            fontFamily: 'var(--font-primary), "Plus Jakarta Sans", sans-serif',
            fontWeight: 600,
          }}
        >
          Loading PlanZoo Admin Portal...
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
