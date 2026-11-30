'use client';

import React, { useState, useEffect } from 'react';
import {
  Layout,
  Search,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  ArrowLeft,
  X,
  Sparkles,
  Layers,
} from 'lucide-react';
import { api } from '@/lib/api';
import { SiteSectionItem, CategoryTabItem, EventTypeItem } from '@/lib/types';

interface ContentTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function ContentTab({ onBack, showToast }: ContentTabProps) {
  const [sections, setSections] = useState<Record<string, SiteSectionItem>>({});
  const [categoryTabs, setCategoryTabs] = useState<CategoryTabItem[]>([]);
  const [eventTypes, setEventTypes] = useState<EventTypeItem[]>([]);
  const [activeSubTab, setActiveSubTab] = useState<'sections' | 'categoryTabs' | 'eventTypes'>('sections');
  const [isLoading, setIsLoading] = useState(true);

  // Section Edit Modal
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [activeSectionKey, setActiveSectionKey] = useState<string>('');
  const [sectionFormData, setSectionFormData] = useState({
    title: '',
    subtitle: '',
    badge: '',
    image_url: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [sMap, cTabs, eTypes] = await Promise.all([
        api.getSiteSections().catch(() => ({} as Record<string, SiteSectionItem>)),
        api.getCategoryTabs().catch(() => [] as CategoryTabItem[]),
        api.getEventTypes().catch(() => [] as EventTypeItem[]),
      ]);
      setSections(sMap || {});
      setCategoryTabs(Array.isArray(cTabs) ? cTabs : []);
      setEventTypes(Array.isArray(eTypes) ? eTypes : []);
    } catch (err) {
      console.error(err);
      showToast('Failed to load CMS content', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openEditSection = (key: string, s: SiteSectionItem) => {
    setActiveSectionKey(key);
    setSectionFormData({
      title: s.title || '',
      subtitle: s.subtitle || '',
      badge: s.badge || '',
      image_url: s.image_url || '',
    });
    setIsSectionModalOpen(true);
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateSiteSection(activeSectionKey, sectionFormData);
      showToast(`Section "${activeSectionKey}" updated successfully in database`);
      setIsSectionModalOpen(false);
      await loadData();
    } catch (err) {
      showToast('Failed to update section', 'error');
    }
  };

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
            <span style={{ color: '#252C35', fontWeight: 700 }}>Site CMS & Content</span>
          </div>
        </div>
      </div>

      {/* Sub Tabs Switcher */}
      <div
        style={{
          display: 'inline-flex',
          backgroundColor: '#FFFFFF',
          padding: '4px',
          borderRadius: '12px',
          border: '1px solid #E8E0D5',
          marginBottom: '24px',
        }}
      >
        <button
          onClick={() => setActiveSubTab('sections')}
          style={{
            padding: '8px 18px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: activeSubTab === 'sections' ? '#722F37' : 'transparent',
            color: activeSubTab === 'sections' ? '#FFFFFF' : '#6E7B8D',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Homepage Sections ({Object.keys(sections).length})
        </button>
        <button
          onClick={() => setActiveSubTab('categoryTabs')}
          style={{
            padding: '8px 18px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: activeSubTab === 'categoryTabs' ? '#722F37' : 'transparent',
            color: activeSubTab === 'categoryTabs' ? '#FFFFFF' : '#6E7B8D',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Explore Tabs ({categoryTabs.length})
        </button>
        <button
          onClick={() => setActiveSubTab('eventTypes')}
          style={{
            padding: '8px 18px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: activeSubTab === 'eventTypes' ? '#722F37' : 'transparent',
            color: activeSubTab === 'eventTypes' ? '#FFFFFF' : '#6E7B8D',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Event Type Presets ({eventTypes.length})
        </button>
      </div>

      {/* View 1: Homepage Sections */}
      {activeSubTab === 'sections' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '18px' }}>
          {Object.entries(sections).map(([key, s]) => (
            <div
              key={key}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '16px',
                border: '1px solid #E8E0D5',
                padding: '22px',
                boxShadow: '0 2px 6px rgba(37,44,53,0.03)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span
                    style={{
                      fontFamily: 'monospace',
                      fontSize: '12px',
                      color: '#722F37',
                      fontWeight: 700,
                      backgroundColor: '#F8F4EE',
                      padding: '3px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    {key}
                  </span>
                  {s.badge && (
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
                      {s.badge}
                    </span>
                  )}
                </div>

                <h3 style={{ margin: '8px 0 6px 0', fontSize: '17px', fontWeight: 600, color: '#252C35' }}>
                  {s.title}
                </h3>

                {s.subtitle && (
                  <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#6E7B8D', lineHeight: 1.5 }}>
                    {s.subtitle}
                  </p>
                )}

                {s.image_url && (
                  <div style={{ height: '110px', borderRadius: '10px', overflow: 'hidden', marginBottom: '12px', backgroundColor: '#F8F4EE' }}>
                    <img src={s.image_url} alt={s.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                )}
              </div>

              <div style={{ borderTop: '1px solid #F1ECE4', paddingTop: '14px', marginTop: '14px', textAlign: 'right' }}>
                <button
                  onClick={() => openEditSection(key, s)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    backgroundColor: '#722F37',
                    border: 'none',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Edit2 size={13} />
                  <span>Edit Section</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* View 2: Category Tabs */}
      {activeSubTab === 'categoryTabs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
          {categoryTabs.map((ct) => (
            <div
              key={ct.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid #E8E0D5',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ fontWeight: 600, color: '#252C35', fontSize: '14.5px' }}>{ct.name}</div>
                <div style={{ fontSize: '11.5px', color: '#6E7B8D', marginTop: '2px' }}>{ct.href}</div>
              </div>
              <span
                style={{
                  backgroundColor: '#DCFCE7',
                  color: '#15803D',
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                Active
              </span>
            </div>
          ))}
        </div>
      )}

      {/* View 3: Event Types */}
      {activeSubTab === 'eventTypes' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '16px' }}>
          {eventTypes.map((et) => (
            <div
              key={et.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '14px',
                border: '1px solid #E8E0D5',
                padding: '18px',
              }}
            >
              <div style={{ fontWeight: 600, color: '#252C35', fontSize: '15px' }}>{et.name}</div>
              <div style={{ fontSize: '12px', color: '#722F37', fontWeight: 600, marginTop: '2px' }}>/{et.slug}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '12px', fontSize: '12px', color: '#6E7B8D' }}>
                <span>Budget: ₹{Number(et.default_budget).toLocaleString()}</span>
                <span>Guests: {et.default_guest_count}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Section Modal */}
      {isSectionModalOpen && (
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
              maxWidth: '540px',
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
                Edit Section: {activeSectionKey}
              </h2>
              <button
                onClick={() => setIsSectionModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveSection} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Section Heading / Title *
                </label>
                <input
                  type="text"
                  required
                  value={sectionFormData.title}
                  onChange={(e) => setSectionFormData({ ...sectionFormData, title: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Subtitle / Subtext
                </label>
                <textarea
                  rows={2}
                  value={sectionFormData.subtitle}
                  onChange={(e) => setSectionFormData({ ...sectionFormData, subtitle: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '14px', marginBottom: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    value={sectionFormData.badge}
                    onChange={(e) => setSectionFormData({ ...sectionFormData, badge: e.target.value })}
                    placeholder="e.g. Premium Selection"
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                    Banner Image URL
                  </label>
                  <input
                    type="text"
                    value={sectionFormData.image_url}
                    onChange={(e) => setSectionFormData({ ...sectionFormData, image_url: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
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
                  Save to Database
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

