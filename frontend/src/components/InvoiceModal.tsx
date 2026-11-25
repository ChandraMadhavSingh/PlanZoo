'use client';

import React from 'react';
import { X, Printer, Download, Sparkles, CheckCircle2 } from 'lucide-react';
import { Booking } from '@/lib/types';
import PlanZooLogo from './PlanZooLogo';

interface InvoiceModalProps {
  booking: Booking;
  onClose: () => void;
}

export default function InvoiceModal({ booking, onClose }: InvoiceModalProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: '680px', padding: '36px', backgroundColor: '#FFF' }}
      >
        {/* Top Action Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              className="badge-status-confirmed"
              style={{ padding: '6px 14px', borderRadius: 'var(--radius-pill)', fontSize: '13px', fontWeight: 700 }}
            >
              <CheckCircle2 size={16} /> Official Booking Invoice
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={handlePrint}
              className="btn-secondary"
              style={{ padding: '8px 14px', fontSize: '13px' }}
            >
              <Printer size={15} /> Print / PDF
            </button>
            <button
              onClick={onClose}
              style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--bg-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Invoice Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '24px', borderBottom: '1px solid var(--border-light)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <PlanZooLogo size="sm" variant="theme" showTagline={true} />
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              PlanZoo Escrow Protected Invoicing<br />
              support@planzoo.com • +91 1800 200 9090
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h4 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>{booking.invoiceNumber || 'INV-PLZ-8941'}</h4>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Booking Ref: {booking.bookingCode}</p>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Date: {new Date(booking.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>

        {/* Client & Vendor Info */}
        <div className="responsive-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', padding: '20px 0', borderBottom: '1px solid var(--border-light)' }}>
          <div>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
              Billed To (Customer)
            </span>
            <h5 style={{ fontSize: '15px', fontWeight: 700, marginTop: '4px' }}>{booking.customerName}</h5>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{booking.customerEmail}</p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{booking.customerPhone}</p>
          </div>

          <div>
            <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '0.05em' }}>
              Event Service Vendor
            </span>
            <h5 style={{ fontSize: '15px', fontWeight: 700, marginTop: '4px' }}>{booking.vendorName}</h5>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{booking.vendorCategory}</p>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Location: {booking.location}</p>
            <p style={{ fontSize: '12px', color: 'var(--brand-primary)', fontWeight: 600 }}>
              Event Date: {booking.eventDate} ({booking.timeSlot})
            </p>
          </div>
        </div>

        {/* Itemized Table */}
        <div style={{ padding: '20px 0', width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', minWidth: '320px', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ borderBottom: '1.5px solid var(--border-light)', textAlign: 'left', color: 'var(--text-muted)', textTransform: 'uppercase', fontSize: '11px' }}>
                <th style={{ padding: '8px 0' }}>Description</th>
                <th style={{ padding: '8px 0', textAlign: 'center' }}>Guests</th>
                <th style={{ padding: '8px 0', textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-light)' }}>
                <td style={{ padding: '12px 0' }}>
                  <p style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{booking.serviceTitle || booking.packageSelected?.name || 'Selected Package'}</p>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{booking.packageSelected?.description}</p>
                </td>
                <td style={{ padding: '12px 0', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  {booking.guestCount || 'Standard'}
                </td>
                <td style={{ padding: '12px 0', textAlign: 'right', fontWeight: 600 }}>
                  ₹{booking.basePrice.toLocaleString()}
                </td>
              </tr>

              {booking.addOns && booking.addOns.map((addon, i) => (
                <tr key={i} style={{ borderBottom: '1px solid var(--border-light)' }}>
                  <td style={{ padding: '10px 0', color: 'var(--text-secondary)' }}>+ Addon: {addon.name}</td>
                  <td style={{ padding: '10px 0', textAlign: 'center' }}>-</td>
                  <td style={{ padding: '10px 0', textAlign: 'right' }}>₹{addon.price.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '320px', width: '100%', marginLeft: 'auto', marginTop: '16px', fontSize: '13px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span>Subtotal:</span>
            <span>₹{(booking.basePrice + (booking.addOnTotal || 0)).toLocaleString()}</span>
          </div>

          {booking.discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--emerald-600)', fontWeight: 600 }}>
              <span>Coupon Discount:</span>
              <span>-₹{booking.discount.toLocaleString()}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span>GST (18%):</span>
            <span>₹{booking.tax.toLocaleString()}</span>
          </div>

          <div style={{ height: '1.5px', backgroundColor: 'var(--border-light)', margin: '4px 0' }} />

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>
            <span>Total Amount:</span>
            <span>₹{booking.totalAmount.toLocaleString()}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--emerald-600)', fontWeight: 600 }}>
            <span>Advance Paid:</span>
            <span>₹{booking.advancePaid.toLocaleString()}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', color: booking.remainingDue > 0 ? '#B45309' : 'var(--text-muted)', fontWeight: 700 }}>
            <span>Remaining Balance:</span>
            <span>₹{booking.remainingDue.toLocaleString()}</span>
          </div>
        </div>

        {/* Footer Note */}
        <div style={{ marginTop: '20px', padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-light)', fontSize: '12px', color: 'var(--text-muted)' }}>
          <p>
            <strong>PlanZoo Buyer Escrow:</strong> Your advance is held in escrow and disbursed to {booking.vendorName} upon satisfactory completion of services. For revisions or rescheduling, contact your concierge.
          </p>
        </div>
      </div>
    </div>
  );
}
