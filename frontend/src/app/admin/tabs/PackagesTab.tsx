'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  X,
  Layers,
  Sparkles,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, VendorPackage } from '@/lib/types';

interface PackagesTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function PackagesTab({ onBack, showToast }: PackagesTabProps) {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState<string>('');
  const [packages, setPackages] = useState<VendorPackage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activePackageId, setActivePackageId] = useState<string | null>(null);
  const [targetVendorId, setTargetVendorId] = useState<string>('');
  const [formData, setFormData] = useState({
    name: '',
    price: 35000,
    description: '',
    popular: true,
    isLive: true,
    featuresText: 'Full Day Booking\nDedicated Coordinator\nSound & Lighting Included',
    video: '',
  });

  const loadVendors = async () => {
    setIsLoading(true);
    try {
      const vList = await api.getVendors({ liveOnly: false }).catch(() => [] as Vendor[]);
      setVendors(Array.isArray(vList) ? vList : []);
      if (vList && vList.length > 0) {
        setSelectedVendorId(vList[0].id);
        await loadPackagesForVendor(vList[0].id);
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load vendors', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPackagesForVendor = async (vId: string) => {
    try {
      const res = await api.getVendorPackages(vId).catch(() => [] as VendorPackage[]);
      setPackages(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error(err);
      setPackages([]);
    }
  };

  useEffect(() => {
    loadVendors();
  }, []);

  const handleSelectVendor = async (vId: string) => {
    setSelectedVendorId(vId);
    await loadPackagesForVendor(vId);
  };

  const openAddModal = () => {
    setIsEditing(false);
    setActivePackageId(null);
    setTargetVendorId(selectedVendorId || vendors[0]?.id || '');
    setFormData({
      name: '',
      price: 35000,
      description: '',
      popular: true,
      isLive: true,
      featuresText: 'High Definition Coverage\nPre-event Consultation\nFast Delivery Guarantee',
      video: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (pkg: VendorPackage) => {
    setIsEditing(true);
    setActivePackageId(pkg.id);
    setTargetVendorId(selectedVendorId);
    setFormData({
      name: pkg.name || '',
      price: Number(pkg.price) || 0,
      description: pkg.description || '',
      popular: Boolean(pkg.popular),
      isLive: pkg.isLive !== false,
      featuresText: Array.isArray(pkg.features) ? pkg.features.join('\n') : '',
      video: (pkg as any).video || '',
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Package name is required', 'error');
      return;
    }
    const features = formData.featuresText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    const payload = {
      name: formData.name,
      price: Number(formData.price) || 0,
      description: formData.description,
      popular: formData.popular,
      isLive: formData.isLive,
      features,
      video: formData.video,
    };

    try {
      if (isEditing && activePackageId) {
        await api.updateVendorPackage(targetVendorId, activePackageId, payload);
        showToast(`Package "${formData.name}" updated successfully`);
      } else {
        await api.createVendorPackage(targetVendorId, payload);
        showToast(`Package "${formData.name}" added successfully`);
      }
      setIsModalOpen(false);
      await loadPackagesForVendor(targetVendorId);
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save package', 'error');
    }
  };

  const handleDelete = async (pkg: VendorPackage) => {
    if (!window.confirm(`Delete package "${pkg.name}" permanently from database?`)) return;
    try {
      await api.deleteVendorPackage(selectedVendorId, pkg.id);
      showToast(`Package "${pkg.name}" deleted`);
      setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
    } catch (err) {
      showToast('Failed to delete package', 'error');
    }
  };

  const toggleIsLive = async (pkg: VendorPackage) => {
    const nextLive = !pkg.isLive;
    try {
      await api.updateVendorPackage(selectedVendorId, pkg.id, { isLive: nextLive });
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? { ...p, isLive: nextLive } : p)));
      showToast(`${pkg.name} is now ${nextLive ? 'Live in catalog' : 'Hidden'}`);
    } catch {
      showToast('Failed to toggle live state', 'error');
    }
  };

  const filteredPackages = packages.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentVendor = vendors.find((v) => v.id === selectedVendorId);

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
            <span style={{ color: '#252C35', fontWeight: 700 }}>Subservices & Packages</span>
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
          <span>Add New Package</span>
        </button>
      </div>

      {/* Vendor Selector & Search */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#4A5565' }}>Select Vendor:</span>
            <select
              value={selectedVendorId}
              onChange={(e) => handleSelectVendor(e.target.value)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #E8E0D5',
                fontSize: '13px',
                fontWeight: 600,
                color: '#252C35',
                backgroundColor: '#FAF6F0',
              }}
            >
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.category} - {v.location?.city || v.city || 'Bhilai'})
                </option>
              ))}
            </select>
          </div>

          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#9AA6B7' }} />
            <input
              type="text"
              placeholder="Filter packages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 32px',
                borderRadius: '8px',
                border: '1px solid #E8E0D5',
                fontSize: '13px',
                outline: 'none',
              }}
            />
          </div>
        </div>

        <div style={{ fontSize: '13px', color: '#6E7B8D', fontWeight: 600 }}>
          {filteredPackages.length} package(s) configured for <span style={{ color: '#722F37', fontWeight: 800 }}>{currentVendor?.name || 'Selected Vendor'}</span>
        </div>
      </div>

      {/* Packages Grid */}
      {isLoading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>Loading packages from MySQL...</div>
      ) : filteredPackages.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1.5px dashed #E8E0D5',
            padding: '48px 24px',
            textAlign: 'center',
            color: '#6E7B8D',
          }}
        >
          <Layers size={36} color="#9AA6B7" style={{ margin: '0 auto 12px auto' }} />
          <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: '0 0 6px 0' }}>
            No packages added yet
          </h3>
          <p style={{ fontSize: '13px', margin: '0 0 16px 0' }}>
            Create subservice packages for this vendor to make them bookable by customers.
          </p>
          <button
            onClick={openAddModal}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            + Create First Package
          </button>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
            gap: '16px',
          }}
        >
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: pkg.popular ? '1.5px solid #E8E0D5' : '1px solid #E8E0D5',
                padding: '20px',
                boxShadow: '0 2px 5px rgba(37,44,53,0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#252C35' }}>
                    {pkg.name}
                  </h3>
                  {pkg.popular && (
                    <span
                      style={{
                        backgroundColor: '#FEF3C7',
                        color: '#B45309',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '9999px',
                      }}
                    >
                      ★ Most Popular
                    </span>
                  )}
                </div>

                <div style={{ fontSize: '22px', fontWeight: 800, color: '#722F37', marginBottom: '10px' }}>
                  ₹{Number(pkg.price).toLocaleString()}
                </div>

                {pkg.description && (
                  <p style={{ fontSize: '12.5px', color: '#6E7B8D', lineHeight: 1.5, marginBottom: '12px' }}>
                    {pkg.description}
                  </p>
                )}

                {Array.isArray(pkg.features) && pkg.features.length > 0 && (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: '#9AA6B7', marginBottom: '6px' }}>
                      Included Features
                    </div>
                    <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '12.5px', color: '#4A5565', lineHeight: 1.6 }}>
                      {pkg.features.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div
                style={{
                  borderTop: '1px solid #F1ECE4',
                  paddingTop: '14px',
                  marginTop: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <button
                  onClick={() => toggleIsLive(pkg)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 10px',
                    borderRadius: '9999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: pkg.isLive ? '1px solid #BBF7D0' : '1px solid #E8E0D5',
                    backgroundColor: pkg.isLive ? '#DCFCE7' : '#F8F4EE',
                    color: pkg.isLive ? '#15803D' : '#6E7B8D',
                  }}
                >
                  {pkg.isLive ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                  <span>{pkg.isLive ? 'Live in Catalog' : 'Draft / Hidden'}</span>
                </button>

                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    onClick={() => openEditModal(pkg)}
                    title="Edit Package"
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
                    onClick={() => handleDelete(pkg)}
                    title="Delete Package"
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
              </div>
            </div>
          ))}
        </div>
      )}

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
              maxWidth: '560px',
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
                {isEditing ? 'Edit Package / Subservice' : 'Create New Subservice Package'}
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
                  value={targetVendorId}
                  onChange={(e) => setTargetVendorId(e.target.value)}
                  disabled={isEditing}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                >
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.category})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Package Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Royal Gold Wedding Package"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Overview of this subservice package..."
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '4px' }}>
                  Features (One per line)
                </label>
                <span style={{ fontSize: '11px', color: '#9AA6B7', display: 'block', marginBottom: '6px' }}>
                  These bullet points will be displayed directly on the customer service card.
                </span>
                <textarea
                  rows={4}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '20px', marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.popular}
                    onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Mark as Popular Package</span>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.isLive}
                    onChange={(e) => setFormData({ ...formData, isLive: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Live & Visible in Catalog</span>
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
                  {isEditing ? 'Save Changes' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
