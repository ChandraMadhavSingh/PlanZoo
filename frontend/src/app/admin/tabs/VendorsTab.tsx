'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Star,
  MapPin,
  Phone,
  Mail,
  ArrowLeft,
  X,
  ExternalLink,
  Ban,
  Play,
  UserCheck,
  User,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, Category, UserProfile } from '@/lib/types';

interface VendorsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function VendorsTab({ onBack, showToast }: VendorsTabProps) {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendorUsers, setVendorUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');

  // Suspend Service Modal states
  const [suspendModalVendor, setSuspendModalVendor] = useState<Vendor | null>(null);
  const [suspensionReasonInput, setSuspensionReasonInput] = useState('');
  const [isSubmittingSuspension, setIsSubmittingSuspension] = useState(false);

  // Change Owner Name Modal states
  const [ownerModalVendor, setOwnerModalVendor] = useState<Vendor | null>(null);
  const [newOwnerNameInput, setNewOwnerNameInput] = useState('');
  const [selectedOwnerUserId, setSelectedOwnerUserId] = useState('');
  const [isSubmittingOwner, setIsSubmittingOwner] = useState(false);

  // Add / Edit Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeVendorId, setActiveVendorId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    businessOwner: '',
    category: 'Venues',
    subcategory: '',
    startingPrice: 25000,
    priceUnit: 'per event',
    city: 'Bhilai',
    area: '',
    pincode: '490006',
    contactPhone: '+91 98765 43210',
    contactEmail: '',
    about: '',
    coverImage: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
    verified: true,
    featured: false,
    badge: 'Verified Partner',
    aadhaarNumber: '',
    aadhaarCardUrl: '',
    panNumber: '',
    panCardUrl: '',
    serviceStatus: 'active' as 'active' | 'suspended',
    suspensionReason: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [vList, cList, uList] = await Promise.all([
        api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]),
        api.getCategories().catch(() => [] as Category[]),
        api.getVendorUsers().catch(() => [] as UserProfile[]),
      ]);
      setVendors(Array.isArray(vList) ? vList : []);
      setCategories(Array.isArray(cList) ? cList : []);
      setVendorUsers(Array.isArray(uList) ? uList : []);
    } catch (err) {
      console.error(err);
      showToast('Failed to load vendors', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setActiveVendorId(null);
    setFormData({
      name: '',
      businessOwner: '',
      category: categories[0]?.name || 'Venues',
      subcategory: '',
      startingPrice: 25000,
      priceUnit: 'per event',
      city: 'Bhilai',
      area: '',
      pincode: '490006',
      contactPhone: '+91 98765 43210',
      contactEmail: '',
      about: '',
      coverImage: 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80',
      verified: true,
      featured: false,
      badge: 'Verified Partner',
      aadhaarNumber: '',
      aadhaarCardUrl: '',
      panNumber: '',
      panCardUrl: '',
      serviceStatus: 'active',
      suspensionReason: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (vendor: Vendor) => {
    setIsEditing(true);
    setActiveVendorId(vendor.id);
    const isSusp = Boolean(vendor.isSuspended || vendor.serviceStatus === 'suspended');
    setFormData({
      name: vendor.name || '',
      businessOwner: (vendor as any).businessOwner || (vendor as any).business_owner || '',
      category: vendor.category || 'Venues',
      subcategory: vendor.subcategory || '',
      startingPrice: Number(vendor.startingPrice) || 25000,
      priceUnit: vendor.priceUnit || 'per event',
      city: vendor.location?.city || vendor.city || 'Bhilai',
      area: vendor.location?.area || vendor.area || '',
      pincode: (vendor as any).pincode || '490006',
      contactPhone: vendor.contactPhone || '',
      contactEmail: vendor.contactEmail || '',
      about: vendor.about || '',
      coverImage: vendor.coverImage || '',
      verified: Boolean(vendor.verified),
      featured: Boolean(vendor.featured),
      badge: vendor.badge || 'Verified Partner',
      aadhaarNumber: vendor.aadhaarNumber || '',
      aadhaarCardUrl: vendor.aadhaarCardUrl || '',
      panNumber: vendor.panNumber || '',
      panCardUrl: vendor.panCardUrl || '',
      serviceStatus: isSusp ? 'suspended' : 'active',
      suspensionReason: vendor.suspensionReason || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Vendor name is required', 'error');
      return;
    }

    try {
      const isSuspended = formData.serviceStatus === 'suspended';
      const payload: any = {
        ...formData,
        isSuspended,
        isLive: !isSuspended,
        serviceStatus: formData.serviceStatus,
        suspensionReason: isSuspended ? (formData.suspensionReason.trim() || 'Suspended by admin') : null,
      };

      if (isEditing && activeVendorId) {
        await api.updateVendor(activeVendorId, payload);
        showToast(`Vendor "${formData.name}" updated successfully`);
      } else {
        await api.createVendor(payload);
        showToast(`Vendor "${formData.name}" added successfully`);
      }
      setIsModalOpen(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      showToast(err?.message || 'Error saving vendor', 'error');
    }
  };

  // Suspend Service modal handlers
  const openSuspendModal = (vendor: Vendor) => {
    setSuspendModalVendor(vendor);
    setSuspensionReasonInput(vendor.suspensionReason || 'Service suspended by admin');
  };

  const handleConfirmSuspend = async () => {
    if (!suspendModalVendor) return;
    setIsSubmittingSuspension(true);
    try {
      const reason = suspensionReasonInput.trim() || 'Service suspended by administrator';
      await api.suspendVendorService(suspendModalVendor.id, true, reason);
      showToast(`Service "${suspendModalVendor.name}" has been suspended`, 'info');
      setSuspendModalVendor(null);
      await loadData();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to suspend vendor service', 'error');
    } finally {
      setIsSubmittingSuspension(false);
    }
  };

  const handleReactivateService = async (vendor: Vendor) => {
    try {
      await api.suspendVendorService(vendor.id, false);
      showToast(`Service "${vendor.name}" reactivated and live!`, 'success');
      await loadData();
    } catch (err) {
      console.error(err);
      showToast('Failed to reactivate vendor service', 'error');
    }
  };

  // Change Owner Modal handlers
  const openChangeOwnerModal = (vendor: Vendor) => {
    setOwnerModalVendor(vendor);
    const currentOwner = (vendor as any).businessOwner || (vendor as any).business_owner || '';
    setNewOwnerNameInput(currentOwner);

    const matchedUser = vendorUsers.find(
      (u) => u.name.toLowerCase() === currentOwner.toLowerCase() || (u.email && u.email.toLowerCase() === currentOwner.toLowerCase())
    );
    setSelectedOwnerUserId(matchedUser ? matchedUser.id : '');
  };

  const handleSaveOwner = async () => {
    if (!ownerModalVendor) return;
    setIsSubmittingOwner(true);
    try {
      const updatedName = newOwnerNameInput.trim();
      await api.updateVendorOwner(ownerModalVendor.id, updatedName);
      showToast(`Owner updated to "${updatedName || 'Not Assigned'}" for ${ownerModalVendor.name}`, 'success');
      setOwnerModalVendor(null);
      await loadData();
    } catch (err) {
      console.error(err);
      showToast('Failed to update owner name', 'error');
    } finally {
      setIsSubmittingOwner(false);
    }
  };

  const handleDelete = async (vendor: Vendor) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${vendor.name}" from the database? This cannot be undone.`)) {
      return;
    }
    try {
      await api.deleteVendor(vendor.id);
      showToast(`Vendor "${vendor.name}" deleted successfully`);
      setVendors((prev) => prev.filter((v) => v.id !== vendor.id));
    } catch (err) {
      console.error(err);
      showToast('Failed to delete vendor', 'error');
    }
  };

  const toggleVerified = async (vendor: Vendor) => {
    const nextState = !vendor.verified;
    try {
      await api.updateVendor(vendor.id, {
        verified: nextState,
        badge: nextState ? 'Verified Partner' : 'Pending Review',
      });
      setVendors((prev) =>
        prev.map((v) => (v.id === vendor.id ? { ...v, verified: nextState, badge: nextState ? 'Verified Partner' : 'Pending Review' } : v))
      );
      showToast(`${vendor.name} is now ${nextState ? 'Verified' : 'Unverified'}`);
    } catch (err) {
      showToast('Failed to update status', 'error');
    }
  };

  const filteredVendors = vendors.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ((v as any).businessOwner || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (v.location?.city || v.city || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || v.category.toLowerCase() === selectedCategory.toLowerCase();
    const isSusp = Boolean(v.isSuspended || v.serviceStatus === 'suspended');
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && !isSusp) ||
      (statusFilter === 'suspended' && isSusp);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  return (
    <div>
      {/* Top Breadcrumb & Actions */}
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
              boxShadow: '0 1px 2px rgba(37, 44, 53, 0.04)',
            }}
          >
            <ArrowLeft size={15} color="#722F37" />
            <span>Back to Dashboard</span>
          </button>
          <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '6px' }}>
            <span>Dashboard</span>
            <span style={{ margin: '0 6px' }}>/</span>
            <span style={{ color: '#252C35', fontWeight: 700 }}>Vendors Directory</span>
          </div>
        </div>

        <button
          onClick={openAddModal}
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
          <span>Add New Vendor</span>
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
          <div
            style={{
              position: 'relative',
              flex: '1 1 200px',
              maxWidth: '380px',
            }}
          >
            <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9AA6B7' }} />
            <input
              type="text"
              placeholder="Search vendor name, owner name, city, category..."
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
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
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
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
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
            <option value="all">All Service Status</option>
            <option value="active">Active Services Only</option>
            <option value="suspended">Suspended Services Only</option>
          </select>
        </div>

        <div style={{ fontSize: '13px', fontWeight: 600, color: '#6E7B8D' }}>
          Showing <span style={{ color: '#722F37', fontWeight: 800 }}>{filteredVendors.length}</span> of {vendors.length} vendors
        </div>
      </div>

      {/* Vendors Table */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid #E8E0D5',
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(37, 44, 53, 0.03)',
        }}
      >
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          <table style={{ width: '100%', minWidth: '980px', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FAF6F0', borderBottom: '1px solid #E8E0D5', color: '#6E7B8D', fontWeight: 700 }}>
                <th style={{ padding: '14px 18px' }}>Vendor & Business</th>
                <th style={{ padding: '14px 18px' }}>Owner Name</th>
                <th style={{ padding: '14px 18px' }}>Category</th>
                <th style={{ padding: '14px 18px' }}>Location</th>
                <th style={{ padding: '14px 18px' }}>Starting Price</th>
                <th style={{ padding: '14px 18px' }}>Rating</th>
                <th style={{ padding: '14px 18px' }}>Service Status</th>
                <th style={{ padding: '14px 18px' }}>Verification</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    Loading vendors from MySQL database...
                  </td>
                </tr>
              ) : filteredVendors.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    No vendors found matching your criteria.
                  </td>
                </tr>
              ) : (
                filteredVendors.map((vendor) => {
                  const isSuspended = Boolean(vendor.isSuspended || vendor.serviceStatus === 'suspended');
                  const ownerName = (vendor as any).businessOwner || (vendor as any).business_owner;

                  return (
                    <tr
                      key={vendor.id}
                      style={{
                        borderBottom: '1px solid #F1ECE4',
                        backgroundColor: isSuspended ? '#FFFDF8' : 'transparent',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <div
                            style={{
                              width: '42px',
                              height: '42px',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              backgroundColor: '#E8E0D5',
                              flexShrink: 0,
                            }}
                          >
                            <img
                              src={vendor.coverImage || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=100&q=80'}
                              alt={vendor.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: '#252C35', fontSize: '14px' }}>{vendor.name}</div>
                            <div style={{ fontSize: '11.5px', color: '#6E7B8D' }}>
                              {ownerName ? `Owner: ${ownerName}` : vendor.contactPhone || 'No phone'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Owner Name Column */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '26px',
                              height: '26px',
                              borderRadius: '50%',
                              backgroundColor: '#F8F4EE',
                              border: '1px solid #E8E0D5',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#722F37',
                              fontWeight: 800,
                              fontSize: '11.5px',
                              flexShrink: 0,
                            }}
                          >
                            {(ownerName || 'O').charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: 700, color: '#252C35', fontSize: '13px' }}>
                            {ownerName || (
                              <span style={{ color: '#9AA6B7', fontWeight: 500, fontStyle: 'italic' }}>Not assigned</span>
                            )}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            backgroundColor: '#F8F4EE',
                            border: '1px solid #E8E0D5',
                            color: '#722F37',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                          }}
                        >
                          {vendor.category}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px', color: '#4A5565' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} color="#9AA6B7" />
                          <span>
                            {vendor.location?.city || vendor.city || 'Bhilai'}
                            {(vendor.location?.area || vendor.area) ? `, ${vendor.location?.area || vendor.area}` : ''}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: '14px 18px', fontWeight: 800, color: '#252C35' }}>
                        ₹{Number(vendor.startingPrice || 0).toLocaleString()}
                        <span style={{ fontSize: '11px', fontWeight: 500, color: '#9AA6B7', marginLeft: '4px' }}>
                          /{vendor.priceUnit || 'event'}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#D97706', fontWeight: 700 }}>
                          <Star size={14} fill="#D97706" color="#D97706" />
                          <span>{vendor.rating ? Number(vendor.rating).toFixed(1) : '5.0'}</span>
                          <span style={{ fontSize: '11px', color: '#9AA6B7', fontWeight: 500 }}>({vendor.reviewCount || 0})</span>
                        </div>
                      </td>

                      {/* Service Status Column */}
                      <td style={{ padding: '14px 18px' }}>
                        {isSuspended ? (
                          <div>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '4px 10px',
                                borderRadius: '9999px',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                backgroundColor: '#FEF3C7',
                                border: '1px solid #FDE68A',
                                color: '#B45309',
                              }}
                            >
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#D97706' }} />
                              Service Suspended
                            </span>
                            {vendor.suspensionReason && (
                              <div
                                style={{
                                  fontSize: '10.5px',
                                  color: '#92400E',
                                  marginTop: '3px',
                                  maxWidth: '140px',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                                title={vendor.suspensionReason}
                              >
                                {vendor.suspensionReason}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '4px 10px',
                              borderRadius: '9999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              backgroundColor: '#DCFCE7',
                              border: '1px solid #BBF7D0',
                              color: '#15803D',
                            }}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
                            Active
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <button
                          onClick={() => toggleVerified(vendor)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '9999px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            border: vendor.verified ? '1px solid #BBF7D0' : '1px solid #FEF08A',
                            backgroundColor: vendor.verified ? '#DCFCE7' : '#FEF9C3',
                            color: vendor.verified ? '#15803D' : '#A16207',
                          }}
                        >
                          {vendor.verified ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                          <span>{vendor.verified ? 'Verified' : 'Pending'}</span>
                        </button>
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'nowrap' }}>
                          <button
                            type="button"
                            onClick={() => openEditModal(vendor)}
                            title="Edit Vendor Details"
                            style={{
                              padding: '6px 10px',
                              minWidth: '34px',
                              height: '32px',
                              borderRadius: '6px',
                              backgroundColor: '#F8F4EE',
                              border: '1px solid #E8E0D5',
                              color: '#722F37',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Edit2 size={14} />
                          </button>

                          {/* Suspend / Reactivate Service Button */}
                          {isSuspended ? (
                            <button
                              type="button"
                              onClick={() => handleReactivateService(vendor)}
                              title="Reactivate Service (Make this listing live)"
                              style={{
                                padding: '6px 10px',
                                minWidth: '34px',
                                height: '32px',
                                borderRadius: '6px',
                                backgroundColor: '#ECFDF5',
                                border: '1px solid #A7F3D0',
                                color: '#059669',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                flexShrink: 0,
                              }}
                            >
                              <Play size={14} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openSuspendModal(vendor)}
                              title="Suspend Service (Pause this specific listing)"
                              style={{
                                padding: '6px 10px',
                                minWidth: '34px',
                                height: '32px',
                                borderRadius: '6px',
                                backgroundColor: '#FFFBEB',
                                border: '1px solid #FDE68A',
                                color: '#D97706',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px',
                                flexShrink: 0,
                              }}
                            >
                              <Ban size={14} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(vendor)}
                            title="Delete Vendor"
                            style={{
                              padding: '6px 10px',
                              minWidth: '34px',
                              height: '32px',
                              borderRadius: '6px',
                              backgroundColor: '#FEF2F2',
                              border: '1px solid #FECACA',
                              color: '#DC2626',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <Trash2 size={14} />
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

      {/* Add / Edit Modal */}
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
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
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
              <h2 style={{ margin: 0, fontSize: '18px', fontWeight: 800, color: '#252C35' }}>
                {isEditing ? 'Edit Vendor Service' : 'Add New Vendor Service'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Business / Service Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                    placeholder="e.g. Royal Palace Banquet"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Business Owner Name
                  </label>
                  {vendorUsers.length > 0 && (
                    <select
                      onChange={(e) => {
                        const uId = e.target.value;
                        if (uId) {
                          const found = vendorUsers.find((u) => u.id === uId);
                          if (found) {
                            setFormData((prev) => ({
                              ...prev,
                              businessOwner: found.name,
                              contactEmail: prev.contactEmail || found.email || '',
                              contactPhone: prev.contactPhone || found.phone || '',
                            }));
                          }
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '6px 10px',
                        borderRadius: '6px',
                        border: '1px solid #E2E8F0',
                        fontSize: '11.5px',
                        backgroundColor: '#F8FAFC',
                        marginBottom: '6px',
                        color: '#475569',
                      }}
                    >
                      <option value="">-- Choose from registered vendor accounts --</option>
                      {vendorUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.email || u.phone})
                        </option>
                      ))}
                    </select>
                  )}
                  <input
                    type="text"
                    value={formData.businessOwner}
                    onChange={(e) => setFormData({ ...formData, businessOwner: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                    placeholder="e.g. Chandra Singh"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Category *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Subcategory
                  </label>
                  <input
                    type="text"
                    value={formData.subcategory}
                    onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                    placeholder="e.g. Banquet Halls"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Starting Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.startingPrice}
                    onChange={(e) => setFormData({ ...formData, startingPrice: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Price Unit
                  </label>
                  <input
                    type="text"
                    value={formData.priceUnit}
                    onChange={(e) => setFormData({ ...formData, priceUnit: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                    placeholder="e.g. per event / per plate"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Area / Locality
                  </label>
                  <input
                    type="text"
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Pincode
                  </label>
                  <input
                    type="text"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Contact Phone
                  </label>
                  <input
                    type="text"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={formData.contactEmail}
                    onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Cover Image URL
                </label>
                <input
                  type="text"
                  value={formData.coverImage}
                  onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  About & Description
                </label>
                <textarea
                  rows={3}
                  value={formData.about}
                  onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              {/* KYC Verification Documents (Aadhaar & PAN) */}
              <div
                style={{
                  backgroundColor: '#F8FAFC',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  padding: '14px 16px',
                  marginBottom: '18px',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#1E293B', marginBottom: '10px' }}>
                  KYC Verification Documents
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      Aadhaar Number
                    </label>
                    <input
                      type="text"
                      value={formData.aadhaarNumber || ''}
                      onChange={(e) => setFormData({ ...formData, aadhaarNumber: e.target.value })}
                      placeholder="XXXX XXXX XXXX"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12.5px', fontFamily: 'monospace' }}
                    />
                    {formData.aadhaarCardUrl && (
                      <div style={{ marginTop: '6px' }}>
                        <a href={formData.aadhaarCardUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '11.5px', color: '#2563EB', fontWeight: 600 }}>
                          View Uploaded Aadhaar Card
                        </a>
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                      PAN Card Number
                    </label>
                    <input
                      type="text"
                      value={formData.panNumber || ''}
                      onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                      placeholder="ABCDE1234F"
                      style={{ width: '100%', padding: '8px 10px', borderRadius: '6px', border: '1px solid #CBD5E1', fontSize: '12.5px', fontFamily: 'monospace', textTransform: 'uppercase' }}
                    />
                    {formData.panCardUrl && (
                      <div style={{ marginTop: '6px' }}>
                        <a href={formData.panCardUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: '11.5px', color: '#D97706', fontWeight: 600 }}>
                          View Uploaded PAN Card
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Service Status & Suspension Settings */}
              <div
                style={{
                  backgroundColor: formData.serviceStatus === 'suspended' ? '#FFFBEB' : '#F8FAFC',
                  borderRadius: '10px',
                  border: formData.serviceStatus === 'suspended' ? '1px solid #FDE68A' : '1px solid #E2E8F0',
                  padding: '14px 16px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#334155', marginBottom: '5px' }}>
                      Service Listing Status
                    </label>
                    <select
                      value={formData.serviceStatus}
                      onChange={(e) => setFormData({ ...formData, serviceStatus: e.target.value as any })}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '12.5px',
                        backgroundColor: '#FFFFFF',
                        fontWeight: 600,
                      }}
                    >
                      <option value="active">Active (Visible & Bookable by Clients)</option>
                      <option value="suspended">Suspended (Pause & Hide this service)</option>
                    </select>
                    <div style={{ fontSize: '11px', color: '#64748B', marginTop: '4px' }}>
                      {formData.serviceStatus === 'suspended'
                        ? '⚠️ Pausing only this vendor service listing. Vendor account remains active.'
                        : '✓ Live on PlanZoo customer portal searches and listings.'}
                    </div>
                  </div>

                  {formData.serviceStatus === 'suspended' && (
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#92400E', marginBottom: '5px' }}>
                        Service Suspension Reason
                      </label>
                      <input
                        type="text"
                        value={formData.suspensionReason}
                        onChange={(e) => setFormData({ ...formData, suspensionReason: e.target.value })}
                        placeholder="e.g. KYC verification review / vendor request"
                        style={{
                          width: '100%',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          border: '1px solid #FDE68A',
                          fontSize: '12.5px',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.verified}
                    onChange={(e) => setFormData({ ...formData, verified: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Verified Partner Badge</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.featured}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Featured on Homepage</span>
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
                  {isEditing ? 'Save Changes' : 'Create Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Change / Assign Owner Modal */}
      {ownerModalVendor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 1100,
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
              maxWidth: '480px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #E8E0D5',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid #E8E0D5',
                backgroundColor: '#FAF6F0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#F8F4EE',
                    color: '#722F37',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <UserCheck size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#252C35' }}>
                    Assign / Change Owner Name
                  </h3>
                  <div style={{ fontSize: '11.5px', color: '#6E7B8D' }}>
                    Service: <strong>{ownerModalVendor.name}</strong>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOwnerModalVendor(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#4A5565', marginBottom: '5px' }}>
                  Quick Select from Registered Vendor Accounts
                </label>
                <select
                  value={selectedOwnerUserId}
                  onChange={(e) => {
                    const uId = e.target.value;
                    setSelectedOwnerUserId(uId);
                    if (uId && uId !== 'custom') {
                      const matched = vendorUsers.find((u) => u.id === uId);
                      if (matched) {
                        setNewOwnerNameInput(matched.name);
                      }
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E8E0D5',
                    fontSize: '13px',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <option value="">-- Choose Registered Vendor --</option>
                  {vendorUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email || u.phone})
                    </option>
                  ))}
                  <option value="custom">-- Custom Name / Other --</option>
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#4A5565', marginBottom: '5px' }}>
                  Owner Name *
                </label>
                <input
                  type="text"
                  value={newOwnerNameInput}
                  onChange={(e) => setNewOwnerNameInput(e.target.value)}
                  placeholder="e.g. Chandra Singh"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E8E0D5',
                    fontSize: '13px',
                  }}
                />
                <div style={{ fontSize: '11px', color: '#6E7B8D', marginTop: '4px' }}>
                  This links the business service to the responsible owner and displays in the directory.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setOwnerModalVendor(null)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#6E7B8D',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12.5px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveOwner}
                  disabled={isSubmittingOwner || !newOwnerNameInput.trim()}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: isSubmittingOwner ? 'wait' : 'pointer',
                    fontSize: '12.5px',
                    opacity: !newOwnerNameInput.trim() ? 0.6 : 1,
                  }}
                >
                  {isSubmittingOwner ? 'Updating...' : 'Save Owner Name'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Vendor Service Modal */}
      {suspendModalVendor && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(37, 44, 53, 0.55)',
            backdropFilter: 'blur(3px)',
            zIndex: 1100,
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
              maxWidth: '500px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              border: '1px solid #E8E0D5',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid #FDE68A',
                backgroundColor: '#FEF3C7',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#FDE68A',
                    color: '#B45309',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ban size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800, color: '#92400E' }}>
                    Suspend Vendor Service
                  </h3>
                  <div style={{ fontSize: '11.5px', color: '#B45309' }}>
                    Service: <strong>{suspendModalVendor.name}</strong>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSuspendModalVendor(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#92400E' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              <div
                style={{
                  backgroundColor: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  marginBottom: '16px',
                  fontSize: '12.5px',
                  color: '#92400E',
                  lineHeight: '1.5',
                }}
              >
                <strong>Note:</strong> Suspending this service will hide <strong>{suspendModalVendor.name}</strong> from customer search results and directory listings.
                <div style={{ marginTop: '4px', fontSize: '11.5px', color: '#B45309' }}>
                  ✓ This suspends <strong>only this service</strong>; the vendor user account and other services are unaffected.
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Quick Preset Reasons:
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                  {[
                    'KYC Document Review',
                    'Service Quality Review',
                    'Pricing Discrepancy',
                    'Temporary Vendor Request',
                    'Policy Violation',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSuspensionReasonInput(preset)}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '6px',
                        border: suspensionReasonInput === preset ? '1px solid #D97706' : '1px solid #E2E8F0',
                        backgroundColor: suspensionReasonInput === preset ? '#FEF3C7' : '#F8FAFC',
                        color: suspensionReasonInput === preset ? '#92400E' : '#475569',
                        fontSize: '11px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={suspensionReasonInput}
                  onChange={(e) => setSuspensionReasonInput(e.target.value)}
                  placeholder="Enter reason for service suspension (visible to admins and in vendor audit logs)..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E8E0D5',
                    fontSize: '12.5px',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setSuspendModalVendor(null)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8E0D5',
                    color: '#6E7B8D',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '12.5px',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSuspend}
                  disabled={isSubmittingSuspension}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    backgroundColor: '#D97706',
                    border: 'none',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    cursor: isSubmittingSuspension ? 'wait' : 'pointer',
                    fontSize: '12.5px',
                  }}
                >
                  {isSubmittingSuspension ? 'Suspending...' : 'Suspend Service'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
