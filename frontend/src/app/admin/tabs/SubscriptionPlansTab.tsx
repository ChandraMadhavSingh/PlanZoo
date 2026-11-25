'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CreditCard,
  Edit2,
  Plus,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  X,
  Star,
  Percent,
  Layers,
  Save,
  RefreshCw,
  Calculator,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';
import { SubscriptionPlan } from '@/lib/types';

interface SubscriptionPlansTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function SubscriptionPlansTab({ onBack, showToast }: SubscriptionPlansTabProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  // Form Fields
  const [formData, setFormData] = useState<{
    id: string;
    name: string;
    subtitle: string;
    monthlyPrice: number;
    sixMonthDiscountPercent: number;
    sixMonthPrice: number;
    yearlyDiscountPercent: number;
    yearlyPrice: number;
    isPopular: boolean;
    features: string[];
    displayOrder: number;
    isActive: boolean;
  }>({
    id: '',
    name: '',
    subtitle: '',
    monthlyPrice: 0,
    sixMonthDiscountPercent: 10,
    sixMonthPrice: 0,
    yearlyDiscountPercent: 20,
    yearlyPrice: 0,
    isPopular: false,
    features: [],
    displayOrder: 1,
    isActive: true,
  });

  const [newFeatureText, setNewFeatureText] = useState('');

  const loadPlans = async () => {
    setIsLoading(true);
    try {
      const data = await api.getSubscriptionPlans(true);
      setPlans(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load subscription plans:', err);
      showToast('Failed to load subscription plans from database', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const openEditModal = (plan: SubscriptionPlan) => {
    setEditingPlan(plan);
    setFormData({
      id: plan.id,
      name: plan.name || '',
      subtitle: plan.subtitle || '',
      monthlyPrice: plan.monthlyPrice || 0,
      sixMonthDiscountPercent: plan.sixMonthDiscountPercent || 10,
      sixMonthPrice: plan.sixMonthPrice || 0,
      yearlyDiscountPercent: plan.yearlyDiscountPercent || 20,
      yearlyPrice: plan.yearlyPrice || 0,
      isPopular: Boolean(plan.isPopular),
      features: Array.isArray(plan.features) ? [...plan.features] : [],
      displayOrder: plan.displayOrder || 1,
      isActive: plan.isActive !== false,
    });
    setNewFeatureText('');
    setIsEditModalOpen(true);
  };

  const handleAddFeature = () => {
    const trimmed = newFeatureText.trim();
    if (!trimmed) return;
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, trimmed],
    }));
    setNewFeatureText('');
  };

  const handleRemoveFeature = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, idx) => idx !== index),
    }));
  };

  const handleUpdateFeature = (index: number, value: string) => {
    setFormData((prev) => {
      const updated = [...prev.features];
      updated[index] = value;
      return { ...prev, features: updated };
    });
  };

  // Auto-calculate discounted prices
  const autoCalculateSixMonthPrice = () => {
    const monthly = Number(formData.monthlyPrice) || 0;
    const discount = Number(formData.sixMonthDiscountPercent) || 0;
    const calculated = Math.round(monthly * 6 * (1 - discount / 100));
    setFormData((prev) => ({ ...prev, sixMonthPrice: calculated }));
    showToast(`Calculated 6-month price: ₹${calculated.toLocaleString('en-IN')}`, 'info');
  };

  const autoCalculateYearlyPrice = () => {
    const monthly = Number(formData.monthlyPrice) || 0;
    const discount = Number(formData.yearlyDiscountPercent) || 0;
    const calculated = Math.round(monthly * 12 * (1 - discount / 100));
    setFormData((prev) => ({ ...prev, yearlyPrice: calculated }));
    showToast(`Calculated yearly price: ₹${calculated.toLocaleString('en-IN')}`, 'info');
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Plan name is required', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await api.updateSubscriptionPlan(formData.id, {
        name: formData.name.trim(),
        subtitle: formData.subtitle.trim(),
        monthlyPrice: Number(formData.monthlyPrice),
        sixMonthDiscountPercent: Number(formData.sixMonthDiscountPercent),
        sixMonthPrice: Number(formData.sixMonthPrice),
        yearlyDiscountPercent: Number(formData.yearlyDiscountPercent),
        yearlyPrice: Number(formData.yearlyPrice),
        isPopular: formData.isPopular,
        features: formData.features,
        displayOrder: Number(formData.displayOrder),
        isActive: formData.isActive,
      });

      setPlans((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setIsEditModalOpen(false);
      showToast(`🎉 Subscription plan "${updated.name}" updated successfully!`, 'success');
    } catch (err: any) {
      console.error('Failed to update subscription plan:', err);
      showToast(err.message || 'Failed to update subscription plan in database', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ padding: '0 0 40px' }}>
      {/* Top Header / Breadcrumbs */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
                fontSize: '24px',
                fontWeight: 900,
                color: '#252C35',
                margin: 0,
                letterSpacing: '-0.5px',
              }}
            >
              Subscription Plans & Pricing Management
            </h2>
          </div>
        </div>
      </div>

      {/* Plans Grid */}
      {isLoading ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '20px',
            border: '1.5px solid #E8E0D5',
            padding: '60px 20px',
            textAlign: 'center',
            color: '#722F37',
            fontWeight: 700,
          }}
        >
          <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px' }} />
          <div>Loading subscription plans from database...</div>
        </div>
      ) : plans.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '20px',
            border: '1.5px solid #E8E0D5',
            padding: '40px 20px',
            textAlign: 'center',
          }}
        >
          <p style={{ color: '#5A6573', margin: 0 }}>No subscription plans found in the database.</p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
            gap: '24px',
          }}
        >
          {plans.map((plan) => {
            const isPopular = plan.isPopular;
            return (
              <div
                key={plan.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '20px',
                  border: isPopular ? '2.5px solid #722F37' : '1.5px solid #E8E0D5',
                  padding: '28px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: isPopular
                    ? '0 16px 40px rgba(114, 47, 55, 0.12)'
                    : '0 4px 20px rgba(0,0,0,0.03)',
                  position: 'relative',
                }}
              >
                {/* Header Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3
                      style={{
                        fontSize: '22px',
                        fontWeight: 900,
                        color: '#252C35',
                        margin: 0,
                      }}
                    >
                      {plan.name}
                    </h3>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        backgroundColor: plan.isActive ? '#ECFDF5' : '#F1F5F9',
                        color: plan.isActive ? '#059669' : '#64748B',
                        border: plan.isActive ? '1px solid #A7F3D0' : '1px solid #CBD5E1',
                      }}
                    >
                      {plan.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </div>

                  {isPopular && (
                    <div
                      style={{
                        background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                        color: '#FFFFFF',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '4px 12px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Star size={11} fill="#FFFFFF" />
                      <span>Most popular</span>
                    </div>
                  )}
                </div>

                <p style={{ fontSize: '13px', color: '#5A6573', margin: '0 0 16px', lineHeight: 1.4 }}>
                  {plan.subtitle}
                </p>

                {/* Rates & Percentages Summary Card */}
                <div
                  style={{
                    backgroundColor: '#FAF6F0',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '14px',
                    padding: '16px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#722F37', textTransform: 'uppercase', marginBottom: '10px' }}>
                    CONFIGURED PRICING & DISCOUNTS
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {/* Monthly */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>Monthly Rate</span>
                      <span style={{ fontSize: '16px', fontWeight: 900, color: '#059669' }}>
                        ₹{plan.monthlyPrice.toLocaleString('en-IN')}
                        <span style={{ fontSize: '12px', color: '#5A6573', fontWeight: 600 }}> / mo</span>
                      </span>
                    </div>

                    {/* 6 Months */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #E8E0D5', paddingTop: '8px' }}>
                      <div>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>6 Month Plan</span>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#059669', marginLeft: '6px', backgroundColor: '#ECFDF5', padding: '1px 6px', borderRadius: '4px' }}>
                          {plan.sixMonthDiscountPercent}% OFF
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '15px', fontWeight: 900, color: '#722F37' }}>
                          ₹{plan.sixMonthPrice.toLocaleString('en-IN')}
                        </span>
                        <span style={{ fontSize: '11px', color: '#5A6573', display: 'block' }}>
                          (~₹{Math.round(plan.sixMonthPrice / 6)}/mo)
                        </span>
                      </div>
                    </div>

                    {/* Yearly */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #E8E0D5', paddingTop: '8px' }}>
                      <div>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>Yearly Plan</span>
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#059669', marginLeft: '6px', backgroundColor: '#ECFDF5', padding: '1px 6px', borderRadius: '4px' }}>
                          {plan.yearlyDiscountPercent}% OFF
                        </span>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '15px', fontWeight: 900, color: '#722F37' }}>
                          ₹{plan.yearlyPrice.toLocaleString('en-IN')}
                        </span>
                        <span style={{ fontSize: '11px', color: '#5A6573', display: 'block' }}>
                          (~₹{Math.round(plan.yearlyPrice / 12)}/mo)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Features Checklist */}
                <div style={{ flex: 1, marginBottom: '20px' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#5A6573', textTransform: 'uppercase', marginBottom: '8px' }}>
                    INCLUDED FEATURES ({plan.features?.length || 0})
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {plan.features?.map((f, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '12.5px', color: '#252C35' }}>
                        <span style={{ width: '5px', height: '5px', borderRadius: '50%', backgroundColor: '#722F37', marginTop: '6px', flexShrink: 0 }} />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Edit Button */}
                <button
                  type="button"
                  onClick={() => openEditModal(plan)}
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    backgroundColor: isPopular ? '#722F37' : '#FAF6F0',
                    color: isPopular ? '#FFFFFF' : '#722F37',
                    border: isPopular ? 'none' : '1.5px solid #E8E0D5',
                    borderRadius: '12px',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = isPopular ? '#5c252c' : '#722F37';
                    e.currentTarget.style.color = '#FFFFFF';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = isPopular ? '#722F37' : '#FAF6F0';
                    e.currentTarget.style.color = isPopular ? '#FFFFFF' : '#722F37';
                  }}
                >
                  <Edit2 size={15} />
                  <span>Edit Plan & Rates</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* EDIT PLAN MODAL */}
      {isEditModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.65)',
            backdropFilter: 'blur(6px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            overflowY: 'auto',
          }}
          onClick={() => !isSaving && setIsEditModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '2px solid #E8E0D5',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 60px rgba(0,0,0,0.25)',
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
                <h3 style={{ fontSize: '20px', fontWeight: 900, color: '#722F37', margin: 0 }}>
                  Edit Subscription Plan: {formData.name}
                </h3>
                <p style={{ fontSize: '13px', color: '#5A6573', margin: '2px 0 0' }}>
                  Update rate percentage, monthly/6-month/yearly pricing and feature content
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                disabled={isSaving}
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
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Scrollable Form Body */}
            <form onSubmit={handleSavePlan} style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
              {/* Plan Name & Tagline */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                    required
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #E8E0D5',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: '#252C35',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={formData.displayOrder}
                    onChange={(e) => setFormData((prev) => ({ ...prev, displayOrder: Number(e.target.value) }))}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '10px',
                      border: '1.5px solid #E8E0D5',
                      fontSize: '14px',
                      fontWeight: 700,
                      color: '#252C35',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: '#252C35', marginBottom: '6px' }}>
                  Subtitle / Target Audience Tagline
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) => setFormData((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="e.g. For growing businesses."
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1.5px solid #E8E0D5',
                    fontSize: '13.5px',
                    color: '#252C35',
                  }}
                />
              </div>

              {/* Toggles: Most Popular & Active */}
              <div style={{ display: 'flex', gap: '20px', marginBottom: '24px', backgroundColor: '#FAF6F0', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #E8E0D5' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#722F37' }}>
                  <input
                    type="checkbox"
                    checked={formData.isPopular}
                    onChange={(e) => setFormData((prev) => ({ ...prev, isPopular: e.target.checked }))}
                    style={{ width: '18px', height: '18px', accentColor: '#722F37' }}
                  />
                  <span>Mark as ⭐ Most Popular Plan</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 800, color: '#059669' }}>
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
                    style={{ width: '18px', height: '18px', accentColor: '#059669' }}
                  />
                  <span>Plan Active for Vendors</span>
                </label>
              </div>

              {/* Section Divider: Pricing & Discount Rates */}
              <div style={{ borderTop: '1.5px solid #E8E0D5', paddingTop: '20px', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 900, color: '#722F37', margin: '0 0 14px' }}>
                  💰 Plan Rates & Discount Percentages
                </h4>

                {/* 1. Monthly Rate */}
                <div style={{ backgroundColor: '#FFFFFF', border: '1.5px solid #E8E0D5', borderRadius: '14px', padding: '16px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 800, color: '#252C35' }}>
                      Monthly Base Rate (₹) *
                    </label>
                    <span style={{ fontSize: '11px', color: '#5A6573', fontWeight: 600 }}>Billed per month</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#722F37' }}>₹</span>
                    <input
                      type="number"
                      value={formData.monthlyPrice}
                      onChange={(e) => setFormData((prev) => ({ ...prev, monthlyPrice: Number(e.target.value) }))}
                      required
                      min={0}
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: '1.5px solid #E8E0D5',
                        fontSize: '16px',
                        fontWeight: 800,
                        color: '#059669',
                      }}
                    />
                  </div>
                </div>

                {/* 2. 6-Month Plan Rates */}
                <div style={{ backgroundColor: '#FAF6F0', border: '1.5px solid #E8E0D5', borderRadius: '14px', padding: '16px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>
                      6-Month Plan Settings
                    </div>
                    <button
                      type="button"
                      onClick={autoCalculateSixMonthPrice}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        color: '#722F37',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E8E0D5',
                        padding: '3px 10px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      <Calculator size={13} />
                      <span>Auto-Calculate with %</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5A6573', marginBottom: '4px' }}>
                        Discount Percentage (%)
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          value={formData.sixMonthDiscountPercent}
                          onChange={(e) => setFormData((prev) => ({ ...prev, sixMonthDiscountPercent: Number(e.target.value) }))}
                          min={0}
                          max={100}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #E8E0D5',
                            fontSize: '14px',
                            fontWeight: 800,
                            color: '#252C35',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#5A6573' }}>%</span>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5A6573', marginBottom: '4px' }}>
                        Total 6-Month Price (₹)
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '16px', fontWeight: 800, color: '#722F37' }}>₹</span>
                        <input
                          type="number"
                          value={formData.sixMonthPrice}
                          onChange={(e) => setFormData((prev) => ({ ...prev, sixMonthPrice: Number(e.target.value) }))}
                          min={0}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #E8E0D5',
                            fontSize: '14px',
                            fontWeight: 800,
                            color: '#059669',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Yearly Plan Rates */}
                <div style={{ backgroundColor: '#FAF6F0', border: '1.5px solid #E8E0D5', borderRadius: '14px', padding: '16px', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#722F37' }}>
                      Yearly Plan Settings
                    </div>
                    <button
                      type="button"
                      onClick={autoCalculateYearlyPrice}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        color: '#722F37',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E8E0D5',
                        padding: '3px 10px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      <Calculator size={13} />
                      <span>Auto-Calculate with %</span>
                    </button>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5A6573', marginBottom: '4px' }}>
                        Discount Percentage (%)
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="number"
                          value={formData.yearlyDiscountPercent}
                          onChange={(e) => setFormData((prev) => ({ ...prev, yearlyDiscountPercent: Number(e.target.value) }))}
                          min={0}
                          max={100}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #E8E0D5',
                            fontSize: '14px',
                            fontWeight: 800,
                            color: '#252C35',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                        <span style={{ fontSize: '14px', fontWeight: 800, color: '#5A6573' }}>%</span>
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#5A6573', marginBottom: '4px' }}>
                        Total Yearly Price (₹)
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '16px', fontWeight: 800, color: '#722F37' }}>₹</span>
                        <input
                          type="number"
                          value={formData.yearlyPrice}
                          onChange={(e) => setFormData((prev) => ({ ...prev, yearlyPrice: Number(e.target.value) }))}
                          min={0}
                          style={{
                            width: '100%',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1.5px solid #E8E0D5',
                            fontSize: '14px',
                            fontWeight: 800,
                            color: '#059669',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section Divider: Features Content */}
              <div style={{ borderTop: '1.5px solid #E8E0D5', paddingTop: '20px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '15px', fontWeight: 900, color: '#722F37', margin: 0 }}>
                    ✨ Feature Bullet Points
                  </h4>
                  <span style={{ fontSize: '12px', color: '#5A6573' }}>
                    {formData.features.length} bullets
                  </span>
                </div>

                {/* Add Feature Input */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
                  <input
                    type="text"
                    value={newFeatureText}
                    onChange={(e) => setNewFeatureText(e.target.value)}
                    placeholder="Add new feature bullet (e.g. Up to 15 photos)..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFeature();
                      }
                    }}
                    style={{
                      flex: 1,
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #E8E0D5',
                      fontSize: '13px',
                      color: '#252C35',
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddFeature}
                    style={{
                      backgroundColor: '#722F37',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '9px 16px',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Plus size={15} />
                    <span>Add</span>
                  </button>
                </div>

                {/* List of Features */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {formData.features.map((feat, index) => (
                    <div
                      key={index}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        backgroundColor: '#FAF6F0',
                        border: '1px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '6px 10px',
                      }}
                    >
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#722F37', flexShrink: 0 }} />
                      <input
                        type="text"
                        value={feat}
                        onChange={(e) => handleUpdateFeature(index, e.target.value)}
                        style={{
                          flex: 1,
                          backgroundColor: 'transparent',
                          border: 'none',
                          fontSize: '13px',
                          color: '#252C35',
                          fontWeight: 600,
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(index)}
                        style={{
                          backgroundColor: 'transparent',
                          border: 'none',
                          color: '#DC2626',
                          cursor: 'pointer',
                          padding: '4px',
                        }}
                        title="Delete feature"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Modal Actions */}
              <div
                style={{
                  borderTop: '1.5px solid #E8E0D5',
                  paddingTop: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: '12px',
                }}
              >
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  disabled={isSaving}
                  style={{
                    padding: '12px 20px',
                    backgroundColor: '#FAF6F0',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '10px',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    color: '#5A6573',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '12px 26px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: 800,
                    color: '#FFFFFF',
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.3)',
                  }}
                >
                  {isSaving ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Saving to Database...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save & Update Database</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

