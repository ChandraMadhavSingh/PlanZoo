'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Search,
  Plus,
  Edit2,
  Trash2,
  Star,
  CheckCircle2,
  ArrowLeft,
  X,
  User,
  Building2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Review, Vendor } from '@/lib/types';

interface ReviewsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function ReviewsTab({ onBack, showToast }: ReviewsTabProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeReviewId, setActiveReviewId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    vendorId: '',
    customerName: 'Sudhanshu',
    customerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
    rating: 5,
    comment: 'Exceptional service and flawless coordination throughout the entire event!',
    eventType: 'Wedding Ceremony',
    verifiedBooking: true,
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [rList, vList] = await Promise.all([
        api.getReviews().catch(() => [] as Review[]),
        api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]),
      ]);
      setReviews(Array.isArray(rList) ? rList : []);
      setVendors(Array.isArray(vList) ? vList : []);
      if (vList.length > 0 && !formData.vendorId) {
        setFormData((prev) => ({ ...prev, vendorId: vList[0].id }));
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load reviews', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setActiveReviewId(null);
    setFormData({
      vendorId: vendors[0]?.id || '',
      customerName: 'Sudhanshu',
      customerAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
      rating: 5,
      comment: 'Exceptional service and flawless coordination throughout the entire event!',
      eventType: 'Wedding Celebration',
      verifiedBooking: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (r: Review) => {
    setIsEditing(true);
    setActiveReviewId(r.id);
    setFormData({
      vendorId: r.vendorId || '',
      customerName: r.customerName || '',
      customerAvatar: r.customerAvatar || '',
      rating: Number(r.rating) || 5,
      comment: r.comment || '',
      eventType: r.eventType || 'Celebration',
      verifiedBooking: Boolean(r.verifiedBooking),
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName.trim() || !formData.comment.trim()) {
      showToast('Customer name and comment are required', 'error');
      return;
    }

    try {
      if (isEditing && activeReviewId) {
        await api.updateReview(activeReviewId, formData);
        showToast('Review updated and vendor rating recalculated');
      } else {
        await api.createReview(formData);
        showToast('Review published to database successfully');
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save review', 'error');
    }
  };

  const handleDelete = async (r: Review) => {
    if (!window.confirm(`Delete review from "${r.customerName}"? Vendor rating will be automatically recalculated.`)) return;
    try {
      await api.deleteReview(r.id);
      showToast('Review deleted and rating updated');
      setReviews((prev) => prev.filter((item) => item.id !== r.id));
    } catch (err) {
      showToast('Failed to delete review', 'error');
    }
  };

  const filteredReviews = reviews.filter((r) => {
    const vName = vendors.find((v) => v.id === r.vendorId)?.name || '';
    const matchesSearch =
      r.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.comment.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRating =
      ratingFilter === 'all' ||
      (ratingFilter === '5' && Math.round(Number(r.rating)) === 5) ||
      (ratingFilter === '4' && Math.round(Number(r.rating)) === 4) ||
      (ratingFilter === 'low' && Number(r.rating) < 4);
    return matchesSearch && matchesRating;
  });

  return (
    <div>
      {/* Top Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          marginBottom: '20px',
        }}
      >
        <div>
          <button
            onClick={onBack}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E0D5',
              color: '#252C35',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ArrowLeft size={15} color="#722F37" />
            <span>Back to Dashboard</span>
          </button>
          <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '6px' }}>
            <span>Dashboard</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span style={{ color: '#252C35', fontWeight: 700 }}>Reviews & Ratings</span>
          </div>
        </div>

        <button
          onClick={openAddModal}
          disabled={vendors.length === 0}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '10px',
            backgroundColor: '#722F37',
            color: '#FFFFFF',
            fontSize: '13.5px',
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
            boxShadow: '0 2px 4px rgba(114, 47, 55, 0.25)',
          }}
        >
          <Plus size={16} />
          <span>Post Review</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '14px',
          padding: '16px 20px',
          border: '1px solid #E8E0D5',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '12px', flex: 1, minWidth: 'min(100%, 240px)' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: '380px' }}>
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9AA6B7' }} />
            <input
              type="text"
              placeholder="Search customer, comment, vendor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '8px',
                border: '1px solid #E8E0D5',
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>

          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value)}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #E8E0D5',
              fontSize: '13px',
              backgroundColor: '#FFFFFF',
              color: '#252C35',
              fontWeight: 600,
            }}
          >
            <option value="all">All Star Ratings</option>
            <option value="5">5 Stars ★★★★★</option>
            <option value="4">4 Stars ★★★★☆</option>
            <option value="low">3 Stars or Lower</option>
          </select>
        </div>

        <div style={{ fontSize: '13px', color: '#6E7B8D', fontWeight: 600 }}>
          Showing <span style={{ color: '#722F37', fontWeight: 600 }}>{filteredReviews.length}</span> of {reviews.length} reviews
        </div>
      </div>

      {/* Reviews Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(37, 44, 53, 0.03)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAF6F0', borderBottom: '1px solid #E8E0D5', color: '#6E7B8D', fontWeight: 700 }}>
                <th style={{ padding: '14px 18px' }}>Customer & Event</th>
                <th style={{ padding: '14px 18px' }}>Target Vendor</th>
                <th style={{ padding: '14px 18px' }}>Rating</th>
                <th style={{ padding: '14px 18px' }}>Feedback Comment</th>
                <th style={{ padding: '14px 18px' }}>Verified Badge</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    Loading reviews from MySQL database...
                  </td>
                </tr>
              ) : filteredReviews.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    No reviews found matching your search.
                  </td>
                </tr>
              ) : (
                filteredReviews.map((r) => {
                  const targetVendor = vendors.find((v) => v.id === r.vendorId);
                  return (
                    <tr
                      key={r.id}
                      style={{ borderBottom: '1px solid #F1ECE4', transition: 'background-color 0.15s ease' }}
                    >
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 600, color: '#252C35' }}>{r.customerName}</div>
                        <div style={{ fontSize: '11.5px', color: '#6E7B8D' }}>
                          {r.eventType || 'Celebration'}
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 700, color: '#722F37' }}>
                          {targetVendor ? targetVendor.name : r.vendorId}
                        </div>
                        <div style={{ fontSize: '11px', color: '#9AA6B7' }}>
                          {targetVendor ? (targetVendor.location?.city || targetVendor.city || '') : ''}
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#D97706', fontWeight: 700 }}>
                          <Star size={14} fill="#D97706" color="#D97706" />
                          <span>{Number(r.rating).toFixed(1)}</span>
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px', color: '#4A5565', maxWidth: '320px', lineHeight: 1.5 }}>
                        &ldquo;{r.comment}&rdquo;
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            backgroundColor: r.verifiedBooking ? '#DCFCE7' : '#F8F4EE',
                            color: r.verifiedBooking ? '#15803D' : '#6E7B8D',
                            padding: '3px 9px',
                            borderRadius: '9999px',
                            fontSize: '11px',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {r.verifiedBooking && <CheckCircle2 size={12} />}
                          <span>{r.verifiedBooking ? 'Verified Client' : 'General Review'}</span>
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => openEditModal(r)}
                            title="Edit Review"
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              backgroundColor: '#F8F4EE',
                              border: '1px solid #E8E0D5',
                              color: '#722F37',
                              cursor: 'pointer',
                            }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDelete(r)}
                            title="Delete Review"
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              backgroundColor: '#FEF2F2',
                              border: '1px solid #FECACA',
                              color: '#DC2626',
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit / Add Modal */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '520px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #E8E0D5',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '18px 24px',
                borderBottom: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#252C35' }}>
                {isEditing ? 'Moderate Review' : 'Create Customer Review'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Target Vendor *
                </label>
                <select
                  value={formData.vendorId}
                  onChange={(e) => setFormData({ ...formData, vendorId: e.target.value })}
                  disabled={isEditing}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.location?.city || v.city || 'All Cities'})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.customerName}
                    onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Rating (1-5) *
                  </label>
                  <select
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  >
                    <option value={5}>5.0 ★★★★★</option>
                    <option value={4}>4.0 ★★★★☆</option>
                    <option value={3}>3.0 ★★★☆☆</option>
                    <option value={2}>2.0 ★★☆☆☆</option>
                    <option value={1}>1.0 ★☆☆☆☆</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Event Type
                </label>
                <input
                  type="text"
                  value={formData.eventType}
                  onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                  placeholder="e.g. Wedding Reception"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Review Comment *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.comment}
                  onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.verifiedBooking}
                    onChange={(e) => setFormData({ ...formData, verifiedBooking: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Attach &ldquo;Verified Client&rdquo; Trust Badge</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#6E7B8D',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '9px 22px',
                    borderRadius: '8px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isEditing ? 'Save Changes' : 'Publish Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
