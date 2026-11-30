'use client';

import React, { useState } from 'react';
import {
  Ticket,
  Send,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor } from '@/lib/types';

interface VendorRaiseTicketSectionProps {
  vendorUser: any;
  myVendors: Vendor[];
}

const QUERY_CATEGORIES = [
  'General Query',
  'Service Listing & Verification',
  'Subscription & Billing',
  'Technical Support',
  'Account & Profile',
  'Other',
];

export default function VendorRaiseTicketSection({
  vendorUser,
  myVendors,
}: VendorRaiseTicketSectionProps) {
  const [category, setCategory] = useState<string>('General Query');
  const [subject, setSubject] = useState<string>('');
  const [queryText, setQueryText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessNotice(null);

    const trimmedQuery = queryText.trim();
    if (!trimmedQuery) {
      setErrorMessage('Please write your query before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.createVendorQuery({
        vendorUserId: vendorUser?.id,
        vendorName: vendorUser?.name || 'Vendor Partner',
        vendorEmail: vendorUser?.email || '',
        vendorPhone: vendorUser?.phone || '',
        serviceName: myVendors?.[0]?.name || '',
        category,
        subject: subject.trim() || undefined,
        queryText: trimmedQuery,
      });

      setSubject('');
      setQueryText('');
      setCategory('General Query');
      setSuccessNotice(
        `Your query (${created.ticketCode}) has been sent to the PlanZoo Support team. We will contact you by mail or call within 24 hours.`
      );
      setTimeout(() => setSuccessNotice(null), 6000);
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Unable to send your query right now. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '920px', margin: '0 auto' }}>
      {/* Section Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#F8F4EE',
              border: '1px solid #E8E0D5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#722F37',
            }}
          >
            <Ticket size={22} />
          </div>
          <h1
            style={{
              fontSize: '22px',
              fontWeight: 600,
              color: '#252C35',
              margin: 0,
              letterSpacing: '-0.02em',
            }}
          >
            Raise a Ticket
          </h1>
        </div>
      </div>

      {/* Query Submission Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          boxShadow: '0 4px 18px rgba(37, 44, 53, 0.05)',
          padding: '28px',
        }}
      >
        {successNotice && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              fontSize: '13.5px',
              fontWeight: 700,
              marginBottom: '18px',
            }}
          >
            <CheckCircle2 size={18} color="#059669" />
            <span>{successNotice}</span>
          </div>
        )}

        {errorMessage && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '12px 16px',
              borderRadius: '10px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#B91C1C',
              fontSize: '13.5px',
              fontWeight: 700,
              marginBottom: '18px',
            }}
          >
            <AlertCircle size={18} color="#DC2626" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '16px',
            }}
          >
            <div>
              <label
                htmlFor="ticket-category"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#252C35',
                  marginBottom: '6px',
                }}
              >
                Query Category
              </label>
              <select
                id="ticket-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #E8E0D5',
                  backgroundColor: '#FFFFFF',
                  color: '#252C35',
                  fontSize: '14px',
                  fontWeight: 600,
                  outline: 'none',
                }}
              >
                {QUERY_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ticket-subject"
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#252C35',
                  marginBottom: '6px',
                }}
              >
                Subject <span style={{ color: '#94A3B8', fontWeight: 500 }}>(Optional)</span>
              </label>
              <input
                id="ticket-subject"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief title for your query..."
                maxLength={200}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1.5px solid #E8E0D5',
                  backgroundColor: '#FFFFFF',
                  color: '#252C35',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="ticket-query"
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                color: '#252C35',
                marginBottom: '6px',
              }}
            >
              Your Query <span style={{ color: '#DC2626' }}>*</span>
            </label>
            <textarea
              id="ticket-query"
              rows={5}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Write your query or issue in detail..."
              required
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '12px',
                border: '1.5px solid #E8E0D5',
                backgroundColor: '#FAF9F7',
                color: '#252C35',
                fontSize: '14px',
                lineHeight: 1.55,
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              paddingTop: '4px',
            }}
          >
            <button
              type="submit"
              disabled={isSubmitting || !queryText.trim()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '11px 24px',
                borderRadius: '10px',
                border: 'none',
                background: 'linear-gradient(135deg, #722F37 0%, #5A232A 100%)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                cursor: isSubmitting || !queryText.trim() ? 'not-allowed' : 'pointer',
                opacity: isSubmitting || !queryText.trim() ? 0.65 : 1,
                boxShadow: '0 4px 14px rgba(114, 47, 55, 0.28)',
                transition: 'all 0.15s ease',
              }}
            >
              {isSubmitting ? (
                <>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>Sending Query...</span>
                </>
              ) : (
                <>
                  <Send size={16} />
                  <span>Send Query</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
