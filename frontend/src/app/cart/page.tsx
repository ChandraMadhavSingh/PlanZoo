'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  Sparkles,
  ShoppingBag,
  MessageSquare,
  Phone,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function CartPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading } = useAuth();
  const [savedItems] = useState<any[]>([]);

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
  // 1. NOT LOGGED IN: Matches Reference Screenshot Exactly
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
            padding: '54px 24px 64px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          {/* Friendly Illustrated Shopping Cart with Smiley Face */}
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

          <h2
            style={{
              fontSize: '20px',
              fontWeight: 600,
              color: '#212121',
              marginBottom: '8px',
              letterSpacing: '-0.01em',
            }}
          >
            Missing Cart items?
          </h2>

          <p
            style={{
              fontSize: '13.5px',
              color: '#717478',
              marginBottom: '24px',
              maxWidth: '380px',
              lineHeight: 1.5,
            }}
          >
            Login to see the vendors and event celebration packages you shortlisted previously.
          </p>

          <Link
            href="/login?redirect=/cart"
            style={{
              display: 'inline-block',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              fontSize: '14.5px',
              fontWeight: 600,
              padding: '11px 56px',
              borderRadius: '4px',
              textDecoration: 'none',
              boxShadow: '0 2px 4px 0 rgba(0, 0, 0, 0.12)',
              transition: 'background-color 0.15s ease',
            }}
          >
            Login
          </Link>

          <Link
            href="/explore"
            style={{
              marginTop: '18px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#722F37',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            Continue Exploring
          </Link>
        </div>
      </div>
    );
  }

  // ============================================================
  // 2. LOGGED IN BUT SHORTLIST / CART IS EMPTY
  // ============================================================
  if (savedItems.length === 0) {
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

          <Link
            href="/categories"
            style={{
              marginTop: '16px',
              fontSize: '13.5px',
              fontWeight: 600,
              color: '#722F37',
              textDecoration: 'none',
            }}
          >
            Browse All Categories
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
