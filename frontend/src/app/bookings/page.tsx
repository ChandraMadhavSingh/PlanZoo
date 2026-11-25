'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  CalendarCheck,
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  AlertCircle,
  FileText,
  CreditCard,
  MessageSquare,
  Star,
  Printer,
  ChevronRight,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Booking } from '@/lib/types';
import InvoiceModal from '@/components/InvoiceModal';

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [selectedBookingForInvoice, setSelectedBookingForInvoice] = useState<Booking | null>(null);

  useEffect(() => {
    loadBookings();
  }, [filterStatus]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const data = await api.getBookings(filterStatus);
      if (data) setBookings(data);
    } finally {
      setLoading(false);
    }
  };

  const handlePayRemaining = async (bookingId: string, amount: number) => {
    await api.payBookingAdvance(bookingId, amount);
    await loadBookings();
  };

  const getStatusBadge = (status: Booking['bookingStatus']) => {
    switch (status) {
      case 'confirmed':
        return <span className="badge-status badge-status-confirmed"><CheckCircle2 size={13} /> Confirmed</span>;
      case 'completed':
        return <span className="badge-status badge-status-completed"><CheckCircle2 size={13} /> Completed</span>;
      case 'payment_pending':
        return <span className="badge-status badge-status-pending"><AlertCircle size={13} /> Payment Pending</span>;
      case 'cancelled':
        return <span className="badge-status badge-status-cancelled">Cancelled</span>;
      default:
        return <span className="badge-status" style={{ backgroundColor: '#F3F4F6' }}>{status}</span>;
    }
  };

  return (
    <div style={{ paddingTop: '36px', paddingBottom: '96px' }}>
      <div className="container">
        
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '30px', fontWeight: 800, margin: 0 }}>My Bookings & Invoices</h1>
          </div>

          <Link href="/explore" className="btn-primary" style={{ padding: '10px 20px', fontSize: '14px' }}>
            + Book Another Vendor
          </Link>
        </div>

        {/* Filter Status Tabs */}
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '32px' }}>
          {[
            { id: 'all', label: 'All Bookings' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'payment_pending', label: 'Payment Pending' },
            { id: 'completed', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterStatus(tab.id)}
              style={{
                padding: '8px 18px',
                borderRadius: 'var(--radius-pill)',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor: filterStatus === tab.id ? 'var(--brand-primary)' : '#FFF',
                color: filterStatus === tab.id ? '#FFF' : 'var(--text-secondary)',
                border: '1px solid var(--border-light)',
                boxShadow: 'var(--shadow-xs)',
                whiteSpace: 'nowrap',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {[1, 2, 3].map((i) => (
              <div key={i} style={{ height: '180px', borderRadius: 'var(--radius-lg)' }} className="skeleton" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '64px 20px',
              backgroundColor: '#FFF',
              borderRadius: 'var(--radius-xl)',
              border: '1px solid var(--border-light)',
            }}
          >
            <CalendarCheck size={40} color="var(--brand-primary)" style={{ marginBottom: '12px' }} />
            <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '6px' }}>No Bookings in this Category</h3>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              Explore top rated vendors and reserve your celebration dates.
            </p>
            <Link href="/explore" className="btn-primary" style={{ padding: '10px 24px' }}>
              Discover Vendors
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {bookings.map((bkg) => (
              <div
                key={bkg.id}
                style={{
                  backgroundColor: '#FFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                  padding: '24px',
                  boxShadow: 'var(--shadow-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px',
                }}
              >
                {/* Header row */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--border-light)', paddingBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--brand-primary)' }}>
                      #{bkg.bookingCode}
                    </span>
                    <span style={{ color: 'var(--border-light)' }}>|</span>
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                      Booked on {new Date(bkg.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {getStatusBadge(bkg.bookingStatus)}
                  </div>
                </div>

                {/* Details row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) auto', gap: '24px', alignItems: 'center' }} className="booking-content-grid">
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                    <img
                      src={bkg.vendorImage}
                      alt={bkg.vendorName}
                      style={{ width: '80px', height: '80px', borderRadius: 'var(--radius-md)', objectFit: 'cover' }}
                    />
                    <div>
                      <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--brand-primary)', fontWeight: 700 }}>
                        {bkg.vendorCategory}
                      </span>
                      <h3 style={{ fontSize: '18px', fontWeight: 800 }}>{bkg.vendorName}</h3>
                      <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '2px' }}>
                        {bkg.serviceTitle}
                      </p>

                      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Calendar size={13} color="var(--brand-primary)" /> {bkg.eventDate}
                        </span>
                        <span>•</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Clock size={13} color="var(--brand-primary)" /> {bkg.timeSlot}
                        </span>
                        <span>•</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} color="var(--brand-primary)" /> {bkg.location}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Financial summary & Action Buttons */}
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }} className="booking-financial-col">
                    <div>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Total Booking Value</span>
                      <span style={{ fontSize: '20px', fontWeight: 800 }}>₹{bkg.totalAmount.toLocaleString()}</span>
                    </div>

                    <div style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                      Advance Paid: ₹{bkg.advancePaid.toLocaleString()}
                    </div>

                    {bkg.remainingDue > 0 && (
                      <div style={{ fontSize: '12px', color: '#D97706', fontWeight: 600 }}>
                        Remaining Due: ₹{bkg.remainingDue.toLocaleString()}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }} className="booking-actions-row">
                      <button
                        onClick={() => setSelectedBookingForInvoice(bkg)}
                        className="btn-secondary"
                        style={{ padding: '6px 14px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
                      >
                        <FileText size={13} /> Invoice
                      </button>

                      <Link
                        href="/messages"
                        className="btn-secondary"
                        style={{ padding: '6px 14px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
                      >
                        <MessageSquare size={13} /> Chat
                      </Link>

                      {bkg.remainingDue > 0 && (
                        <button
                          onClick={() => handlePayRemaining(bkg.id, bkg.remainingDue)}
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
                        >
                          <CreditCard size={13} /> Pay Balance
                        </button>
                      )}

                      {bkg.bookingStatus === 'completed' && (
                        <Link
                          href="/reviews"
                          className="btn-primary"
                          style={{ padding: '6px 14px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
                        >
                          <Star size={13} /> Review Vendor
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Invoice Modal Preview */}
      {selectedBookingForInvoice && (
        <InvoiceModal
          booking={selectedBookingForInvoice}
          onClose={() => setSelectedBookingForInvoice(null)}
        />
      )}
    </div>
  );
}
