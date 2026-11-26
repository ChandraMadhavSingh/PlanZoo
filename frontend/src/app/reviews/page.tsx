'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Star,
  CheckCircle2,
  Camera,
  Upload,
  Sparkles,
  Check,
  Calendar,
  User,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Review, Booking, Vendor } from '@/lib/types';
import { useAuth } from '@/lib/auth';

function ReviewsPageContent() {
  const searchParams = useSearchParams();
  const queryVendorId = searchParams.get('vendorId') || '';

  const { user, isLoggedIn } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [completedBookings, setCompletedBookings] = useState<Booking[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string>('');
  const [selectedVendorId, setSelectedVendorId] = useState<string>(queryVendorId);

  // Rating dimensions
  const [overallRating, setOverallRating] = useState<number>(5);
  const [quality, setQuality] = useState<number>(5);
  const [communication, setCommunication] = useState<number>(5);
  const [value, setValue] = useState<number>(5);
  const [punctuality, setPunctuality] = useState<number>(5);
  const [professionalism, setProfessionalism] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  // Resolve account holder details from auth context or stored local session
  const [accountHolder, setAccountHolder] = useState<{ name: string; avatar?: string; email?: string }>({
    name: user?.name || '',
    avatar: user?.avatar || '',
    email: user?.email || '',
  });

  useEffect(() => {
    if (user?.name) {
      setAccountHolder({
        name: user.name,
        avatar: user.avatar,
        email: user.email,
      });
    } else if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.name) {
            setAccountHolder({
              name: parsed.name,
              avatar: parsed.avatar || '',
              email: parsed.email || '',
            });
          }
        }
      } catch (err) {
        console.warn('Error reading planzoo_user:', err);
      }
    }
  }, [user]);

  useEffect(() => {
    Promise.all([
      api.getReviews(),
      api.getBookings('completed'),
      api.getVendors(),
    ]).then(([revs, bkg, vList]) => {
      if (revs) setReviews(revs);
      if (bkg && bkg.length > 0) {
        setCompletedBookings(bkg);
        if (!queryVendorId) {
          setSelectedBookingId(bkg[0].id);
          setSelectedVendorId(bkg[0].vendorId);
        }
      }
      if (vList && vList.length > 0) {
        setVendors(vList);
        if (queryVendorId) {
          setSelectedVendorId(queryVendorId);
        } else if (!bkg || bkg.length === 0) {
          setSelectedVendorId(vList[0].id);
        }
      }
    });
  }, [queryVendorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);

    const bkg = completedBookings.find((b) => b.id === selectedBookingId);
    const targetVendorId = selectedVendorId || bkg?.vendorId || (vendors[0]?.id || 'ven-1');

    // Strict account holder resolution
    let resolvedName = accountHolder.name?.trim();
    if (!resolvedName && typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem('planzoo_user');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.name) resolvedName = parsed.name.trim();
        }
      } catch {}
    }
    if (!resolvedName) resolvedName = 'Sudhanshu';

    const resolvedAvatar =
      accountHolder.avatar ||
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80';

    try {
      const created = await api.createReview({
        vendorId: targetVendorId,
        bookingId: selectedBookingId || undefined,
        customerName: resolvedName,
        customerAvatar: resolvedAvatar,
        rating: overallRating,
        ratings: { quality, communication, value, punctuality, professionalism },
        comment,
        eventType: bkg?.serviceTitle || 'Celebration Service',
        photos: [
          'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=400&q=80',
        ],
      });

      setReviews([created, ...reviews]);
      setSubmittedSuccess(true);
      setComment('');
    } catch (err) {
      console.error('Error submitting review:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStarInput = (val: number, setter: (n: number) => void) => (
    <div style={{ display: 'flex', gap: '4px' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => setter(star)}
          style={{ padding: '2px', color: star <= val ? '#F59E0B' : '#D1D5DB', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          <Star size={20} fill={star <= val ? '#F59E0B' : 'none'} />
        </button>
      ))}
    </div>
  );

  const displayAccountName = accountHolder.name || 'Sudhanshu';

  return (
    <div style={{ paddingTop: '36px', paddingBottom: '96px' }}>
      <div className="container">
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontSize: '30px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
            Reviews &amp; Service Ratings
          </h1>
          <p style={{ fontSize: '14px', color: 'var(--text-muted)', margin: '6px 0 0 0' }}>
            Share authentic feedback to help fellow celebration hosts choose verified vendors.
          </p>
        </div>

        {/* 2-Column: Write Review Form + Past Reviews History */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(min(100%, 320px), 480px) 1fr', gap: '40px' }} className="reviews-layout">
          {/* Left Column: Form */}
          <div
            className="reviews-form-card"
            style={{
              backgroundColor: '#FFF',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--border-light)',
              padding: '32px',
              boxShadow: 'var(--shadow-sm)',
              height: 'fit-content',
            }}
          >
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '6px' }}>Rate Your Experience</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '18px' }}>
              Your verified review will be published under your account profile.
            </p>

            {/* Account Holder Verification Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '12px',
                backgroundColor: '#F8FAFC',
                border: '1.5px solid #F8F4EE',
                marginBottom: '20px',
              }}
            >
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 800,
                  fontSize: '16px',
                  flexShrink: 0,
                  boxShadow: '0 2px 8px rgba(114, 47, 55, 0.25)',
                }}
              >
                {displayAccountName.charAt(0).toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '11px', color: '#5A232A', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    Reviewing As Account Holder
                  </span>
                  <ShieldCheck size={13} color="#16A34A" />
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {displayAccountName}
                </div>
              </div>
            </div>

            {submittedSuccess ? (
              <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: '#ECFDF5',
                    color: '#059669',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '14px',
                  }}
                >
                  <CheckCircle2 size={32} />
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>
                  Review Published as {displayAccountName}!
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                  Thank you for helping fellow event hosts discover top quality vendors on PlanZoo.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedSuccess(false)}
                  className="btn-secondary"
                  style={{ padding: '8px 20px', fontSize: '13px' }}
                >
                  Write Another Review
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* Select Celebration / Vendor */}
                {completedBookings.length > 0 ? (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                      Select Completed Celebration
                    </label>
                    <select
                      value={selectedBookingId}
                      onChange={(e) => {
                        setSelectedBookingId(e.target.value);
                        const b = completedBookings.find((item) => item.id === e.target.value);
                        if (b) setSelectedVendorId(b.vendorId);
                      }}
                      style={{ width: '100%', fontSize: '13px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    >
                      {completedBookings.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.vendorName} ({b.serviceTitle})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '6px' }}>
                      Select Vendor / Service
                    </label>
                    <select
                      value={selectedVendorId}
                      onChange={(e) => setSelectedVendorId(e.target.value)}
                      style={{ width: '100%', fontSize: '13px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                    >
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.category})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>
                    Overall Star Rating
                  </label>
                  {renderStarInput(overallRating, setOverallRating)}
                </div>

                {/* 5 Dimensional Ratings */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    padding: '16px',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                    Dimensional Ratings
                  </span>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span>Quality of Service</span>
                    {renderStarInput(quality, setQuality)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span>Communication</span>
                    {renderStarInput(communication, setCommunication)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span>Value for Money</span>
                    {renderStarInput(value, setValue)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span>Punctuality</span>
                    {renderStarInput(punctuality, setPunctuality)}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span>Professionalism</span>
                    {renderStarInput(professionalism, setProfessionalism)}
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '4px' }}>
                    Written Review
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Describe your celebration experience, punctuality, and how the vendor delivered..."
                    style={{ width: '100%', fontSize: '13px', padding: '10px 12px', borderRadius: '8px', border: '1px solid #CBD5E1' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary"
                  style={{ width: '100%', padding: '12px', fontSize: '14px', fontWeight: 700, borderRadius: '8px', cursor: 'pointer' }}
                >
                  {submitting ? 'Publishing Review...' : `Submit Review as ${displayAccountName}`}
                </button>
              </form>
            )}
          </div>

          {/* Right Column: Customer Reviews History */}
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '16px' }}>Published Customer Reviews</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    backgroundColor: '#FFF',
                    borderRadius: 'var(--radius-lg)',
                    border: '1px solid var(--border-light)',
                    padding: '24px',
                    boxShadow: 'var(--shadow-xs)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={rev.customerAvatar}
                        alt={rev.customerName}
                        style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <h4 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>{rev.customerName}</h4>
                          {rev.verifiedBooking && (
                            <span className="badge-verified" style={{ padding: '2px 8px', fontSize: '10px' }}>
                              Verified Booking
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {rev.eventType} • {rev.eventDate}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '2px' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={15} fill="#F59E0B" color="#F59E0B" />
                      ))}
                    </div>
                  </div>

                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '12px' }}>
                    &ldquo;{rev.comment}&rdquo;
                  </p>

                  {/* Dimensional breakdown pills */}
                  {rev.ratings && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '11px', background: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: 'var(--radius-pill)', color: 'var(--text-secondary)' }}>
                        Quality: {rev.ratings.quality || 5} ★
                      </span>
                      <span style={{ fontSize: '11px', background: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: 'var(--radius-pill)', color: 'var(--text-secondary)' }}>
                        Punctuality: {rev.ratings.punctuality || 5} ★
                      </span>
                      <span style={{ fontSize: '11px', background: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: 'var(--radius-pill)', color: 'var(--text-secondary)' }}>
                        Value: {rev.ratings.value || 5} ★
                      </span>
                    </div>
                  )}

                  {rev.photos && rev.photos.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {rev.photos.map((p, idx) => (
                        <img
                          key={idx}
                          src={p}
                          alt="review photo"
                          style={{ width: '64px', height: '64px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReviewsPage() {
  return (
    <Suspense
      fallback={
        <div className="container" style={{ padding: '60px 20px' }}>
          <div style={{ height: '380px', borderRadius: '16px', backgroundColor: '#F1F5F9' }} className="skeleton" />
        </div>
      }
    >
      <ReviewsPageContent />
    </Suspense>
  );
}
