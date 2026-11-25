'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function CartPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading } = useAuth();
  const [cartItems, setCartItems] = useState<any[]>([]);

  // If still checking authentication state, show a clean loading skeleton
  if (isLoading) {
    return (
      <div style={{ backgroundColor: '#F1F3F6', minHeight: 'calc(100vh - 120px)', padding: '40px 16px' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center', padding: '60px 20px', backgroundColor: '#FFF', borderRadius: '4px' }}>
          <div className="skeleton" style={{ width: '120px', height: '90px', margin: '0 auto 20px auto', borderRadius: '8px' }} />
          <div className="skeleton" style={{ width: '220px', height: '24px', margin: '0 auto 12px auto' }} />
          <div className="skeleton" style={{ width: '140px', height: '40px', margin: '0 auto', borderRadius: '4px' }} />
        </div>
      </div>
    );
  }

  // ============================================================
  // 1. NOT LOGGED IN
  // ============================================================
  if (!isLoggedIn) {
    return (
      <div
        style={{
          backgroundColor: '#F1F3F6',
          minHeight: 'calc(100vh - 120px)',
          padding: '36px 16px 80px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '920px',
            backgroundColor: '#FFFFFF',
            borderRadius: '4px',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
            padding: '48px 24px 56px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {/* Missing Cart Items Graphic */}
          <div style={{ marginBottom: '18px' }}>
            <svg width="220" height="150" viewBox="0 0 240 160" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="120" cy="142" rx="72" ry="4" fill="#E2E8F0" />
              <path d="M50 40H66L78 106H170" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M68 52H180L166 112H82L68 52Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="4" strokeLinejoin="round" />
              <circle cx="94" cy="132" r="11" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="4" />
              <circle cx="156" cy="132" r="11" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="4" />
              <path d="M110 74L130 94M130 74L110 94" stroke="#722F37" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#212121', marginBottom: '8px' }}>
            Missing Cart items?
          </h2>
          <p style={{ fontSize: '13.5px', color: '#717478', marginBottom: '24px' }}>
            Login to see the items you added previously
          </p>

          <Link
            href="/login"
            style={{
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              fontSize: '14.5px',
              fontWeight: 600,
              padding: '11px 64px',
              borderRadius: '4px',
              textDecoration: 'none',
              boxShadow: '0 2px 4px 0 rgba(0, 0, 0, 0.12)',
            }}
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  // ============================================================
  // 2. LOGGED IN BUT CART IS EMPTY
  // ============================================================
  if (cartItems.length === 0) {
    return (
      <div
        style={{
          backgroundColor: '#F1F3F6',
          minHeight: 'calc(100vh - 120px)',
          padding: '36px 16px 80px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '920px',
            backgroundColor: '#FFFFFF',
            borderRadius: '4px',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)',
            padding: '54px 24px 64px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {/* Friendly Smiling Cart */}
          <div style={{ marginBottom: '16px' }}>
            <svg width="190" height="130" viewBox="0 0 200 140" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="100" cy="125" rx="60" ry="3.5" fill="#E2E8F0" />
              <line x1="40" y1="124" x2="160" y2="124" stroke="#EEF2F6" strokeWidth="2" strokeLinecap="round" />
              <path d="M42 34H56L68 92H144" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="38" y1="34" x2="52" y2="34" stroke="#94A3B8" strokeWidth="5.5" strokeLinecap="round" />
              <path d="M58 44H152L140 98H72L58 44Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="4.5" strokeLinejoin="round" />
              <circle cx="95" cy="68" r="3" fill="#94A3B8" />
              <circle cx="117" cy="68" r="3" fill="#94A3B8" />
              <path d="M96 80C100 86 112 86 116 80" stroke="#94A3B8" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="80" cy="114" r="9.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="3.5" />
              <circle cx="80" cy="114" r="3" fill="#64748B" />
              <circle cx="132" cy="114" r="9.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="3.5" />
              <circle cx="132" cy="114" r="3" fill="#64748B" />
            </svg>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#212121', marginBottom: '8px' }}>
            Your Cart is empty!
          </h2>
          <p style={{ fontSize: '13.5px', color: '#717478', marginBottom: '24px', maxWidth: '400px' }}>
            Explore top-rated venues, photographers, caterers, and decorators for your dream celebration.
          </p>

          <Link
            href="/explore"
            style={{
              display: 'inline-block',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              fontSize: '14.5px',
              fontWeight: 600,
              padding: '11px 48px',
              borderRadius: '4px',
              textDecoration: 'none',
              boxShadow: '0 2px 4px 0 rgba(0, 0, 0, 0.12)',
            }}
          >
            Explore Event Services
          </Link>
        </div>
      </div>
    );
  }

  // ============================================================
  // 3. LOGGED IN WITH ITEMS IN CART: Full E-Commerce Cart Layout
  // ============================================================
  const totalAmount = cartItems.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  return (
    <div
      style={{
        backgroundColor: '#F1F3F6',
        minHeight: 'calc(100vh - 120px)',
        padding: '30px 16px 80px 16px',
      }}
    >
      <div className="container" style={{ maxWidth: '1180px', margin: '0 auto' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 360px',
            gap: '18px',
            alignItems: 'start',
          }}
          className="cart-grid-layout"
        >
          {/* Left Column: Cart Items List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '4px',
                padding: '16px 24px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShoppingBag size={20} color="#722F37" />
                <h1 style={{ fontSize: '17px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                  Event Services in Cart ({cartItems.length})
                </h1>
              </div>
              <span style={{ fontSize: '13px', color: '#6E7B8D' }}>Deliver to: <strong>{user?.city || 'India'}</strong></span>
            </div>

            {cartItems.map((item) => (
              <div
                key={item.id}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '4px',
                  border: '1px solid #E8E0D5',
                  padding: '20px 24px',
                  boxShadow: '0 1px 3px rgba(37,44,53,0.06)',
                  display: 'flex',
                  gap: '20px',
                }}
                className="cart-item-card"
              >
                <img
                  src={item.vendorImage || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=300&q=80'}
                  alt={item.vendorName}
                  style={{
                    width: '130px',
                    height: '110px',
                    objectFit: 'cover',
                    borderRadius: '6px',
                    flexShrink: 0,
                  }}
                  className="cart-item-img"
                />

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                      {item.vendorName}
                    </h3>
                    <p style={{ fontSize: '13px', color: '#4A5565', marginTop: '6px' }}>
                      Package: <strong>{item.serviceTitle || 'Full Celebration Package'}</strong>
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid #E8E0D5' }}>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#722F37' }}>
                      ₹{item.totalAmount?.toLocaleString()}
                    </span>
                    <Link
                      href={`/vendors/${item.vendorId || item.id}`}
                      style={{
                        backgroundColor: '#722F37',
                        color: '#FFF',
                        padding: '7px 16px',
                        borderRadius: '4px',
                        fontSize: '13px',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      View Portfolio
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Right Column: Price Details Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '4px',
                border: '1px solid #E8E0D5',
                padding: '20px 24px',
                boxShadow: '0 1px 3px rgba(37,44,53,0.06)',
              }}
            >
              <h2
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  color: '#6E7B8D',
                  letterSpacing: '0.04em',
                  paddingBottom: '12px',
                  borderBottom: '1px solid #E8E0D5',
                  marginBottom: '14px',
                }}
              >
                Price Details
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '14px', color: '#252C35' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Price ({cartItems.length} items)</span>
                  <span>₹{totalAmount.toLocaleString()}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Discount</span>
                  <span style={{ color: '#16A34A', fontWeight: 600 }}>- ₹0</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Platform & Escrow Protection</span>
                  <span style={{ color: '#16A34A', fontWeight: 600 }}>FREE</span>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px dashed #E8E0D5',
                  marginTop: '14px',
                  paddingTop: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ fontSize: '16px', fontWeight: 700, color: '#252C35' }}>Total Amount</span>
                <span style={{ fontSize: '18px', fontWeight: 800, color: '#722F37' }}>₹{totalAmount.toLocaleString()}</span>
              </div>

              <Link
                href="/explore"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '15px',
                  padding: '12px 20px',
                  borderRadius: '4px',
                  textDecoration: 'none',
                  marginTop: '18px',
                  boxShadow: '0 2px 4px 0 rgba(114, 47, 55, 0.2)',
                }}
              >
                EXPLORE SERVICES
              </Link>
            </div>

            {/* Trust and Escrow Security Assurance */}
            <div
              style={{
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: '#6E7B8D',
                fontSize: '12.5px',
              }}
            >
              <ShieldCheck size={28} color="#722F37" style={{ flexShrink: 0 }} />
              <span>Safe and Secure Payments. 100% Authentic verified vendors with celebration assurance.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
