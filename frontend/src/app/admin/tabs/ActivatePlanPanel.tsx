'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { SubscriptionPlan, Vendor } from '@/lib/types';

type Duration = 'monthly' | '6months' | 'yearly';

interface ActivatePlanPanelProps {
  plans: SubscriptionPlan[];
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  onActivated: () => void;
}

const priceFor = (plan: SubscriptionPlan, duration: Duration) =>
  duration === 'yearly' ? plan.yearlyPrice : duration === '6months' ? plan.sixMonthPrice : plan.monthlyPrice;

const controlStyle: React.CSSProperties = {
  padding: '9px 12px',
  borderRadius: '8px',
  border: '1.5px solid #E8E0D5',
  backgroundColor: '#FFFFFF',
  fontSize: '13px',
  fontWeight: 700,
  color: '#252C35',
  maxWidth: '100%',
};

// For fees collected outside the site: the admin activates the plan after receiving the money.
export default function ActivatePlanPanel({ plans, showToast, onActivated }: ActivatePlanPanelProps) {
  const [waiting, setWaiting] = useState<Vendor[]>([]);
  const [vendorId, setVendorId] = useState('');
  const [planId, setPlanId] = useState('');
  const [duration, setDuration] = useState<Duration>('monthly');
  const [isSaving, setIsSaving] = useState(false);

  const load = async () => {
    const all = await api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]);
    setWaiting(all.filter((v) => v.verified && v.subscriptionStatus !== 'active'));
  };

  useEffect(() => {
    load();
  }, []);

  const vendor = waiting.find((v) => v.id === vendorId);
  const plan = plans.find((p) => p.id === planId) || plans[0];

  const activate = async () => {
    if (!vendor || !plan) return;
    const amount = priceFor(plan, duration);
    const ok = window.confirm(
      `Have you received ₹${amount.toLocaleString('en-IN')} for "${vendor.name}"? This activates the ${plan.name} plan.`
    );
    if (!ok) return;

    setIsSaving(true);
    try {
      await api.subscribeVendor(vendor.id, { planDuration: duration, tier: plan.id, amount, paymentMethod: 'OFFLINE' });
      showToast(`Plan activated for ${vendor.name}.`, 'success');
      setVendorId('');
      await load();
      onActivated();
    } catch (err: any) {
      showToast(err?.message || 'Could not activate the plan.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#FAF6F0',
        border: '1.5px solid #E8E0D5',
        borderRadius: '14px',
        padding: '16px',
        marginBottom: '20px',
      }}
    >
      <div style={{ fontSize: '15px', fontWeight: 900, color: '#722F37', marginBottom: '4px' }}>
        Activate a plan after receiving payment
      </div>
      <div style={{ fontSize: '13px', color: '#5A6573', marginBottom: '12px' }}>
        Approved services without an active plan: {waiting.length}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
        <select aria-label="Service" value={vendorId} onChange={(e) => setVendorId(e.target.value)} style={controlStyle}>
          <option value="">Select a service</option>
          {waiting.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
              {v.businessOwner ? ` (${v.businessOwner})` : ''}
            </option>
          ))}
        </select>
        <select aria-label="Plan" value={plan?.id || ''} onChange={(e) => setPlanId(e.target.value)} style={controlStyle}>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select aria-label="Duration" value={duration} onChange={(e) => setDuration(e.target.value as Duration)} style={controlStyle}>
          <option value="monthly">Monthly</option>
          <option value="6months">6 months</option>
          <option value="yearly">Yearly</option>
        </select>
        <button
          type="button"
          onClick={activate}
          disabled={!vendor || !plan || isSaving}
          style={{
            ...controlStyle,
            backgroundColor: '#722F37',
            borderColor: '#722F37',
            color: '#FFFFFF',
            cursor: !vendor || !plan || isSaving ? 'not-allowed' : 'pointer',
            opacity: !vendor || !plan || isSaving ? 0.6 : 1,
          }}
        >
          {isSaving ? 'Activating...' : plan ? `Activate (₹${priceFor(plan, duration).toLocaleString('en-IN')})` : 'Activate'}
        </button>
      </div>
    </div>
  );
}
