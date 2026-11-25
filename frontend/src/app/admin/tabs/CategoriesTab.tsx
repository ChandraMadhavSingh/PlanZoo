'use client';

import React, { useState, useEffect } from 'react';
import {
  Grid,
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
import { Category, Subcategory } from '@/lib/types';

interface CategoriesTabProps {
  onBack: () => void;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

export default function CategoriesTab({ onBack, showToast }: CategoriesTabProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [activeView, setActiveView] = useState<'categories' | 'subcategories'>('categories');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Category Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [isEditingCat, setIsEditingCat] = useState(false);
  const [activeCatId, setActiveCatId] = useState<string | null>(null);
  const [catFormData, setCatFormData] = useState({
    name: '',
    slug: '',
    description: '',
    icon: 'sparkles',
    displayOrder: 1,
  });

  // Subcategory Modal
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [isEditingSub, setIsEditingSub] = useState(false);
  const [activeSubId, setActiveSubId] = useState<string | null>(null);
  const [subFormData, setSubFormData] = useState({
    categoryId: '',
    name: '',
    slug: '',
    description: '',
    icon: 'tag',
    displayOrder: 1,
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [cList, sList] = await Promise.all([
        api.getCategories().catch(() => [] as Category[]),
        api.getSubcategories().catch(() => [] as Subcategory[]),
      ]);
      setCategories(Array.isArray(cList) ? cList : []);
      setSubcategories(Array.isArray(sList) ? sList : []);
      if (cList.length > 0 && !subFormData.categoryId) {
        setSubFormData((prev) => ({ ...prev, categoryId: cList[0].id }));
      }
    } catch (err) {
      console.error(err);
      showToast('Failed to load categories', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddCat = () => {
    setIsEditingCat(false);
    setActiveCatId(null);
    setCatFormData({
      name: '',
      slug: '',
      description: '',
      icon: 'sparkles',
      displayOrder: categories.length + 1,
    });
    setIsCatModalOpen(true);
  };

  const openEditCat = (cat: Category) => {
    setIsEditingCat(true);
    setActiveCatId(cat.id);
    setCatFormData({
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      icon: cat.icon || 'sparkles',
      displayOrder: cat.displayOrder || 1,
    });
    setIsCatModalOpen(true);
  };

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catFormData.name.trim()) {
      showToast('Category name is required', 'error');
      return;
    }
    const slug = catFormData.slug.trim() || catFormData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      if (isEditingCat && activeCatId) {
        await api.updateCategory(activeCatId, { ...catFormData, slug });
        showToast(`Category "${catFormData.name}" updated successfully`);
      } else {
        await api.createCategory({ ...catFormData, slug, id: `cat-${slug}` });
        showToast(`Category "${catFormData.name}" created successfully in database`);
      }
      setIsCatModalOpen(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save category', 'error');
    }
  };

  const handleDeleteCat = async (cat: Category) => {
    if (!window.confirm(`Permanently delete category "${cat.name}" and its subcategories?`)) return;
    try {
      await api.deleteCategory(cat.id);
      showToast(`Category "${cat.name}" deleted`);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      showToast('Failed to delete category', 'error');
    }
  };

  const openAddSub = () => {
    setIsEditingSub(false);
    setActiveSubId(null);
    setSubFormData({
      categoryId: categories[0]?.id || 'cat-venues',
      name: '',
      slug: '',
      description: '',
      icon: 'tag',
      displayOrder: subcategories.length + 1,
    });
    setIsSubModalOpen(true);
  };

  const openEditSub = (sub: Subcategory) => {
    setIsEditingSub(true);
    setActiveSubId(sub.id);
    setSubFormData({
      categoryId: sub.categoryId || categories[0]?.id || '',
      name: sub.name || '',
      slug: sub.slug || '',
      description: sub.description || '',
      icon: sub.icon || 'tag',
      displayOrder: sub.displayOrder || 1,
    });
    setIsSubModalOpen(true);
  };

  const handleSaveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subFormData.name.trim()) {
      showToast('Subcategory name is required', 'error');
      return;
    }
    const slug = subFormData.slug.trim() || subFormData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      if (isEditingSub && activeSubId) {
        await api.updateSubcategory(activeSubId, { ...subFormData, slug });
        showToast(`Subcategory "${subFormData.name}" updated successfully`);
      } else {
        await api.createSubcategory({ ...subFormData, slug, id: `sub-${slug}` });
        showToast(`Subcategory "${subFormData.name}" created successfully in database`);
      }
      setIsSubModalOpen(false);
      await loadData();
    } catch (err: any) {
      console.error(err);
      showToast('Failed to save subcategory', 'error');
    }
  };

  const handleDeleteSub = async (sub: Subcategory) => {
    if (!window.confirm(`Delete subcategory "${sub.name}" from database?`)) return;
    try {
      await api.deleteSubcategory(sub.id);
      showToast(`Subcategory "${sub.name}" deleted`);
      setSubcategories((prev) => prev.filter((s) => s.id !== sub.id));
    } catch (err) {
      showToast('Failed to delete subcategory', 'error');
    }
  };

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredSubcategories = subcategories.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.slug.toLowerCase().includes(searchQuery.toLowerCase())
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
            <span style={{ color: '#252C35', fontWeight: 700 }}>Service Categories</span>
          </div>
        </div>

        <button
          onClick={activeView === 'categories' ? openAddCat : openAddSub}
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
          <span>{activeView === 'categories' ? 'Add Category' : 'Add Subcategory'}</span>
        </button>
      </div>

      {/* View Switcher & Search Bar */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              display: 'inline-flex',
              backgroundColor: '#FAF6F0',
              padding: '4px',
              borderRadius: '10px',
              border: '1px solid #E8E0D5',
            }}
          >
            <button
              onClick={() => setActiveView('categories')}
              style={{
                padding: '6px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: activeView === 'categories' ? '#722F37' : 'transparent',
                color: activeView === 'categories' ? '#FFFFFF' : '#6E7B8D',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Categories ({categories.length})
            </button>
            <button
              onClick={() => setActiveView('subcategories')}
              style={{
                padding: '6px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: activeView === 'subcategories' ? '#722F37' : 'transparent',
                color: activeView === 'subcategories' ? '#FFFFFF' : '#6E7B8D',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Subcategories ({subcategories.length})
            </button>
          </div>

          <div style={{ position: 'relative', width: '280px' }}>
            <Search size={15} style={{ position: 'absolute', left: '10px', top: '10px', color: '#9AA6B7' }} />
            <input
              type="text"
              placeholder={activeView === 'categories' ? 'Search categories...' : 'Search subcategories...'}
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

        <div style={{ fontSize: '12.5px', color: '#6E7B8D' }}>
          Configures navigation, catalog filters, and explore tabs platform-wide.
        </div>
      </div>

      {/* Main Table */}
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
                <th style={{ padding: '14px 18px' }}>Name & Slug</th>
                <th style={{ padding: '14px 18px' }}>
                  {activeView === 'categories' ? 'Subcategories Count' : 'Parent Category'}
                </th>
                <th style={{ padding: '14px 18px' }}>Description</th>
                <th style={{ padding: '14px 18px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} style={{ padding: '40px', textAlign: 'center', color: '#6E7B8D' }}>
                    Loading categories from MySQL...
                  </td>
                </tr>
              ) : activeView === 'categories' ? (
                filteredCategories.map((c) => (
                  <tr
                    key={c.id}
                    style={{ borderBottom: '1px solid #F1ECE4', transition: 'background-color 0.15s ease' }}
                  >
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: 800, color: '#252C35', fontSize: '14px' }}>{c.name}</div>
                      <div style={{ fontSize: '11px', color: '#722F37', fontFamily: 'monospace' }}>/{c.slug}</div>
                    </td>

                    <td style={{ padding: '14px 18px' }}>
                      <span
                        style={{
                          backgroundColor: '#F8F4EE',
                          border: '1px solid #E8E0D5',
                          color: '#722F37',
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          fontWeight: 700,
                          fontSize: '11.5px',
                        }}
                      >
                        {Array.isArray(c.subcategories) ? c.subcategories.length : 0} Subcategories
                      </span>
                    </td>

                    <td style={{ padding: '14px 18px', color: '#6E7B8D', maxWidth: '300px' }}>
                      {c.description || '—'}
                    </td>

                    <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          onClick={() => openEditCat(c)}
                          title="Edit Category"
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
                          onClick={() => handleDeleteCat(c)}
                          title="Delete Category"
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
              ) : (
                filteredSubcategories.map((s) => {
                  const parentCat = categories.find((c) => c.id === s.categoryId);
                  return (
                    <tr
                      key={s.id}
                      style={{ borderBottom: '1px solid #F1ECE4', transition: 'background-color 0.15s ease' }}
                    >
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 800, color: '#252C35', fontSize: '14px' }}>{s.name}</div>
                        <div style={{ fontSize: '11px', color: '#722F37', fontFamily: 'monospace' }}>/{s.slug}</div>
                      </td>

                      <td style={{ padding: '14px 18px' }}>
                        <span
                          style={{
                            backgroundColor: '#F8F4EE',
                            border: '1px solid #E8E0D5',
                            color: '#252C35',
                            padding: '3px 10px',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '11.5px',
                          }}
                        >
                          {parentCat ? parentCat.name : s.categoryId}
                        </span>
                      </td>

                      <td style={{ padding: '14px 18px', color: '#6E7B8D', maxWidth: '300px' }}>
                        {s.description || '—'}
                      </td>

                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            onClick={() => openEditSub(s)}
                            title="Edit Subcategory"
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
                            onClick={() => handleDeleteSub(s)}
                            title="Delete Subcategory"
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

      {/* Category Modal */}
      {isCatModalOpen && (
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
              maxWidth: '500px',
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
                {isEditingCat ? 'Edit Service Category' : 'Add New Category'}
              </h2>
              <button
                onClick={() => setIsCatModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCat} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={catFormData.name}
                  onChange={(e) => setCatFormData({ ...catFormData, name: e.target.value })}
                  placeholder="e.g. Luxury Car Rentals"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Slug (URL Key)
                </label>
                <input
                  type="text"
                  value={catFormData.slug}
                  onChange={(e) => setCatFormData({ ...catFormData, slug: e.target.value })}
                  placeholder="e.g. luxury-car-rentals"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={catFormData.description}
                  onChange={(e) => setCatFormData({ ...catFormData, description: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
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
                  {isEditingCat ? 'Save Changes' : 'Create Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subcategory Modal */}
      {isSubModalOpen && (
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
              maxWidth: '500px',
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
                {isEditingSub ? 'Edit Subcategory' : 'Add New Subcategory'}
              </h2>
              <button
                onClick={() => setIsSubModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6E7B8D' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveSub} style={{ padding: '24px' }}>
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Parent Category *
                </label>
                <select
                  value={subFormData.categoryId}
                  onChange={(e) => setSubFormData({ ...subFormData, categoryId: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Subcategory Name *
                </label>
                <input
                  type="text"
                  required
                  value={subFormData.name}
                  onChange={(e) => setSubFormData({ ...subFormData, name: e.target.value })}
                  placeholder="e.g. Destination Weddings"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Slug
                </label>
                <input
                  type="text"
                  value={subFormData.slug}
                  onChange={(e) => setSubFormData({ ...subFormData, slug: e.target.value })}
                  placeholder="e.g. destination-weddings"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#4A5565', marginBottom: '6px' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  value={subFormData.description}
                  onChange={(e) => setSubFormData({ ...subFormData, description: e.target.value })}
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #E8E0D5', fontSize: '13px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsSubModalOpen(false)}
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
                  {isEditingSub ? 'Save Changes' : 'Create Subcategory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

