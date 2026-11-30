'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Category } from '@/lib/types';
import {
  Building2,
  Utensils,
  Camera,
  Palette,
  Sparkles,
  Music,
  Smile,
  Shirt,
  Gift,
  Box,
  Car,
  Hotel,
  Cake,
  Flower2,
  Wand2,
  Users,
  Shield,
  FileCheck,
  Crown,
  Gem,
  Wine,
  Coffee,
  Tent,
  Armchair,
  Volume2,
  Monitor,
  Flame,
  Glasses,
  Mail,
  HeartHandshake,
  UserCheck,
  Activity,
  Drum,
  Mic,
  SmilePlus,
  Star,
  Brush,
  Baby,
  Trophy,
  Compass,
  Waves,
  Anchor,
  Truck,
  Scissors,
  ShoppingBag,
  Eye,
  BookOpen,
  PartyPopper,
  Calendar,
  Search,
  ArrowRight,
  Check,
  X,
  Layers,
  Grid,
  MapPin,
  HelpCircle,
  PhoneCall,
  Home,
  Key,
  Briefcase,
  GraduationCap,
  Heart,
  Presentation,
  Award,
  Sparkle,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_GROUPS, CategoryServiceItem } from '@/lib/categoriesData';
import { getCategoryHeroImage } from '@/lib/categoryImages';

// Map iconName string to Lucide React component
const ICON_COMPONENTS: Record<string, any> = {
  Building2,
  Utensils,
  Camera,
  Palette,
  Sparkles,
  Music,
  Smile,
  Shirt,
  Gift,
  Box,
  Car,
  Hotel,
  Cake,
  Flower2,
  Wand2,
  Users,
  Shield,
  FileCheck,
  Crown,
  Gem,
  Wine,
  Coffee,
  Tent,
  Armchair,
  Volume2,
  Monitor,
  Flame,
  Glasses,
  Mail,
  HeartHandshake,
  UserCheck,
  Activity,
  Drum,
  Mic,
  SmilePlus,
  Star,
  Brush,
  Baby,
  Trophy,
  Compass,
  Waves,
  Anchor,
  Truck,
  Scissors,
  ShoppingBag,
  Eye,
  BookOpen,
  PartyPopper,
  Calendar,
  Home,
  Key,
  Briefcase,
  GraduationCap,
  Heart,
  Presentation,
  Award,
  Sparkle,
};

function CategoryIcon({ name, size = 20, style }: { name: string; size?: number; style?: React.CSSProperties }) {
  const IconComp = ICON_COMPONENTS[name] || Sparkles;
  return <IconComp size={size} style={style} />;
}

export default function CategoriesDirectoryPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'pillars' | 'alphabetical'>('pillars');
  const [dbCategories, setDbCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.getCategories().then((cats) => {
      if (cats && cats.length > 0) setDbCategories(cats);
    }).catch(() => {});
  }, []);

  const sourceCategories = useMemo<CategoryServiceItem[]>(() => {
    if (dbCategories.length === 0) return ALL_CATEGORIES;

    const list: CategoryServiceItem[] = [];
    for (const cat of dbCategories) {
      list.push({
        id: cat.slug || cat.id,
        name: cat.name,
        group: cat.name,
        description: cat.description || `Verified ${cat.name} professionals and packages.`,
        iconName: cat.icon || 'Sparkles',
        popularTags: Array.isArray(cat.subcategories) ? cat.subcategories.slice(0, 5) : [],
        image: cat.image,
      });

      if (Array.isArray(cat.subcategoriesList) && cat.subcategoriesList.length > 0) {
        for (const sub of cat.subcategoriesList) {
          list.push({
            id: sub.slug || sub.id,
            name: sub.name,
            group: cat.name,
            description: sub.description || `${sub.name} services for celebrations.`,
            iconName: sub.icon || cat.icon || 'Sparkles',
            popularTags: sub.popularTags || [],
            image: sub.image || cat.image,
          });
        }
      } else if (Array.isArray(cat.subcategories)) {
        for (const subName of cat.subcategories) {
          list.push({
            id: subName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: subName,
            group: cat.name,
            description: `${subName} services for celebrations.`,
            iconName: cat.icon || 'Sparkles',
            popularTags: [subName],
            image: cat.image,
          });
        }
      }
    }
    return list;
  }, [dbCategories]);

  // Filter categories based on search query and group
  const filteredCategories = useMemo(() => {
    let result = sourceCategories;

    if (selectedGroup !== 'all') {
      result = result.filter((cat) => cat.group === selectedGroup);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (cat) =>
          cat.name.toLowerCase().includes(q) ||
          cat.group.toLowerCase().includes(q) ||
          cat.description.toLowerCase().includes(q) ||
          cat.popularTags.some((tag) => tag.toLowerCase().includes(q))
      );
    }

    return result;
  }, [searchQuery, selectedGroup, sourceCategories]);

  // Grouped by celebration pillar for pillars view
  const groupedCategories = useMemo(() => {
    const map = new Map<string, CategoryServiceItem[]>();
    for (const cat of filteredCategories) {
      if (!map.has(cat.group)) {
        map.set(cat.group, []);
      }
      map.get(cat.group)!.push(cat);
    }
    return Array.from(map.entries()).map(([groupName, items]) => ({
      groupName,
      items,
      groupMeta: CATEGORY_GROUPS.find((g) => g.name === groupName),
    }));
  }, [filteredCategories]);

  // Dynamic group list with live item counts from sourceCategories
  const dynamicCategoryGroups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cat of sourceCategories) {
      counts.set(cat.group, (counts.get(cat.group) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => {
      const meta = CATEGORY_GROUPS.find((g) => g.name === name);
      return {
        id: meta?.id || `group-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        name,
        count,
      };
    });
  }, [sourceCategories]);

  // Alphabetical sort for A-Z view
  const alphabeticalCategories = useMemo(() => {
    return [...filteredCategories].sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredCategories]);

  // Total counts
  const totalCount = sourceCategories.length;
  const filteredCount = filteredCategories.length;

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100vh', paddingBottom: '96px' }}>
      {/* ============================================================ */}
      {/* 1. HERO DIRECTORY HEADER                                     */}
      {/* ============================================================ */}
      <section
        style={{
          backgroundColor: '#F8F4EE',
          borderBottom: '1px solid #E8E0D5',
          padding: '48px 0 36px 0',
        }}
      >
        <div className="container">
          {/* Breadcrumb navigation */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              color: '#6E7B8D',
              marginBottom: '16px',
            }}
          >
            <Link href="/" style={{ color: '#252C35', textDecoration: 'none', fontWeight: 500 }}>
              Home
            </Link>
            <span>/</span>
            <span style={{ color: '#722F37', fontWeight: 600 }}>Categories Directory</span>
          </div>

          <div style={{ maxWidth: '840px', margin: '0 auto', textAlign: 'center' }}>
            <h1
              style={{
                fontSize: 'clamp(24px, 2.6vw, 34px)',
                fontWeight: 600,
                color: '#252C35',
                letterSpacing: '-0.015em',
                lineHeight: 1.22,
                marginBottom: '28px',
              }}
            >
              Explore Event Services &amp; Categories
            </h1>

            {/* Search Input Bar */}
            <div
              style={{
                position: 'relative',
                maxWidth: '580px',
                margin: '0 auto',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '12px',
                  border: '2px solid #D8C6A2',
                  padding: '10px 18px',
                  gap: '12px',
                  boxShadow: '0 8px 24px rgba(37, 44, 53, 0.08)',
                  transition: 'border-color 0.2s ease',
                }}
              >
                <Search size={20} color="#722F37" style={{ flexShrink: 0 }} />
                <input
                  type="text"
                  placeholder={`Search among ${totalCount} categories (e.g. Mehendi, Bartender, LED Screens, Pandits)...`}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    width: '100%',
                    fontSize: '15px',
                    color: '#252C35',
                    backgroundColor: 'transparent',
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '4px',
                      cursor: 'pointer',
                      color: '#6E7B8D',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                    title="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              {/* Reset filter button if search active */}
              {searchQuery && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    marginTop: '10px',
                    fontSize: '12.5px',
                    color: '#6E7B8D',
                    padding: '0 4px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedGroup('all');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#722F37',
                      cursor: 'pointer',
                      fontWeight: 600,
                      textDecoration: 'underline',
                      fontSize: '12.5px',
                      padding: 0,
                    }}
                  >
                    Reset all filters
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. CELEBRATION PILLARS FILTER STRIP & VIEW SWITCHER         */}
      {/* ============================================================ */}
      <section
        style={{
          position: 'sticky',
          top: '72px',
          zIndex: 40,
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E8E0D5',
          padding: '14px 0',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.03)',
        }}
      >
        <div className="container">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '16px',
            }}
          >
            {/* Horizontal Scrollable Pillars Pills */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
                paddingBottom: '2px',
                flex: 1,
              }}
            >
              {/* "All Categories" pill */}
              <button
                type="button"
                onClick={() => setSelectedGroup('all')}
                style={{
                  padding: '7px 16px',
                  borderRadius: '9999px',
                  fontSize: '13px',
                  fontWeight: selectedGroup === 'all' ? 700 : 500,
                  backgroundColor: selectedGroup === 'all' ? '#722F37' : '#F8F4EE',
                  color: selectedGroup === 'all' ? '#FFFFFF' : '#252C35',
                  border: `1px solid ${selectedGroup === 'all' ? '#722F37' : '#E8E0D5'}`,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  flexShrink: 0,
                }}
              >
                All Categories
              </button>

              {/* Each Pillar Pill */}
              {dynamicCategoryGroups.map((group) => {
                const isActive = selectedGroup === group.name;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSelectedGroup(group.name)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '9999px',
                      fontSize: '13px',
                      fontWeight: isActive ? 700 : 500,
                      backgroundColor: isActive ? '#722F37' : '#F8F4EE',
                      color: isActive ? '#FFFFFF' : '#252C35',
                      border: `1px solid ${isActive ? '#722F37' : '#E8E0D5'}`,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      transition: 'all 0.15s ease',
                      flexShrink: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>{group.name}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        padding: '1px 6px',
                        borderRadius: '10px',
                        backgroundColor: isActive ? 'rgba(255, 255, 255, 0.25)' : '#E8E0D5',
                        color: isActive ? '#FFFFFF' : '#6E7B8D',
                        fontWeight: 700,
                      }}
                    >
                      {group.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* View Mode Toggle: Pillars vs Alphabetical Grid */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                backgroundColor: '#F8F4EE',
                border: '1px solid #E8E0D5',
                borderRadius: '8px',
                padding: '3px',
                gap: '2px',
                flexShrink: 0,
              }}
              className="categories-view-toggle"
            >
              <button
                type="button"
                onClick={() => setViewMode('pillars')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: viewMode === 'pillars' ? 700 : 500,
                  backgroundColor: viewMode === 'pillars' ? '#FFFFFF' : 'transparent',
                  color: viewMode === 'pillars' ? '#722F37' : '#6E7B8D',
                  boxShadow: viewMode === 'pillars' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.15s ease',
                }}
                title="Grouped by Celebration Pillar"
              >
                <Layers size={14} />
                <span className="view-mode-label">By Pillar</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('alphabetical')}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: viewMode === 'alphabetical' ? 700 : 500,
                  backgroundColor: viewMode === 'alphabetical' ? '#FFFFFF' : 'transparent',
                  color: viewMode === 'alphabetical' ? '#722F37' : '#6E7B8D',
                  boxShadow: viewMode === 'alphabetical' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  transition: 'all 0.15s ease',
                }}
                title="Alphabetical Directory A-Z"
              >
                <Grid size={14} />
                <span className="view-mode-label">A - Z</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 3. CATEGORIES DISPLAY (PILLARS OR ALPHABETICAL GRID)         */}
      {/* ============================================================ */}
      <main className="container" style={{ marginTop: '36px' }}>
        {filteredCount === 0 ? (
          /* Empty Search State */
          <div
            style={{
              textAlign: 'center',
              padding: '64px 20px',
              backgroundColor: '#F8F4EE',
              borderRadius: '20px',
              border: '1.5px dashed #E8E0D5',
              maxWidth: '600px',
              margin: '20px auto',
            }}
          >
            <div
              style={{
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E0D5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px auto',
              }}
            >
              <Search size={26} color="#722F37" />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
              No categories found for &ldquo;{searchQuery}&rdquo;
            </h3>
            <p style={{ fontSize: '14px', color: '#6E7B8D', marginBottom: '20px', lineHeight: 1.5 }}>
              Try searching with a broader term (e.g. &ldquo;wedding&rdquo;, &ldquo;catering&rdquo;, &ldquo;music&rdquo;, &ldquo;lights&rdquo;), or browse all {totalCount} celebration services.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedGroup('all');
              }}
              style={{
                padding: '10px 24px',
                borderRadius: '9999px',
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                border: 'none',
                fontWeight: 700,
                fontSize: '14px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(114, 47, 55, 0.25)',
              }}
            >
              View All Categories
            </button>
          </div>
        ) : viewMode === 'pillars' ? (
          /* ========================================================== */
          /* MODE A: GROUPED BY CELEBRATION PILLARS                     */
          /* ========================================================== */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
            {groupedCategories.map(({ groupName, items, groupMeta }) => (
              <section key={groupName} id={groupMeta?.id} style={{ scrollMarginTop: '160px' }}>
                {/* Pillar Header Card */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: '16px',
                    marginBottom: '20px',
                    borderBottom: '2px solid #E8E0D5',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '12px',
                        backgroundColor: '#F8F4EE',
                        border: '1.5px solid #D8C6A2',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#722F37',
                      }}
                    >
                      <CategoryIcon name={groupMeta?.iconName || 'Sparkles'} size={22} />
                    </div>
                    <div>
                      <h2
                        style={{
                          fontSize: '22px',
                          fontWeight: 600,
                          color: '#252C35',
                          margin: 0,
                          letterSpacing: '-0.02em',
                        }}
                      >
                        {groupName}
                      </h2>
                    </div>
                  </div>
                </div>

                {/* Categories Grid for this Pillar */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
                    gap: '20px',
                  }}
                >
                  {items.map((cat) => (
                    <CategoryCardItem key={cat.id} category={cat} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          /* ========================================================== */
          /* MODE B: ALPHABETICAL DIRECTORY (A-Z)                       */
          /* ========================================================== */
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '24px',
                paddingBottom: '14px',
                borderBottom: '2px solid #E8E0D5',
              }}
            >
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                  All Categories Alphabetically (A &ndash; Z)
                </h2>
                <p style={{ fontSize: '13px', color: '#6E7B8D', margin: '3px 0 0 0' }}>
                  Complete catalog of {alphabeticalCategories.length} celebration services
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))',
                gap: '20px',
              }}
            >
              {alphabeticalCategories.map((cat) => (
                <CategoryCardItem key={cat.id} category={cat} />
              ))}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 4. CUSTOM REQUIREMENT & CONCIERGE BANNER                     */}
        {/* ============================================================ */}
        <section
          style={{
            marginTop: '64px',
            borderRadius: '20px',
            backgroundColor: '#F8F4EE',
            border: '2px solid #D8C6A2',
            padding: '40px 32px',
            display: 'grid',
            gridTemplateColumns: '1.8fr 1fr',
            gap: '24px',
            alignItems: 'center',
            boxShadow: '0 8px 30px rgba(216, 198, 162, 0.15)',
          }}
          className="concierge-banner-grid"
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: '9999px',
                backgroundColor: '#FFFFFF',
                color: '#722F37',
                fontSize: '12px',
                fontWeight: 700,
                marginBottom: '12px',
                border: '1px solid #E8E0D5',
              }}
            >
              <Sparkles size={13} color="#722F37" />
              <span>Dedicated Event Concierge Support</span>
            </div>
            <h3
              style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#252C35',
                letterSpacing: '-0.02em',
                marginBottom: '10px',
              }}
            >
              Need a Custom Ritual, Celebrity, or Multi-City Logistics?
            </h3>
            <p style={{ fontSize: '14.5px', color: '#4A5565', lineHeight: 1.6, margin: 0, maxWidth: '640px' }}>
              If your ceremony requires specific regional customs, destination charter planes, multi-cuisine celebrity chefs, or sound permissions, our PlanZoo Concierge desk arranges verified vendors tailored to your family&apos;s heritage at no extra charge.
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}
          >
            <Link
              href="/explore?custom=true"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 24px',
                borderRadius: '10px',
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(114, 47, 55, 0.28)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Request Custom Vendor Service</span>
              <ArrowRight size={16} />
            </Link>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#6E7B8D' }}>
              <Check size={16} color="#722F37" strokeWidth={2.5} />
              <span>100% Verified GST Vendors &bull; No Booking Commission</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

// Subcomponent: Individual Category Card
function CategoryCardItem({ category }: { category: CategoryServiceItem }) {
  const [isHovered, setIsHovered] = useState(false);
  const heroImage = category.image || getCategoryHeroImage(category.id, category.group);

  return (
    <Link
      href={`/explore?query=${encodeURIComponent(category.name)}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        display: 'block',
        height: '220px',
        borderRadius: '16px',
        overflow: 'hidden',
        border: `1.5px solid ${isHovered ? '#D8C6A2' : '#E8E0D5'}`,
        backgroundColor: '#F8F4EE',
        textDecoration: 'none',
        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        transform: isHovered ? 'translateY(-4px)' : 'none',
        boxShadow: isHovered
          ? '0 14px 32px rgba(216, 198, 162, 0.35)'
          : '0 3px 10px rgba(37, 44, 53, 0.08)',
      }}
    >
      {/* Full-Bleed Hero Image filling the card box */}
      <img
        src={heroImage}
        alt={category.name}
        loading="lazy"
        onError={(e) => {
          (e.target as HTMLImageElement).src =
            'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80';
        }}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transition: 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
          transform: isHovered ? 'scale(1.08)' : 'scale(1)',
        }}
      />

      {/* Luxury Gradient Overlay for Text Contrast */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(37, 44, 53, 0) 30%, rgba(37, 44, 53, 0.45) 65%, rgba(20, 24, 30, 0.92) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Category Title Positioned at Bottom */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '16px 18px',
          zIndex: 2,
        }}
      >
        <h3
          style={{
            fontSize: '17px',
            fontWeight: 600,
            color: isHovered ? '#D8C6A2' : '#FFFFFF',
            lineHeight: 1.3,
            margin: 0,
            letterSpacing: '-0.01em',
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.65)',
            transition: 'color 0.2s ease',
          }}
        >
          {category.name}
        </h3>
      </div>
    </Link>
  );
}
