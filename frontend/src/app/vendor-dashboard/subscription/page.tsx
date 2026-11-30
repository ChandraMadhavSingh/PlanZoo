'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import PlanZooLogo from '@/components/PlanZooLogo';
import {
  ArrowLeft,
  Calendar,
  Sparkles,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Star,
  X,
  CreditCard,
  QrCode,
  Building2,
  ShieldCheck,
  Check,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { Vendor } from '@/lib/types';
import { api } from '@/lib/api';

type DurationTab = 'monthly' | '6months' | 'yearly';

interface TierPlanConfig {
  id: 'starter' | 'growth' | 'premium';
  name: string;
  isPopular?: boolean;
  subtitle: string;
  monthlyPrice: number;
  sixMonthDiscountPercent?: number;
  sixMonthPrice: number;
  yearlyDiscountPercent?: number;
  yearlyPrice: number;
  features: string[];
}

const TIER_PLANS: TierPlanConfig[] = [
  {
    id: 'starter',
    name: 'Starter',
    subtitle: 'For individual and small vendors.',
    monthlyPrice: 699,
    sixMonthPrice: 3774, // ~629/mo (10% off)
    yearlyPrice: 6710,   // ~559/mo (20% off)
    features: [
      'One service listing with 1 sub-service',
      'Business profile',
      'Up to 5 service photos',
      'Contact enquiry visibility',
      'Basic listing visibility',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    isPopular: true,
    subtitle: 'For growing businesses.',
    monthlyPrice: 999,
    sixMonthPrice: 5399, // exactly 5399 (effective 899/mo)
    yearlyPrice: 9599,   // exactly 9599 (effective 799/mo)
    features: [
      'Up to 3 service listings with 3 sub-services',
      'Up to 15 photos',
      'Priority placement over Starter',
      'Enquiry and profile-view statistics',
      'Verified vendor badge (after verification)',
      'Customer reviews and ratings',
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    subtitle: 'For established businesses.',
    monthlyPrice: 1499,
    sixMonthPrice: 8094, // ~1349/mo (10% off)
    yearlyPrice: 14390,  // ~1199/mo (20% off)
    features: [
      'Up to 10 service listings with 10 sub-services',
      'Up to 30 photos',
      'Featured placement',
      'Higher search visibility',
      'Enquiry and performance analytics',
      'Premium vendor badge (subscription tier, not a verification badge)',
      'Promotional offers and profile highlights',
    ],
  },
];

function SubscriptionPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vendorIdFromQuery = searchParams.get('vendorId');

  const [vendorsList, setVendorsList] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>(vendorIdFromQuery || '');
  const [tierPlans, setTierPlans] = useState<TierPlanConfig[]>(TIER_PLANS);
  const [activeDuration, setActiveDuration] = useState<DurationTab>('monthly');
  const [isLoading, setIsLoading] = useState(true);

  // Payment Option Modal State
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<{
    tier: TierPlanConfig;
    duration: DurationTab;
    amount: number;
    planLabel: string;
    displayPerMonth: string;
    subNote: string;
  } | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Success Confirmation State
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [showActivePlanAlertModal, setShowActivePlanAlertModal] = useState(false);
  const [successDetails, setSuccessDetails] = useState<{
    vendorName: string;
    vendorId: string;
    planLabel: string;
    expiresAt: string;
    amountPaid: number;
  } | null>(null);

  // Load vendor data & subscription plans from database
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const storedUser = typeof window !== 'undefined' ? localStorage.getItem('planzoo_vendor_user') : null;
        let currentUser: any = null;
        if (storedUser) {
          try {
            currentUser = JSON.parse(storedUser);
          } catch { }
        }

        const [allVendors, dbPlans] = await Promise.all([
          api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]),
          api.getSubscriptionPlans().catch(() => [] as any[]),
        ]);
        if (!isMounted) return;

        if (Array.isArray(dbPlans) && dbPlans.length > 0) {
          setTierPlans(dbPlans as any);
        }

        // Only listings owned by this account.
        const filtered = allVendors.filter((v) => Boolean(currentUser?.id) && v.ownerUserId === currentUser.id);

        setVendorsList(filtered);

        if (vendorIdFromQuery && filtered.some((v) => v.id === vendorIdFromQuery)) {
          setSelectedVendorId(vendorIdFromQuery);
        } else if (filtered.length > 0) {
          setSelectedVendorId(filtered[0].id);
        }
      } catch (err) {
        console.error('Error loading vendors for subscription:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [vendorIdFromQuery]);

  const currentVendor = vendorsList.find((v) => v.id === selectedVendorId) || vendorsList[0];

  // Check if current vendor has an active, unexpired subscription
  const isCurrentPlanActive = Boolean(
    currentVendor?.subscriptionExpiresAt &&
    new Date(currentVendor.subscriptionExpiresAt).getTime() > Date.now() &&
    currentVendor?.subscriptionStatus === 'active'
  );

  const activeExpiryDateObj = currentVendor?.subscriptionExpiresAt
    ? new Date(currentVendor.subscriptionExpiresAt)
    : null;

  const activeExpiryFormatted = activeExpiryDateObj
    ? activeExpiryDateObj.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    : '';

  const daysRemaining = activeExpiryDateObj
    ? Math.max(0, Math.ceil((activeExpiryDateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  const getActivePlanDisplayName = () => {
    if (!currentVendor?.subscriptionPlan) return 'Active Plan';
    const raw = currentVendor.subscriptionPlan.toLowerCase();
    let tier = 'Growth';
    if (raw.includes('starter')) tier = 'Starter';
    else if (raw.includes('premium')) tier = 'Premium';

    let dur = 'Monthly';
    if (raw.includes('yearly') || raw.includes('year')) dur = 'Yearly';
    else if (raw.includes('6month')) dur = '6 Months';

    return `${tier} (${dur} Plan)`;
  };

  // Clicking on ANY card/tab opens the Payment Option directly
  const handleCardClick = (tier: TierPlanConfig) => {
    if (!currentVendor || isProcessingPayment) return;

    // Strict validation: Vendor with active unexpired subscription cannot take another plan
    if (isCurrentPlanActive) {
      setShowActivePlanAlertModal(true);
      return;
    }

    let amount = tier.monthlyPrice;
    let displayPerMonth = `₹${tier.monthlyPrice.toLocaleString('en-IN')}`;
    let subNote = 'Billed monthly';

    if (activeDuration === '6months') {
      amount = tier.sixMonthPrice;
      const effectivePerMonth = Math.round(tier.sixMonthPrice / 6);
      const disc = tier.sixMonthDiscountPercent ?? 10;
      displayPerMonth = `₹${effectivePerMonth.toLocaleString('en-IN')}`;
      subNote = `Billed ₹${tier.sixMonthPrice.toLocaleString('en-IN')} for 6 months (Save ${disc}%)`;
    } else if (activeDuration === 'yearly') {
      amount = tier.yearlyPrice;
      const effectivePerMonth = Math.round(tier.yearlyPrice / 12);
      const disc = tier.yearlyDiscountPercent ?? 20;
      displayPerMonth = `₹${effectivePerMonth.toLocaleString('en-IN')}`;
      subNote = `Billed ₹${tier.yearlyPrice.toLocaleString('en-IN')} annually (Save ${disc}%)`;
    }

    const durationLabel =
      activeDuration === 'monthly'
        ? 'Monthly'
        : activeDuration === '6months'
          ? '6 Months'
          : 'Yearly';

    setSelectedPlanForPayment({
      tier,
      duration: activeDuration,
      amount,
      planLabel: `${durationLabel} ${tier.name} Plan`,
      displayPerMonth,
      subNote,
    });
  };

  if (isLoading) {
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
        <RefreshCw size={28} className="animate-spin" />
        <span style={{ fontSize: '15px', fontWeight: 700, color: '#722F37' }}>Loading subscription plans...</span>
      </div>
    );
  }

  return (
    <div
      className="vendor-sub-root"
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF6F0',
        color: '#252C35',
        fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Top Header Bar */}
      <header
        className="vendor-sub-header"
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: '1.5px solid #E8E0D5',
          padding: '16px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
        }}
      >
        <button
          type="button"
          onClick={() => router.push('/vendor-dashboard')}
          className="vendor-sub-header-back"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#FAF6F0',
            border: '1.5px solid #E8E0D5',
            borderRadius: '10px',
            padding: '8px 18px',
            fontSize: '13px',
            fontWeight: 700,
            color: '#722F37',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#722F37';
            e.currentTarget.style.borderColor = '#722F37';
            e.currentTarget.style.color = '#FFFFFF';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#FAF6F0';
            e.currentTarget.style.borderColor = '#E8E0D5';
            e.currentTarget.style.color = '#722F37';
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </button>

        <div className="vendor-sub-header-logo-wrap" style={{ display: 'flex', alignItems: 'center' }}>
          <Link
            href="/vendor-dashboard"
            style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
            title="PlanZoo — Your Party Our Operation"
          >
            <PlanZooLogo size="sm" variant="theme" showTagline={true} badge="VENDOR STUDIO" />
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main
        className="vendor-sub-main"
        style={{
          flex: 1,
          maxWidth: '1240px',
          width: '100%',
          margin: '0 auto',
          padding: '40px 24px 80px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        {paymentSuccess && successDetails ? (
          /* Success Screen */
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '2px solid #E8E0D5',
              padding: '48px 36px',
              maxWidth: '640px',
              width: '100%',
              boxShadow: '0 20px 50px rgba(0,0,0,0.06)',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '20px',
              marginTop: '40px',
            }}
          >
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '50%',
                backgroundColor: '#D1FAE5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 10px 30px rgba(5, 150, 105, 0.25)',
              }}
            >
              <CheckCircle2 size={52} strokeWidth={2.5} />
            </div>

            <div>
              <span
                style={{
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  padding: '5px 16px',
                  borderRadius: '999px',
                  fontSize: '12px',
                  fontWeight: 900,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  letterSpacing: '0.04em',
                  marginBottom: '12px',
                }}
              >
                SERVICE IS NOW LIVE
              </span>
              <h2
                style={{
                  fontSize: '30px',
                  fontWeight: 900,
                  color: '#252C35',
                  margin: '8px 0',
                }}
              >
                {successDetails.planLabel} Activated!
              </h2>
              <p
                style={{
                  fontSize: '15px',
                  color: '#5A6573',
                  maxWidth: '480px',
                  lineHeight: 1.5,
                  margin: '0 auto',
                }}
              >
                <strong style={{ color: '#252C35' }}>{successDetails.vendorName}</strong> is now live on the PlanZoo
                Customer Portal till <strong style={{ color: '#059669' }}>{successDetails.expiresAt}</strong>.
              </p>
              <div
                style={{
                  marginTop: '12px',
                  fontSize: '15px',
                  color: '#059669',
                  fontWeight: 800,
                }}
              >
                Amount Paid: ₹{successDetails.amountPaid.toLocaleString('en-IN')}
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push('/vendor-dashboard')}
              style={{
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '12px',
                padding: '14px 36px',
                fontSize: '15px',
                fontWeight: 800,
                cursor: 'pointer',
                marginTop: '12px',
                boxShadow: '0 4px 16px rgba(114, 47, 55, 0.35)',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#5c252c';
                e.currentTarget.style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#722F37';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              Return to Vendor Dashboard
            </button>
          </div>
        ) : (
          <div style={{ width: '100%', textAlign: 'center' }}>
            {/* Header info */}
            <div style={{ marginBottom: '32px' }}>
              <h1
                className="vendor-sub-heading"
                style={{
                  fontSize: '32px',
                  fontWeight: 900,
                  color: '#252C35',
                  margin: '0 0 8px',
                  letterSpacing: '-0.5px',
                }}
              >
                Explore Plans from PlanZoo
              </h1>
              {currentVendor && (
                <p
                  className="vendor-sub-service-name"
                  style={{
                    fontSize: '15px',
                    color: '#5A6573',
                    margin: 0,
                  }}
                >
                  Service: <strong style={{ color: '#722F37' }}>{currentVendor.name}</strong>
                  {currentVendor.category && <span> • {currentVendor.category}</span>}
                </p>
              )}
            </div>

            {/* Active Subscription Status Banner when vendor already has an active plan */}
            {isCurrentPlanActive && (
              <div
                className="vendor-sub-active-banner"
                style={{
                  maxWidth: '960px',
                  margin: '0 auto 28px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '18px',
                  border: '2px solid #059669',
                  padding: '20px 24px',
                  textAlign: 'left',
                  boxShadow: '0 8px 30px rgba(5, 150, 105, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '14px',
                      backgroundColor: '#ECFDF5',
                      border: '1.5px solid #A7F3D0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#059669',
                      flexShrink: 0,
                    }}
                  >
                    <ShieldCheck size={26} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '16px', fontWeight: 900, color: '#252C35' }}>
                        Active Subscription in Effect
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 800,
                          backgroundColor: '#ECFDF5',
                          color: '#059669',
                          border: '1px solid #A7F3D0',
                          padding: '2px 8px',
                          borderRadius: '999px',
                        }}
                      >
                        ● Active & Live
                      </span>
                    </div>
                    <div style={{ fontSize: '13.5px', color: '#5A6573', marginTop: '3px' }}>
                      Current Plan:{' '}
                      <strong style={{ color: '#722F37' }}>{getActivePlanDisplayName()}</strong> • Valid till:{' '}
                      <strong style={{ color: '#252C35' }}>{activeExpiryFormatted}</strong>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Top 3 Rectangular Tabs in a 3 Grid (Breadth > Length) */}
            <div
              className="vendor-sub-duration-tabs"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '16px',
                width: '100%',
                maxWidth: '960px',
                margin: '0 auto 36px',
              }}
            >
              {(() => {
                const popularPlan = tierPlans.find((p) => p.isPopular) || tierPlans[1] || tierPlans[0];
                const dynamicDurationTabs: { key: DurationTab; label: string; discountBadge?: string; priceHint?: string }[] = [
                  { key: 'monthly', label: 'Monthly', priceHint: 'Standard Billing' },
                  {
                    key: '6months',
                    label: '6 Months',
                    discountBadge: `Save ${popularPlan?.sixMonthDiscountPercent || 10}%`,
                    priceHint: `${popularPlan?.name || 'Growth'} ₹${popularPlan?.sixMonthPrice?.toLocaleString('en-IN') || '5,399'}`,
                  },
                  {
                    key: 'yearly',
                    label: 'Annual',
                    discountBadge: `Save ${popularPlan?.yearlyDiscountPercent || 20}%`,
                    priceHint: `${popularPlan?.name || 'Growth'} ₹${popularPlan?.yearlyPrice?.toLocaleString('en-IN') || '9,599'}`,
                  },
                ];

                return dynamicDurationTabs.map((tab) => {
                  const isActive = activeDuration === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveDuration(tab.key)}
                      className={`vendor-sub-duration-btn ${isActive ? 'active' : 'inactive'}`}
                      style={{
                        width: '100%',
                        minHeight: '88px',
                        padding: '16px 20px',
                        backgroundColor: isActive ? '#722F37' : '#FFFFFF',
                        border: isActive ? '2px solid #722F37' : '1.5px solid #E8E0D5',
                        borderRadius: '16px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '4px',
                        transition: 'all 0.2s ease',
                        position: 'relative',
                        boxShadow: isActive ? '0 8px 24px rgba(114, 47, 55, 0.25)' : '0 4px 14px rgba(0,0,0,0.03)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = '#722F37';
                          e.currentTarget.style.backgroundColor = '#FAF6F0';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) {
                          e.currentTarget.style.borderColor = '#E8E0D5';
                          e.currentTarget.style.backgroundColor = '#FFFFFF';
                        }
                      }}
                    >
                      <span
                        className="duration-label"
                        style={{
                          fontSize: '18px',
                          fontWeight: 800,
                          color: isActive ? '#FFFFFF' : '#252C35',
                          letterSpacing: '-0.3px',
                        }}
                      >
                        {tab.label}
                      </span>

                      {tab.discountBadge && (
                        <span
                          className="duration-discount"
                          style={{
                            position: 'absolute',
                            top: '-10px',
                            right: '16px',
                            backgroundColor: '#059669',
                            color: '#FFFFFF',
                            fontSize: '10.5px',
                            fontWeight: 900,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.3)',
                          }}
                        >
                          {tab.discountBadge}
                        </span>
                      )}

                      {tab.priceHint && (
                        <span
                          className="desktop-only"
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 800,
                            color: isActive ? '#F5EFE6' : '#5A6573',
                          }}
                        >
                          {tab.priceHint}
                        </span>
                      )}
                    </button>
                  );
                });
              })()}
            </div>

            {/* Sub-header instruction */}
            <p
              className="vendor-sub-hint-text desktop-only"
              style={{
                fontSize: '14px',
                color: '#722F37',
                fontWeight: 700,
                margin: '0 0 24px',
              }}
            >
              ✦ Click on any plan card to see how to activate it
            </p>

            {/* 3 Rectangular Format in 3 Grid (Starter, Growth, Premium) */}
            <div
              className="vendor-sub-plans-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: '24px',
                width: '100%',
                maxWidth: '1200px',
                margin: '0 auto',
                alignItems: 'stretch',
              }}
            >
              {tierPlans.map((plan) => {
                const isPopular = plan.isPopular;
                const isThisActivePlan =
                  isCurrentPlanActive &&
                  Boolean(
                    currentVendor?.subscriptionPlan &&
                    currentVendor.subscriptionPlan.toLowerCase().includes(plan.id)
                  );

                // Price display based on active duration
                let displayPrice = `₹${plan.monthlyPrice.toLocaleString('en-IN')}`;
                let billingCycle = '/ month';
                let subBillingNote = 'Billed monthly';
                let totalAmount = plan.monthlyPrice;

                if (activeDuration === '6months') {
                  const effectivePerMonth = Math.round(plan.sixMonthPrice / 6);
                  displayPrice = `₹${effectivePerMonth.toLocaleString('en-IN')}`;
                  billingCycle = '/ month';
                  subBillingNote = `Billed ₹${plan.sixMonthPrice.toLocaleString('en-IN')} for 6 months`;
                  totalAmount = plan.sixMonthPrice;
                } else if (activeDuration === 'yearly') {
                  const effectivePerMonth = Math.round(plan.yearlyPrice / 12);
                  displayPrice = `₹${effectivePerMonth.toLocaleString('en-IN')}`;
                  billingCycle = '/ month';
                  subBillingNote = `Billed ₹${plan.yearlyPrice.toLocaleString('en-IN')} annually`;
                  totalAmount = plan.yearlyPrice;
                }

                return (
                  <div
                    key={plan.id}
                    onClick={() => handleCardClick(plan)}
                    className={`vendor-sub-plan-card ${isThisActivePlan ? 'active-plan' : isPopular ? 'popular' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: isThisActivePlan
                        ? '2.5px solid #059669'
                        : isCurrentPlanActive
                          ? '1.5px solid #E5E7EB'
                          : isPopular
                            ? '2.5px solid #722F37'
                            : '1.5px solid #E8E0D5',
                      opacity: isCurrentPlanActive && !isThisActivePlan ? 0.8 : 1,
                      borderRadius: '20px',
                      padding: '28px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      textAlign: 'left',
                      position: 'relative',
                      boxShadow: isThisActivePlan
                        ? '0 16px 40px rgba(5, 150, 105, 0.14), 0 4px 16px rgba(0,0,0,0.04)'
                        : isPopular && !isCurrentPlanActive
                          ? '0 16px 40px rgba(114, 47, 55, 0.14), 0 4px 16px rgba(0,0,0,0.04)'
                          : '0 10px 30px rgba(0, 0, 0, 0.04)',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                      cursor: isCurrentPlanActive && !isThisActivePlan ? 'not-allowed' : 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      if (!isCurrentPlanActive) {
                        e.currentTarget.style.transform = 'translateY(-4px)';
                        e.currentTarget.style.boxShadow = isPopular
                          ? '0 24px 50px rgba(114, 47, 55, 0.22)'
                          : '0 20px 45px rgba(0,0,0,0.08)';
                        if (!isPopular) {
                          e.currentTarget.style.borderColor = '#722F37';
                        }
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isCurrentPlanActive) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = isPopular
                          ? '0 16px 40px rgba(114, 47, 55, 0.14), 0 4px 16px rgba(0,0,0,0.04)'
                          : '0 10px 30px rgba(0, 0, 0, 0.04)';
                        if (!isPopular) {
                          e.currentTarget.style.borderColor = '#E8E0D5';
                        }
                      }
                    }}
                  >
                    {/* Header Row: Title & Most Popular / Active Badge */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '6px',
                      }}
                    >
                      <h3
                        className="vendor-sub-plan-title"
                        style={{
                          fontSize: '22px',
                          fontWeight: 800,
                          color: '#252C35',
                          margin: 0,
                          letterSpacing: '-0.3px',
                        }}
                      >
                        {plan.name}
                      </h3>

                      {isThisActivePlan ? (
                        <div
                          style={{
                            background: 'linear-gradient(135deg, #059669 0%, #10B981 100%)',
                            color: '#FFFFFF',
                            fontSize: '11px',
                            fontWeight: 900,
                            padding: '4px 12px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 8px rgba(5, 150, 105, 0.3)',
                          }}
                        >
                          <ShieldCheck size={12} />
                          <span>ACTIVE PLAN</span>
                        </div>
                      ) : isCurrentPlanActive ? (
                        <div
                          style={{
                            backgroundColor: '#F3F4F6',
                            color: '#6B7280',
                            border: '1px solid #D1D5DB',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '3px 10px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Lock size={12} />
                          <span>LOCKED</span>
                        </div>
                      ) : isPopular ? (
                        <div
                          className="vendor-sub-popular-badge"
                          style={{
                            background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                            color: '#FFFFFF',
                            fontSize: '11.5px',
                            fontWeight: 800,
                            padding: '4px 12px',
                            borderRadius: '999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            boxShadow: '0 2px 8px rgba(114, 47, 55, 0.3)',
                          }}
                        >
                          <Star size={12} fill="#FFFFFF" />
                          <span>Most popular</span>
                        </div>
                      ) : null}
                    </div>

                    {/* Subtitle */}
                    <p
                      className="vendor-sub-plan-subtitle"
                      style={{
                        fontSize: '13.5px',
                        color: '#5A6573',
                        margin: '0 0 16px',
                        lineHeight: 1.4,
                      }}
                    >
                      {plan.subtitle}
                    </p>

                    {/* Price Row */}
                    <div className="vendor-sub-price-row" style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '8px' }}>
                      <span
                        className="vendor-sub-price-num"
                        style={{
                          fontSize: '32px',
                          fontWeight: 900,
                          color: '#059669',
                          letterSpacing: '-0.5px',
                        }}
                      >
                        {displayPrice}
                      </span>
                      <span className="vendor-sub-price-cycle" style={{ fontSize: '15px', color: '#5A6573', fontWeight: 600 }}>{billingCycle}</span>
                    </div>

                    {/* Billed amount displayed prominently in BOLD */}
                    {subBillingNote && (
                      <div
                        className="vendor-sub-billing-note"
                        style={{
                          fontSize: '13.5px',
                          color: '#059669',
                          fontWeight: 900,
                          backgroundColor: '#ECFDF5',
                          border: '1.5px solid #A7F3D0',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          marginBottom: '14px',
                          width: 'fit-content',
                          letterSpacing: '-0.2px',
                        }}
                      >
                        <span style={{ fontWeight: 900 }}>{subBillingNote}</span>
                      </div>
                    )}

                    {/* Full-width Action Pill Button (Google One format) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCardClick(plan);
                      }}
                      className={`vendor-sub-action-btn ${isThisActivePlan ? 'active-btn' : ''}`}
                      style={{
                        width: '100%',
                        padding: '12px 20px',
                        borderRadius: '9999px',
                        backgroundColor: isThisActivePlan ? '#059669' : '#722F37',
                        color: '#FFFFFF',
                        fontSize: '15px',
                        fontWeight: 700,
                        border: 'none',
                        cursor: isCurrentPlanActive && !isThisActivePlan ? 'not-allowed' : 'pointer',
                        textAlign: 'center',
                        marginBottom: '16px',
                        marginTop: '4px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {isThisActivePlan ? (
                        <>
                          <CheckCircle2 size={16} />
                          <span>Active Plan</span>
                        </>
                      ) : isCurrentPlanActive ? (
                        <>
                          <Lock size={15} />
                          <span>Locked</span>
                        </>
                      ) : (
                        <span>Get started</span>
                      )}
                    </button>

                    {/* Divider */}
                    <div
                      className="desktop-only"
                      style={{
                        height: '1px',
                        backgroundColor: '#E8E0D5',
                        marginBottom: '20px',
                      }}
                    />

                    {/* Features List */}
                    <ul
                      className="vendor-sub-features-list"
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        flex: 1,
                      }}
                    >
                      {plan.features.map((feature, idx) => (
                        <li
                          key={idx}
                          className="vendor-sub-feature-item"
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            fontSize: '13.5px',
                            color: '#252C35',
                            lineHeight: 1.45,
                          }}
                        >
                          <Check
                            size={15}
                            color="#722F37"
                            strokeWidth={2.5}
                            style={{
                              marginTop: '2px',
                              flexShrink: 0,
                            }}
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Bottom Status / Action Indicator */}
                    {isCurrentPlanActive && (
                      <div
                        className="desktop-only"
                        style={{
                          marginTop: '22px',
                          padding: '11px 14px',
                          borderRadius: '12px',
                          backgroundColor: isThisActivePlan ? '#ECFDF5' : '#F9FAFB',
                          border: isThisActivePlan ? '1.5px solid #A7F3D0' : '1.5px solid #E5E7EB',
                          color: isThisActivePlan ? '#059669' : '#6B7280',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          textAlign: 'center',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                        }}
                      >
                        {isThisActivePlan ? (
                          <>
                            <CheckCircle2 size={16} />
                            <span>Active Plan (Valid till {activeExpiryFormatted})</span>
                          </>
                        ) : (
                          <>
                            <Lock size={15} />
                            <span>Locked until {activeExpiryFormatted}</span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PAYMENT OPTIONS MODAL (Opens immediately upon clicking any plan card) */}
        {selectedPlanForPayment && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(37, 44, 53, 0.65)',
              backdropFilter: 'blur(6px)',
              zIndex: 9999,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
            }}
            onClick={() => setSelectedPlanForPayment(null)}
          >
            <div
              className="vendor-sub-payment-modal"
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                border: '2px solid #E8E0D5',
                width: '100%',
                maxWidth: '600px',
                boxShadow: '0 25px 60px rgba(0,0,0,0.2)',
                overflow: 'hidden',
                animation: 'fadeIn 0.2s ease',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: '20px 28px',
                  borderBottom: '1.5px solid #E8E0D5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#FAF6F0',
                }}
              >
                <div>
                  <h3
                    style={{
                      fontSize: '20px',
                      fontWeight: 900,
                      color: '#722F37',
                      margin: 0,
                    }}
                  >
                    Activate Plan
                  </h3>
                  <p style={{ fontSize: '13px', color: '#5A6573', margin: '2px 0 0' }}>
                    Publishing: <strong>{currentVendor.name}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPlanForPayment(null)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#5A6573',
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                  }}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Order Summary Strip */}
              <div
                style={{
                  padding: '20px 28px',
                  backgroundColor: '#FFFFFF',
                  borderBottom: '1.5px solid #E8E0D5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <div style={{ fontSize: '17px', fontWeight: 900, color: '#252C35' }}>
                    {selectedPlanForPayment.planLabel}
                  </div>
                  <div style={{ fontSize: '13px', color: '#059669', fontWeight: 800, marginTop: '2px' }}>
                    {selectedPlanForPayment.subNote}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: '#5A6573', fontWeight: 700 }}>Total Payable</div>
                  <div style={{ fontSize: '26px', fontWeight: 900, color: '#722F37' }}>
                    ₹{selectedPlanForPayment.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Manual activation: no payment gateway is connected yet */}
              <div style={{ padding: '24px 28px' }}>
                <div
                  style={{
                    backgroundColor: '#FAF6F0',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '14px',
                    padding: '16px',
                    marginBottom: '20px',
                    fontSize: '14px',
                    lineHeight: 1.6,
                    color: '#252C35',
                  }}
                >
                  <strong>Online payment is not available yet.</strong>
                  <br />
                  To activate this plan, raise a ticket with your service name and the plan you chose. The PlanZoo team will
                  share payment details and activate the plan after receiving your fee.
                </div>
                <a
                  href="/vendor-dashboard?tab=raise-ticket"
                  style={{
                    display: 'block',
                    width: '100%',
                    padding: '16px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    borderRadius: '14px',
                    fontSize: '16px',
                    fontWeight: 900,
                    textAlign: 'center',
                    textDecoration: 'none',
                  }}
                >
                  Raise a ticket to activate
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Active Plan Locked Warning Modal */}
        {showActivePlanAlertModal && (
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
            onClick={() => setShowActivePlanAlertModal(false)}
          >
            <div
              className="vendor-sub-payment-modal"
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                maxWidth: '520px',
                width: '100%',
                boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
                border: '2px solid #E8E0D5',
                overflow: 'hidden',
                textAlign: 'left',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  padding: '22px 28px',
                  backgroundColor: '#FAF6F0',
                  borderBottom: '1.5px solid #E8E0D5',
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
                      border: '1px solid #A7F3D0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#059669',
                    }}
                  >
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 900, color: '#252C35', margin: 0 }}>
                      Active Plan In Effect
                    </h3>
                    <p style={{ fontSize: '12px', color: '#5A6573', margin: '2px 0 0' }}>
                      Subscription Plan Policy Protection
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowActivePlanAlertModal(false)}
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

              <div style={{ padding: '24px 28px' }}>
                <div
                  style={{
                    backgroundColor: '#FEF3C7',
                    border: '1.5px solid #FDE68A',
                    borderRadius: '14px',
                    padding: '16px',
                    marginBottom: '20px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                  }}
                >
                  <AlertTriangle size={22} color="#B45309" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#92400E' }}>
                      Cannot Switch or Take Another Plan
                    </div>
                    <p style={{ fontSize: '13px', color: '#78350F', margin: '4px 0 0', lineHeight: 1.5 }}>
                      As per PlanZoo policy, a vendor cannot take or switch to another subscription plan until their current active plan expires.
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: '#FAF6F0',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '14px',
                    padding: '16px 20px',
                    marginBottom: '24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#5A6573' }}>Service Name:</span>
                    <span style={{ fontSize: '14px', fontWeight: 800, color: '#252C35' }}>{currentVendor?.name}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E8E0D5', paddingTop: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#5A6573' }}>Current Active Plan:</span>
                    <span style={{ fontSize: '14px', fontWeight: 900, color: '#722F37' }}>{getActivePlanDisplayName()}</span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E8E0D5', paddingTop: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#5A6573' }}>Plan Valid Till:</span>
                    <span style={{ fontSize: '14px', fontWeight: 900, color: '#059669' }}>
                      {activeExpiryFormatted}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E8E0D5', paddingTop: '8px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: '#5A6573' }}>New Plan Selection:</span>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#5A6573' }}>Unlocks automatically on {activeExpiryFormatted}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowActivePlanAlertModal(false)}
                  style={{
                    width: '100%',
                    padding: '14px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                  }}
                >
                  Understood & Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function VendorSubscriptionPage() {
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
          Loading subscription plans...
        </div>
      }
    >
      <SubscriptionPageContent />
    </Suspense>
  );
}
