'use client';

import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  X,
  Compass,
} from 'lucide-react';
import { api } from '@/lib/api';
import { PopularLocationItem } from '@/lib/types';

interface LocationsTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function LocationsTab({ onBack, showToast }: LocationsTabProps) {
  const [locations, setLocations] = useState<PopularLocationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeLocId, setActiveLocId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    city: '',
    state: 'Chhattisgarh',
    pincode: '490006',
    is_default: false,
    display_order: 1,
  });

  const loadLocations = async () => {
    setIsLoading(true);
    try {
      const data = await api.getPopularLocations().catch(() => [] as PopularLocationItem[]);
      setLocations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
      showToast('Failed to load locations', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadLocations();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setActiveLocId(null);
    setFormData({
      city: '',
      state: 'Chhattisgarh',
      pincode: '',
      is_default: false,
      display_order: locations.length + 1,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (loc: PopularLocationItem) => {
    setIsEditing(true);
    setActiveLocId(loc.id);
    setFormData({
      city: loc.city || '',
      state: loc.state || '',
      pincode: loc.pincode || '',
      is_default: Boolean(loc.is_default),
      display_order: Number(loc.display_order) || 1,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.city.trim() || !formData.pincode.trim()) {
      showToast('City and pincode are required', 'error');
      return;
    }

    try {
      if (isEditing && activeLocId) {
        await api.updatePopularLocation(activeLocId, formData);
        showToast(`Location "${formData.city}" updated successfully`);
      } else {
        await api.createPopularLocation(formData);
        showToast(`Location "${formData.city} (${formData.pincode})" added successfully to database`);
      }
      setIsModalOpen(false);
      await loadLocations();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save location', 'error');
    }
  };

  const handleDelete = async (loc: PopularLocationItem) => {
    if (!window.confirm(`Delete location "${loc.city} (${loc.pincode})"?`)) return;
    try {
      await api.deletePopularLocation(loc.id);
      showToast(`Location "${loc.city}" deleted`);
      setLocations((prev) => prev.filter((item) => item.id !== loc.id));
    } catch (err) {
      showToast('Failed to delete location', 'error');
    }
  };

  const filteredLocations = locations.filter((loc) =>
    loc.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
    loc.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
    loc.pincode.includes(searchQuery)
  );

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
            <span style={{ color: '#252C35', fontWeight: 700 }}>Service Locations & Pincodes</span>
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
          <span>Add Location / Pincode</span>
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
        <div style={{ position: 'relative', width: '360px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: '#9AA6B7' }} />
          <input
            type="text"
            placeholder="Search city, state, or pincode..."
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
      </div>

      {/* Locations Table */}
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
                <th style={{ padding: '14px 18px' }}>City & Locality</th>
                <th style={{ padding: '14px 18px' }}>Pincode</th>
                <th style={{ padding: '14px 18px' }}>State</th>
                <th style={{ padding: '14px 18px' }}>Default City</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    Loading locations from database...
                  </td>
                </tr>
              ) : filteredLocations.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    No locations found.
                  </td>
                </tr>
              ) : (
                filteredLocations.map((loc) => (
                  <tr
                    key={loc.id}
                    style={{ borderBottom: '1px solid #F1ECE4', transition: 'background-color 0.15s ease' }}
                  >
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={15} color="#722F37" />
                        <span style={{ fontWeight: 800, color: '#252C35', fontSize: '14px' }}>{loc.city}</span>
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
                          fontWeight: 700,
                          fontFamily: 'monospace',
                        }}
                      >
                        {loc.pincode}
                      </span>
                    </td>

                    <td style={{ padding: '14px 18px', color: '#4A5565', fontWeight: 600 }}>
                      {loc.state}
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      {loc.is_default ? (
                        <span
                          style={{
                            backgroundColor: '#DCFCE7',
                            color: '#15803D',
                            padding: '3px 8px',
                            borderRadius: '9999px',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        >
                          Default Portal City
                        </span>
                      ) : (
                        <span style={{ color: '#9AA6B7', fontSize: '12px' }}>—</span>
                      )}
                    </td>

                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => openEditModal(loc)}
                          title="Edit Location"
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
                          onClick={() => handleDelete(loc)}
                          title="Delete Location"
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
                ))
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
              maxWidth: '480px',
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
                {isEditing ? 'Edit Service Location' : 'Add Service Location'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '14px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    City Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Raipur / Bhilai"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    placeholder="e.g. 490006"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  State
                </label>
                <input
                  type="text"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="e.g. Chhattisgarh"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.is_default}
                    onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                  />
                  <span style={{ fontWeight: 600, color: '#252C35' }}>Set as default location for new customers</span>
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
                  {isEditing ? 'Save Changes' : 'Add Location'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

