'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Wallet,
  Coins,
  Tag,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Printer,
  Sparkles,
  Receipt,
  Check,
  Copy,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PaymentTransaction } from '@/lib/types';

export default function PaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCoupon, setCopiedCoupon] = useState('');

  useEffect(() => {
    Promise.all([api.getPayments(), api.getPaymentSummary(user?.id)]).then(([pays, sum]) => {
      if (pays) setPayments(pays);
      if (sum) setSummary(sum);
      setLoading(false);
    });
  }, [user?.id]);

  const copyCoupon = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(''), 2000);
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div style={{ height: '360px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
      </div>
    );
  }

  return (
    <div style={{ paddingTop: '36px', paddingBottom: '96px' }}>
      <div className="container">
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: 600, letterSpacing: '-0.015em', margin: 0 }}>Payments, Wallet & Rewards</h1>
          </div>
        </div>

        {/* Financial Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '36px' }}>
          
          {/* Card 1: Wallet Balance */}
          <div
            style={{
              background: 'linear-gradient(135deg, #111827 0%, #1E1B4B 100%)',
              color: '#FFF',
              borderRadius: 'var(--radius-xl)',
              padding: '24px',
              boxShadow: 'var(--shadow-md)',
              position: 'relative',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--gold-500)' }}>
                PlanZoo Escrow Wallet
              </span>
              <Wallet size={20} color="var(--gold-500)" />
            </div>
            <h2 style={{ fontSize: '32px', fontWeight: 600, marginTop: '12px', color: '#FFF' }}>
              ₹{(summary?.walletBalance ?? 0).toLocaleString('en-IN')}
            </h2>
            <p style={{ fontSize: '12px', color: '#94A3B8', marginTop: '4px' }}>
              Instant refund & advance settlement credit
            </p>
          </div>

          {/* Card 2: Loyalty Rewards */}
          <div
            style={{
              backgroundColor: '#FFF',
              borderRadius: 'var(--radius-xl)',
              padding: '24px',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--brand-primary)' }}>
                Celebration Loyalty Coins
              </span>
              <Coins size={20} color="var(--brand-primary)" />
            </div>
            <h2 style={{ fontSize: '32px', fontWeight: 600, marginTop: '12px', color: 'var(--text-primary)' }}>
              {(summary?.loyaltyPoints ?? 0).toLocaleString('en-IN')} <span style={{ fontSize: '14px', fontWeight: 600 }}>Coins</span>
            </h2>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
              {summary?.loyaltyPoints ? `Worth ₹${summary.loyaltyPoints.toLocaleString('en-IN')} off future bookings` : 'Earn loyalty coins on verified PlanZoo bookings'}
            </p>
          </div>

          {/* Card 3: Total Completed Transactions */}
          <div
            style={{
              backgroundColor: '#FFF',
              borderRadius: 'var(--radius-xl)',
              padding: '24px',
              border: '1px solid var(--border-light)',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', color: '#059669' }}>
                Total Paid In Escrow
              </span>
              <ShieldCheck size={20} color="#059669" />
            </div>
            <h2 style={{ fontSize: '32px', fontWeight: 600, marginTop: '12px', color: 'var(--text-primary)' }}>
              ₹{(summary?.completedTotal ?? 0).toLocaleString('en-IN')}
            </h2>
            <p style={{ fontSize: '12px', color: '#059669', marginTop: '4px', fontWeight: 600 }}>
              100% covered under PlanZoo Buyer Escrow Guarantee
            </p>
          </div>
        </div>

        {/* Saved Coupons Section */}
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 600, marginBottom: '16px' }}>Your Active Celebration Coupons</h3>
          {Array.isArray(summary?.savedCoupons) && summary.savedCoupons.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
              {summary.savedCoupons.map((c: any) => (
                <div
                  key={c.code}
                  style={{
                    backgroundColor: '#FFF',
                    borderRadius: 'var(--radius-lg)',
                    border: '1.5px dashed var(--brand-primary)',
                    padding: '20px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                      {c.title || 'Special Offer'}
                    </span>
                    <h4 style={{ fontSize: '17px', fontWeight: 600, marginTop: '2px' }}>{c.code}</h4>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      {c.discountPercent ? `${c.discountPercent}% Off${c.maxDiscount ? ` (up to ₹${Number(c.maxDiscount).toLocaleString('en-IN')})` : ''}` : c.discount ? `₹${Number(c.discount).toLocaleString('en-IN')} Flat Off` : (c.value || '')}
                    </p>
                    {(c.minBooking || c.min) && (
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {c.min || `Min Booking ₹${Number(c.minBooking).toLocaleString('en-IN')}`}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => copyCoupon(c.code)}
                    className="btn-secondary"
                    style={{ padding: '8px 14px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
                  >
                    {copiedCoupon === c.code ? <Check size={14} color="#059669" /> : <Copy size={14} />}
                    {copiedCoupon === c.code ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                backgroundColor: '#FFF',
                borderRadius: 'var(--radius-lg)',
                border: '1px dashed var(--border-light)',
                padding: '20px 24px',
                fontSize: '13.5px',
                color: 'var(--text-muted)',
              }}
            >
              No active celebration coupons available on your account yet.
            </div>
          )}
        </div>

        {/* Transaction History Table */}
        <div
          style={{
            backgroundColor: '#FFF',
            borderRadius: 'var(--radius-xl)',
            border: '1px solid var(--border-light)',
            padding: '28px',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Transaction History & Receipts</h3>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-light)', textAlign: 'left', color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px' }}>
                  <th style={{ padding: '12px' }}>Transaction ID</th>
                  <th style={{ padding: '12px' }}>Vendor & Booking</th>
                  <th style={{ padding: '12px' }}>Date</th>
                  <th style={{ padding: '12px' }}>Method</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Amount</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((txn) => (
                  <tr key={txn.id} style={{ borderBottom: '1px solid var(--border-light)' }}>
                    <td style={{ padding: '14px 12px', fontWeight: 600 }}>{txn.transactionId}</td>
                    <td style={{ padding: '14px 12px' }}>
                      <p style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{txn.vendorName}</p>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Ref: {txn.receiptNumber}</span>
                    </td>
                    <td style={{ padding: '14px 12px', color: 'var(--text-secondary)' }}>
                      {new Date(txn.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </td>
                    <td style={{ padding: '14px 12px', textTransform: 'uppercase', fontSize: '12px', fontWeight: 600 }}>
                      {txn.method}
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'right', fontWeight: 600, fontSize: '15px' }}>
                      ₹{txn.amount.toLocaleString()}
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'center' }}>
                      <span className="badge-status badge-status-completed" style={{ fontSize: '11px' }}>
                        <CheckCircle2 size={12} /> {txn.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 12px', textAlign: 'right' }}>
                      <button
                        onClick={() => alert(`Receipt #${txn.receiptNumber} downloaded successfully!`)}
                        style={{
                          fontSize: '12px',
                          color: 'var(--brand-primary)',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Receipt size={14} /> {txn.receiptNumber}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
