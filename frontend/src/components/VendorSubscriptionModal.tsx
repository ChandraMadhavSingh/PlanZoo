'use client';

import React, { useState } from 'react';
import PlanZooLogo from '@/components/PlanZooLogo';
import {
  X,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  ArrowLeft,
  Star,
  QrCode,
  CreditCard,
  Building2,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { Vendor } from '@/lib/types';
import { api } from '@/lib/api';

interface VendorSubscriptionModalProps {
  vendor: Vendor;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedVendor: Vendor) => void;
}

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
    sixMonthPrice: 3774,
    yearlyPrice: 6710,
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
    sixMonthPrice: 5399,
    yearlyPrice: 9599,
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
    sixMonthPrice: 8094,
    yearlyPrice: 14390,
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

export default function VendorSubscriptionModal({
  vendor,
  isOpen,
  onClose,
  onSuccess,
}: VendorSubscriptionModalProps) {
  const [tierPlans, setTierPlans] = useState<TierPlanConfig[]>(TIER_PLANS);
  const [activeDuration, setActiveDuration] = useState<DurationTab>('monthly');

  // Payment Option Modal State
  const [selectedPlanForPayment, setSelectedPlanForPayment] = useState<{
    tier: TierPlanConfig;
    duration: DurationTab;
    amount: number;
    planLabel: string;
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
  const [successDetails, setSuccessDetails] = useState<{
    vendorName: string;
    planLabel: string;
    expiresAt: string;
    amountPaid: number;
  } | null>(null);

  React.useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const dbPlans = await api.getSubscriptionPlans().catch(() => []);
        if (isMounted && Array.isArray(dbPlans) && dbPlans.length > 0) {
          setTierPlans(dbPlans as any);
        }
      } catch (err) {
        console.error('Failed to load subscription plans:', err);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const isCurrentPlanActive = Boolean(
    vendor?.subscriptionExpiresAt &&
      new Date(vendor.subscriptionExpiresAt).getTime() > Date.now() &&
      vendor?.subscriptionStatus === 'active'
  );

  const activeExpiryFormatted = vendor?.subscriptionExpiresAt
    ? new Date(vendor.subscriptionExpiresAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '';

  const daysRemaining = vendor?.subscriptionExpiresAt
    ? Math.max(0, Math.ceil((new Date(vendor.subscriptionExpiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 0;

  if (!isOpen) return null;

  // Clicking on ANY card/tab opens the Payment Option directly
  const handleCardClick = (tier: TierPlanConfig) => {
    if (isProcessingPayment) return;

    if (isCurrentPlanActive) {
      alert(
        `Active Plan in Effect!\n\nYour service "${vendor.name}" is already subscribed and active until ${activeExpiryFormatted}.\n\nAs per PlanZoo policy, you cannot take or switch to another subscription plan until your current plan expires.`
      );
      return;
    }

    let amount = tier.monthlyPrice;
    let subNote = 'Billed monthly';

    if (activeDuration === '6months') {
      amount = tier.sixMonthPrice;
      const disc = tier.sixMonthDiscountPercent ?? 10;
      subNote = `Billed ₹${tier.sixMonthPrice.toLocaleString('en-IN')} for 6 months (Save ${disc}%)`;
    } else if (activeDuration === 'yearly') {
      amount = tier.yearlyPrice;
      const disc = tier.yearlyDiscountPercent ?? 20;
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
      subNote,
    });
  };

  const handleExecutePayment = async () => {
    if (!selectedPlanForPayment || isProcessingPayment) return;

    if (isCurrentPlanActive) {
      alert(
        `Active Plan in Effect!\n\nYour subscription is active until ${activeExpiryFormatted}. Cannot subscribe to another plan until it expires.`
      );
      setSelectedPlanForPayment(null);
      return;
    }

    setIsProcessingPayment(true);

    try {
      await new Promise((r) => setTimeout(r, 600));

      const { tier, duration, amount, planLabel } = selectedPlanForPayment;

      const now = new Date();
      const computedExpiry = new Date(now);
      if (duration === 'monthly') {
        computedExpiry.setMonth(computedExpiry.getMonth() + 1);
      } else if (duration === '6months') {
        computedExpiry.setMonth(computedExpiry.getMonth() + 6);
      } else if (duration === 'yearly') {
        computedExpiry.setFullYear(computedExpiry.getFullYear() + 1);
      }

      const res = await api.subscribeVendor(vendor.id, {
        planDuration: duration,
        amount,
        tier: tier.id,
        paymentMethod: paymentMethod.toUpperCase(),
      });

      const updated = res.vendor || {
        ...vendor,
        isLive: true,
        subscriptionPlan: `${duration}_${tier.id}` as any,
        subscriptionStatus: 'active',
        subscriptionAmount: amount,
        subscriptionExpiresAt: computedExpiry.toISOString(),
      };

      setSuccessDetails({
        vendorName: vendor.name,
        planLabel,
        amountPaid: amount,
        expiresAt: computedExpiry.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      });

      setSelectedPlanForPayment(null);
      setPaymentSuccess(true);
      onSuccess(updated);
    } catch (err: any) {
      console.error('Subscription activation failed:', err);
      alert(err.message || 'Failed to activate plan. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div
      className="vendor-sub-root"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        backgroundColor: '#FAF6F0',
        zIndex: 99999,
        overflowY: 'auto',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'var(--font-sans)',
        color: '#252C35',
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
          onClick={onClose}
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
          <div
            style={{ display: 'flex', alignItems: 'center' }}
            title="PlanZoo — Your Party Our Operation"
          >
            <PlanZooLogo size="sm" variant="theme" showTagline={true} badge="VENDOR STUDIO" />
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="vendor-sub-header-close"
          style={{
            backgroundColor: '#FAF6F0',
            border: '1px solid #E8E0D5',
            color: '#722F37',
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
                  fontWeight: 600,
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
                  fontSize: 'clamp(20px, 2vw, 24px)',
                  fontWeight: 600,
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
                  fontWeight: 600,
                }}
              >
                Amount Paid: ₹{successDetails.amountPaid.toLocaleString('en-IN')}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              style={{
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '12px',
                padding: '14px 36px',
                fontSize: '15px',
                fontWeight: 600,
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
            <div style={{ marginBottom: '32px' }}>
              <h1
                className="vendor-sub-heading"
                style={{
                  fontSize: 'clamp(22px, 2.2vw, 28px)',
                  fontWeight: 600,
                  color: '#252C35',
                  margin: '0 0 8px',
                  letterSpacing: '-0.015em',
                }}
              >
                Explore Plans from PlanZoo
              </h1>
              <p
                className="vendor-sub-service-name"
                style={{
                  fontSize: '15px',
                  color: '#5A6573',
                  margin: 0,
                }}
              >
                Service: <strong style={{ color: '#722F37' }}>{vendor.name}</strong>
                {vendor.category && <span> • {vendor.category}</span>}
              </p>
            </div>

            {/* Active Subscription Warning Banner */}
            {isCurrentPlanActive && (
              <div
                className="vendor-sub-active-banner"
                style={{
                  maxWidth: '960px',
                  margin: '0 auto 28px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '2px solid #059669',
                  padding: '16px 20px',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                        Active Subscription in Effect
                      </span>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          backgroundColor: '#ECFDF5',
                          color: '#059669',
                          border: '1px solid #A7F3D0',
                          padding: '2px 8px',
                          borderRadius: '999px',
                        }}
                      >
                        ● Active
                      </span>
                    </div>
                    <div style={{ fontSize: '13px', color: '#5A6573', marginTop: '2px' }}>
                      Valid until: <strong style={{ color: '#252C35' }}>{activeExpiryFormatted}</strong>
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
                  { key: 'monthly', label: 'Monthly Plan', priceHint: 'Standard Billing' },
                  {
                    key: '6months',
                    label: '6 Month Plan',
                    discountBadge: `Save ${popularPlan?.sixMonthDiscountPercent ?? 10}%`,
                    priceHint: popularPlan ? `${popularPlan.name} ₹${Number(popularPlan.sixMonthPrice || 0).toLocaleString('en-IN')}` : undefined,
                  },
                  {
                    key: 'yearly',
                    label: 'Yearly Plan',
                    discountBadge: `Save ${popularPlan?.yearlyDiscountPercent ?? 20}%`,
                    priceHint: popularPlan ? `${popularPlan.name} ₹${Number(popularPlan.yearlyPrice || 0).toLocaleString('en-IN')}` : undefined,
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
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            boxShadow: '0 2px 6px rgba(5, 150, 105, 0.3)',
                          }}
                        >
                          {tab.discountBadge}
                        </span>
                      )}

                      <span
                        className="duration-label"
                        style={{
                          fontSize: '18px',
                          fontWeight: 600,
                          color: isActive ? '#FFFFFF' : '#252C35',
                          letterSpacing: '-0.3px',
                        }}
                      >
                        {tab.label}
                      </span>

                      {tab.priceHint && (
                        <span
                          className="desktop-only"
                          style={{
                            fontSize: '12.5px',
                            fontWeight: 600,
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

            <p
              className="vendor-sub-hint-text desktop-only"
              style={{ fontSize: '14px', color: '#722F37', fontWeight: 700, margin: '0 0 24px' }}
            >
              ✦ Click on any plan card to proceed to Payment Options & Go Live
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
                    className={`vendor-sub-plan-card ${isPopular ? 'popular' : ''}`}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: isPopular ? '2.5px solid #722F37' : '1.5px solid #E8E0D5',
                      borderRadius: '20px',
                      padding: '28px 24px',
                      display: 'flex',
                      flexDirection: 'column',
                      textAlign: 'left',
                      position: 'relative',
                      boxShadow: isPopular
                        ? '0 16px 40px rgba(114, 47, 55, 0.14), 0 4px 16px rgba(0,0,0,0.04)'
                        : '0 10px 30px rgba(0, 0, 0, 0.04)',
                      transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-4px)';
                      e.currentTarget.style.boxShadow = isPopular
                        ? '0 24px 50px rgba(114, 47, 55, 0.22)'
                        : '0 20px 45px rgba(0,0,0,0.08)';
                      if (!isPopular) {
                        e.currentTarget.style.borderColor = '#722F37';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'translateY(0)';
                      e.currentTarget.style.boxShadow = isPopular
                        ? '0 16px 40px rgba(114, 47, 55, 0.14), 0 4px 16px rgba(0,0,0,0.04)'
                        : '0 10px 30px rgba(0, 0, 0, 0.04)';
                      if (!isPopular) {
                        e.currentTarget.style.borderColor = '#E8E0D5';
                      }
                    }}
                  >
                    {/* Header Row: Title & Most Popular Badge */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: '10px',
                      }}
                    >
                      <h3
                        className="vendor-sub-plan-title"
                        style={{
                          fontSize: '22px',
                          fontWeight: 600,
                          color: '#252C35',
                          margin: 0,
                          letterSpacing: '-0.3px',
                        }}
                      >
                        {plan.name}
                      </h3>

                      {isPopular && (
                        <div
                          className="vendor-sub-popular-badge"
                          style={{
                            background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                            color: '#FFFFFF',
                            fontSize: '11.5px',
                            fontWeight: 600,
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
                      )}
                    </div>

                    {/* Price in Rich Emerald Green */}
                    <div className="vendor-sub-price-row" style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '8px' }}>
                      <span
                        className="vendor-sub-price-num"
                        style={{
                          fontSize: '32px',
                          fontWeight: 600,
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
                          fontWeight: 600,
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
                        <span style={{ fontWeight: 600 }}>{subBillingNote}</span>
                      </div>
                    )}

                    {/* Subtitle */}
                    <p
                      className="vendor-sub-plan-subtitle"
                      style={{
                        fontSize: '13.5px',
                        color: '#5A6573',
                        margin: '0 0 20px',
                        lineHeight: 1.4,
                      }}
                    >
                      {plan.subtitle}
                    </p>

                    {/* Full-width Action Pill Button (Google One format) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCardClick(plan);
                      }}
                      className="vendor-sub-action-btn"
                      style={{
                        width: '100%',
                        padding: '12px 20px',
                        borderRadius: '9999px',
                        backgroundColor: '#722F37',
                        color: '#FFFFFF',
                        fontSize: '15px',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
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
                      <span>Get started</span>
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
              zIndex: 999999,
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
                      fontWeight: 600,
                      color: '#722F37',
                      margin: 0,
                    }}
                  >
                    Select Payment Option
                  </h3>
                  <p style={{ fontSize: '13px', color: '#5A6573', margin: '2px 0 0' }}>
                    Publishing: <strong>{vendor.name}</strong>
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
                  <div style={{ fontSize: '17px', fontWeight: 600, color: '#252C35' }}>
                    {selectedPlanForPayment.planLabel}
                  </div>
                  <div style={{ fontSize: '13px', color: '#059669', fontWeight: 600, marginTop: '2px' }}>
                    {selectedPlanForPayment.subNote}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '12px', color: '#5A6573', fontWeight: 700 }}>Total Payable</div>
                  <div style={{ fontSize: '26px', fontWeight: 600, color: '#722F37' }}>
                    ₹{selectedPlanForPayment.amount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Payment Method Selector Tabs */}
              <div style={{ padding: '24px 28px' }}>
                <div style={{ fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '12px' }}>
                  CHOOSE PAYMENT METHOD:
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '12px',
                    marginBottom: '20px',
                  }}
                >
                  {/* UPI */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: paymentMethod === 'upi' ? '2px solid #722F37' : '1.5px solid #E8E0D5',
                      backgroundColor: paymentMethod === 'upi' ? '#FAF6F0' : '#FFFFFF',
                      color: paymentMethod === 'upi' ? '#722F37' : '#5A6573',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    <QrCode size={20} />
                    <span>UPI / QR</span>
                  </button>

                  {/* Cards */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: paymentMethod === 'card' ? '2px solid #722F37' : '1.5px solid #E8E0D5',
                      backgroundColor: paymentMethod === 'card' ? '#FAF6F0' : '#FFFFFF',
                      color: paymentMethod === 'card' ? '#722F37' : '#5A6573',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    <CreditCard size={20} />
                    <span>Cards</span>
                  </button>

                  {/* Net Banking */}
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('netbanking')}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      border: paymentMethod === 'netbanking' ? '2px solid #722F37' : '1.5px solid #E8E0D5',
                      backgroundColor: paymentMethod === 'netbanking' ? '#FAF6F0' : '#FFFFFF',
                      color: paymentMethod === 'netbanking' ? '#722F37' : '#5A6573',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    <Building2 size={20} />
                    <span>NetBanking</span>
                  </button>
                </div>

                {/* Details by Payment Method */}
                {paymentMethod === 'upi' && (
                  <div
                    style={{
                      backgroundColor: '#FAF6F0',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '14px',
                      padding: '16px',
                      marginBottom: '24px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                    }}
                  >
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E8E0D5',
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#722F37',
                        flexShrink: 0,
                      }}
                    >
                      <QrCode size={28} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: '#252C35' }}>
                        Instant UPI Auto-Verification
                      </div>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@upi"
                        style={{
                          marginTop: '6px',
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #E8E0D5',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#252C35',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div
                    style={{
                      backgroundColor: '#FAF6F0',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '14px',
                      padding: '16px',
                      marginBottom: '24px',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
                      Card Details
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #E8E0D5',
                          fontSize: '13px',
                          fontWeight: 700,
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        style={{
                          width: '90px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1.5px solid #E8E0D5',
                          fontSize: '13px',
                          fontWeight: 700,
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'netbanking' && (
                  <div
                    style={{
                      backgroundColor: '#FAF6F0',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '14px',
                      padding: '16px',
                      marginBottom: '24px',
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
                      Select Bank
                    </div>
                    <select
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid #E8E0D5',
                        fontSize: '13px',
                        fontWeight: 700,
                        backgroundColor: '#FFFFFF',
                      }}
                    >
                      <option value="HDFC Bank">HDFC Bank</option>
                      <option value="State Bank of India">State Bank of India (SBI)</option>
                      <option value="ICICI Bank">ICICI Bank</option>
                      <option value="Axis Bank">Axis Bank</option>
                      <option value="Kotak Mahindra">Kotak Mahindra Bank</option>
                    </select>
                  </div>
                )}

                {/* Final Pay & Go Live Button */}
                <button
                  type="button"
                  onClick={handleExecutePayment}
                  disabled={isProcessingPayment}
                  style={{
                    width: '100%',
                    padding: '16px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '14px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: isProcessingPayment ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '10px',
                    boxShadow: '0 8px 24px rgba(114, 47, 55, 0.35)',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isProcessingPayment) {
                      e.currentTarget.style.backgroundColor = '#5c252c';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isProcessingPayment) {
                      e.currentTarget.style.backgroundColor = '#722F37';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }
                  }}
                >
                  {isProcessingPayment ? (
                    <>
                      <RefreshCw size={18} className="animate-spin" />
                      <span>Verifying Payment & Going Live...</span>
                    </>
                  ) : (
                    <>
                      <span>Pay ₹{selectedPlanForPayment.amount.toLocaleString('en-IN')} & Go Live</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    marginTop: '14px',
                    fontSize: '12px',
                    color: '#059669',
                    fontWeight: 700,
                  }}
                >
                  <ShieldCheck size={16} />
                  <span>256-Bit SSL Secured • Service activates live instantly</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
