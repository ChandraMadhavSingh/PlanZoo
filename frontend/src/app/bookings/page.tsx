'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, CalendarDays, CreditCard, MapPin, Compass } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { EventItem, PaymentTransaction } from '@/lib/types';

export default function BookingsPage() {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.getEvents().catch(() => []),
      api.getPayments().catch(() => []),
    ]).then(([evtList, payList]) => {
      if (!active) return;
      setEvents(Array.isArray(evtList) ? evtList : []);
      setPayments(Array.isArray(payList) ? payList : []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (authLoading || loading) {
    return (
      <div style={{ minHeight: 'calc(100vh - 120px)', padding: '40px 20px', backgroundColor: '#FAF6F0' }}>
        <div className="container" style={{ maxWidth: '960px' }}>
          <div style={{ height: '240px', borderRadius: '16px' }} className="skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: 'calc(100vh - 120px)', padding: '36px 20px 80px', backgroundColor: '#FAF6F0' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
          <div>
            <h1 style={{ fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: 600, color: '#252C35', margin: 0 }}>
              My Bookings &amp; Confirmed Vendors
            </h1>
            <p style={{ fontSize: '14px', color: '#4A5565', marginTop: '6px' }}>
              Track confirmed event vendors and settlement history across your celebrations.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Link href="/events" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <CalendarDays size={16} /> My Events
            </Link>
            <Link href="/payments" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <CreditCard size={16} /> Payments
            </Link>
          </div>
        </div>

        {!isLoggedIn && (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E8E0D5', padding: '24px', marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', margin: 0 }}>Sign in to sync your personal bookings</h2>
              <p style={{ fontSize: '13px', color: '#4A5565', marginTop: '4px' }}>
                Log in with your customer account to view private bookings and payment receipts.
              </p>
            </div>
            <Link href="/login" className="btn-primary">Sign In</Link>
          </div>
        )}

        {events.length === 0 && payments.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E8E0D5', padding: '48px 24px', textAlign: 'center' }}>
            <CalendarCheck size={36} color="#722F37" style={{ margin: '0 auto 14px' }} />
            <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
              No vendor bookings yet
            </h2>
            <p style={{ fontSize: '14px', color: '#4A5565', maxWidth: '420px', margin: '0 auto 20px' }}>
              Explore verified venues, photographers, caterers, and decorators to start booking vendors for your upcoming celebration.
            </p>
            <Link href="/explore" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Compass size={16} /> Explore Vendors
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '20px' }}>
            {events.map((evt) => (
              <div key={evt.id} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E8E0D5', padding: '22px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>{evt.title}</h3>
                    <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '6px', fontSize: '13px', color: '#4A5565' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CalendarDays size={14} /> {evt.date}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={14} /> {evt.location}
                      </span>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#059669' }}>
                      {evt.vendorsBooked} Vendors Confirmed
                    </span>
                    <div style={{ fontSize: '12px', color: '#6E7B8D', marginTop: '2px' }}>
                      Spent ₹{evt.spent.toLocaleString('en-IN')} / ₹{evt.budget.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {payments.length > 0 && (
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E8E0D5', padding: '22px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', marginBottom: '14px' }}>
                  Booking Payments
                </h3>
                <div style={{ display: 'grid', gap: '12px' }}>
                  {payments.map((pay) => (
                    <div key={pay.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', paddingBottom: '12px', borderBottom: '1px solid #F1ECE4' }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: 600, color: '#252C35' }}>{pay.vendorName}</div>
                        <div style={{ fontSize: '12px', color: '#6E7B8D' }}>
                          {pay.date} · {pay.method.toUpperCase()} · #{pay.receiptNumber}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                          ₹{Number(pay.amount || 0).toLocaleString('en-IN')}
                        </div>
                        <span style={{ fontSize: '11.5px', fontWeight: 600, color: pay.status === 'completed' ? '#059669' : '#D97706' }}>
                          {pay.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
