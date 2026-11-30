'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  X,
  Building2,
  UtensilsCrossed,
  Camera,
  Sparkles,
  Music,
  HeartHandshake,
  Crown,
  Scroll,
  Briefcase,
  Layers,
  Cake,
  Mail,
  Gift,
  Palette,
  Shirt,
  Car,
  User,
  Settings,
  ShieldCheck,
  Bell,
  MapPin,
  Calendar,
  MessageSquare,
  ShoppingCart,
  Star,
  Sliders,
  Users,
  Compass,
  LayoutGrid,
  HelpCircle,
  Globe,
  ArrowRight,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Category, Vendor } from '@/lib/types';
import { useLanguage } from '@/lib/language';

export type SearchItemType = 'category' | 'subcategory' | 'vendor' | 'setting' | 'profile' | 'page';

export interface SearchItem {
  id: string;
  type: SearchItemType;
  title: string;
  subtitle: string;
  url: string;
  action?: 'switch_profile' | 'plan_event';
  keywords: string[];
  icon: string;
  badge?: string;
  price?: string;
  rating?: number;
  image?: string;
}

// Static Catalog for Categories, Subcategories, Settings, Profile & Portal Pages
const STATIC_CATALOG: SearchItem[] = [
  // ==========================================
  // 1. SETTINGS & PROFILE OPTIONS
  // ==========================================
  {
    id: 'opt-profile',
    type: 'profile',
    title: 'My Profile',
    subtitle: 'Manage name, phone, email address and avatar',
    url: '/profile',
    keywords: ['profile', 'account', 'user', 'personal info', 'avatar', 'email', 'phone', 'customer details', 'name'],
    icon: 'User',
    badge: 'Profile',
  },
  {
    id: 'opt-address',
    type: 'profile',
    title: 'Saved Addresses & Location',
    subtitle: 'Event venue address, delivery location, and pincode settings',
    url: '/profile',
    keywords: ['address', 'location', 'pincode', 'city', 'delivery', 'saved address', 'pin code', 'area'],
    icon: 'MapPin',
    badge: 'Profile',
  },
  {
    id: 'opt-preferences',
    type: 'profile',
    title: 'Event Preferences & Budget Tier',
    subtitle: 'Preferred celebration cities, budget tier, and event types',
    url: '/profile',
    keywords: ['preferences', 'budget', 'tier', 'cities', 'preferred city', 'event type', 'luxury', 'standard'],
    icon: 'Sliders',
    badge: 'Profile',
  },
  {
    id: 'opt-switch-profile',
    type: 'profile',
    title: 'Who is Shopping? / Switch Customer Profile',
    subtitle: 'Switch between family members or different customer accounts',
    url: '#switch-profile',
    action: 'switch_profile',
    keywords: ['switch profile', 'who is shopping', 'family', 'multiple accounts', 'customer switch', 'change user'],
    icon: 'Users',
    badge: 'Profile Action',
  },
  {
    id: 'opt-settings',
    type: 'setting',
    title: 'Account Settings',
    subtitle: 'General settings, language preferences, and personal details',
    url: '/settings',
    keywords: ['settings', 'setting', 'account settings', 'general', 'options', 'config', 'configuration'],
    icon: 'Settings',
    badge: 'Settings',
  },
  {
    id: 'opt-security',
    type: 'setting',
    title: 'Password & Security',
    subtitle: 'Update account password, manage sessions, and 2FA protection',
    url: '/settings?tab=security',
    keywords: ['security', 'password', 'change password', '2fa', 'authentication', 'two factor', 'login security'],
    icon: 'ShieldCheck',
    badge: 'Security',
  },
  {
    id: 'opt-notifications',
    type: 'setting',
    title: 'Notification Settings & Alerts',
    subtitle: 'Configure WhatsApp alerts, email notifications, and event updates',
    url: '/settings?tab=notifications',
    keywords: ['notifications', 'alerts', 'whatsapp', 'email alerts', 'sms', 'reminders', 'messages notifications'],
    icon: 'Bell',
    badge: 'Notifications',
  },
  {
    id: 'opt-language',
    type: 'setting',
    title: 'Language & Regional Preferences',
    subtitle: 'Switch display language (English, Hindi, and regional languages)',
    url: '/settings',
    keywords: ['language', 'regional', 'hindi', 'bengali', 'tamil', 'marathi', 'translate', 'currency'],
    icon: 'Globe',
    badge: 'Preferences',
  },

  // ==========================================
  // 2. EXTRA PORTAL OPTIONS & PAGES
  // ==========================================
  {
    id: 'opt-messages',
    type: 'page',
    title: 'Messages & Vendor Chat',
    subtitle: 'Direct chat with caterers, photographers, and venue managers',
    url: '/messages',
    keywords: ['messages', 'chat', 'inbox', 'conversation', 'talk to vendor', 'vendor message', 'inquiry chat'],
    icon: 'MessageSquare',
    badge: 'Communication',
  },
  {
    id: 'opt-cart',
    type: 'page',
    title: 'Shortlist & Inquiries',
    subtitle: 'Review shortlisted vendor packages and send combined inquiries',
    url: '/cart',
    keywords: ['cart', 'quotes', 'inquiries', 'bag', 'shortlist', 'saved items'],
    icon: 'ShoppingCart',
    badge: 'Shortlist',
  },
  {
    id: 'opt-reviews',
    type: 'page',
    title: 'Verified Customer Reviews',
    subtitle: 'Browse reviews, feedback, and star ratings from real hosts',
    url: '/reviews',
    keywords: ['reviews', 'ratings', 'feedback', 'testimonials', 'stars', 'experiences', 'vendor ratings'],
    icon: 'Star',
    badge: 'Reviews',
  },
  {
    id: 'opt-categories-dir',
    type: 'page',
    title: 'All Categories Directory',
    subtitle: 'Browse complete catalog of 17+ event categories & specialties',
    url: '/categories',
    keywords: ['categories', 'directory', 'all categories', 'catalog', 'browse all', 'services list'],
    icon: 'LayoutGrid',
    badge: 'Directory',
  },
  {
    id: 'opt-explore',
    type: 'page',
    title: 'Explore Vendors & Services',
    subtitle: 'Search and filter top rated celebration vendors by city and budget',
    url: '/explore',
    keywords: ['explore', 'vendors', 'services', 'search vendors', 'browse vendors', 'top rated', 'filter'],
    icon: 'Compass',
    badge: 'Explore',
  },
  {
    id: 'opt-plan-event',
    type: 'page',
    title: 'Plan Event / Budget Planner',
    subtitle: 'Interactive event budget calculator with guest size & theme selection',
    url: '#plan-event',
    action: 'plan_event',
    keywords: ['plan event', 'budget planner', 'calculator', 'guest count', 'wedding budget', 'event planning tool'],
    icon: 'Sparkles',
    badge: 'Planner Tool',
  },
  {
    id: 'opt-become-vendor',
    type: 'page',
    title: 'Become a Vendor / Partner Login',
    subtitle: 'List your wedding business and receive high-value client bookings',
    url: '/vendor/login',
    keywords: ['become a vendor', 'vendor login', 'partner portal', 'join as vendor', 'business login', 'register vendor'],
    icon: 'Briefcase',
    badge: 'Partner',
  },
];

const getCategoryIconName = (slugOrName: string): string => {
  const s = slugOrName.toLowerCase();
  if (s.includes('venue') || s.includes('hall')) return 'Building2';
  if (s.includes('cater') || s.includes('food')) return 'UtensilsCrossed';
  if (s.includes('photo') || s.includes('video')) return 'Camera';
  if (s.includes('decor') || s.includes('flower')) return 'Sparkles';
  if (s.includes('entertain') || s.includes('dj') || s.includes('music')) return 'Music';
  if (s.includes('plan')) return 'HeartHandshake';
  if (s.includes('beauty') || s.includes('makeup')) return 'Crown';
  if (s.includes('ritual') || s.includes('pandit')) return 'Scroll';
  if (s.includes('corporate')) return 'Briefcase';
  if (s.includes('rental') || s.includes('stage')) return 'Layers';
  if (s.includes('cake') || s.includes('dessert')) return 'Cake';
  if (s.includes('invit') || s.includes('card')) return 'Mail';
  if (s.includes('gift') || s.includes('favour') || s.includes('favor')) return 'Gift';
  if (s.includes('mehendi') || s.includes('mehndi')) return 'Palette';
  if (s.includes('fashion') || s.includes('couture') || s.includes('bridal')) return 'Shirt';
  if (s.includes('car') || s.includes('vehic')) return 'Car';
  return 'Sparkles';
};

export default function GlobalOmniSearch({
  placeholder,
  onNavigate,
  isMobile = false,
}: {
  placeholder?: string;
  onNavigate?: () => void;
  isMobile?: boolean;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [liveVendors, setLiveVendors] = useState<Vendor[]>([]);
  const [liveCategories, setLiveCategories] = useState<Category[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch real vendors & categories from backend for dynamic indexing
  useEffect(() => {
    api.getVendors({ liveOnly: true }).then((data) => {
      if (Array.isArray(data)) {
        setLiveVendors(data.filter((v) => v.isLive !== false));
      }
    }).catch(() => {});
    api.getCategories().then((cats) => {
      if (Array.isArray(cats)) {
        setLiveCategories(cats);
      }
    }).catch(() => {});
  }, []);

  // Keyboard shortcut Ctrl+K or Cmd+K to focus search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        if (query.trim().length > 0) {
          setIsOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [query]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Merge portal routes + dynamic categories/subcategories + dynamic vendors into unified searchable index
  const fullIndex = useMemo<SearchItem[]>(() => {
    const categoryItems: SearchItem[] = [];
    const subcategoryItems: SearchItem[] = [];

    liveCategories.forEach((c) => {
      const catFilter = c.id.startsWith('cat-') ? c.id : `cat-${c.slug || c.id}`;
      const catSlug = c.slug || c.id.replace(/^cat-/, '');
      const iconName = getCategoryIconName(`${catSlug} ${c.name}`);
      const subNames = Array.isArray(c.subcategories) ? c.subcategories : [];

      categoryItems.push({
        id: c.id,
        type: 'category',
        title: c.name,
        subtitle: c.description || subNames.slice(0, 4).join(', ') || `Explore ${c.name} vendors & services`,
        url: `/explore?category=${encodeURIComponent(catFilter)}&catId=${encodeURIComponent(catSlug)}`,
        keywords: [
          c.name.toLowerCase(),
          catSlug.toLowerCase(),
          ...subNames.map((s) => s.toLowerCase()),
        ],
        icon: iconName,
        badge: 'Category',
      });

      subNames.forEach((subName, idx) => {
        subcategoryItems.push({
          id: `sub-${catSlug}-${idx}`,
          type: 'subcategory',
          title: subName,
          subtitle: `${c.name} • Specialized event service`,
          url: `/explore?category=${encodeURIComponent(catFilter)}&catId=${encodeURIComponent(catSlug)}&query=${encodeURIComponent(subName)}`,
          keywords: [subName.toLowerCase(), c.name.toLowerCase()],
          icon: iconName,
          badge: 'Subcategory',
        });
      });
    });

    const vendorItems: SearchItem[] = liveVendors.map((v) => {
      const city = v.location?.city || '';
      const services = Array.isArray(v.services) ? v.services : [];
      const pkgs = Array.isArray(v.packages) ? v.packages.map((p) => p.name) : [];
      const priceStr = v.startingPrice ? `Starting from ₹${v.startingPrice.toLocaleString()}` : '';
      const ratingLabel = Number(v.rating || 0) > 0 ? `${Number(v.rating).toFixed(1)} ★ ` : '';

      return {
        id: `ven-${v.id}`,
        type: 'vendor',
        title: v.name,
        subtitle: `${v.category}${v.subcategory || city ? ` • ${v.subcategory || city}` : ''}${priceStr ? ` • ${priceStr}` : ''}`,
        url: `/vendors/${v.id}`,
        keywords: [
          v.name.toLowerCase(),
          v.category.toLowerCase(),
          (v.subcategory || '').toLowerCase(),
          city.toLowerCase(),
          ...services.map((s) => s.toLowerCase()),
          ...pkgs.map((p) => p.toLowerCase()),
        ],
        icon: 'Crown',
        badge: `${ratingLabel}${v.category}`,
        price: priceStr,
        rating: v.rating,
        image: v.coverImage,
      };
    });

    return [...STATIC_CATALOG, ...categoryItems, ...subcategoryItems, ...vendorItems];
  }, [liveVendors, liveCategories]);

  // Filtered results based on search query
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Do not return any results if query is empty
      return [];
    }

    const pool = fullIndex;

    // Rank matching results
    return pool
      .map((item) => {
        let score = 0;
        const titleLower = item.title.toLowerCase();
        const subLower = item.subtitle.toLowerCase();

        if (titleLower === q) score += 100;
        else if (titleLower.startsWith(q)) score += 60;
        else if (titleLower.includes(q)) score += 40;

        if (subLower.includes(q)) score += 20;

        const kwMatch = item.keywords.some((kw) => kw.includes(q) || q.includes(kw));
        if (kwMatch) score += 25;

        return { item, score };
      })
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item)
      .slice(0, 16);
  }, [fullIndex, query]);

  // Dropdown is ONLY visible when user has typed at least one character and isOpen is true
  const isDropdownVisible = isOpen && query.trim().length > 0;
  const isInputActive = isDropdownVisible || isFocused;

  // Handle keyboard navigation (ArrowUp, ArrowDown, Enter, Esc)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isDropdownVisible) {
      if ((e.key === 'ArrowDown' || e.key === 'Enter') && query.trim().length > 0) {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < searchResults.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : searchResults.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
        handleSelectItem(searchResults[selectedIndex]);
      } else if (query.trim()) {
        router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
        setIsOpen(false);
        onNavigate?.();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  const handleSelectItem = (item: SearchItem) => {
    setIsOpen(false);
    onNavigate?.();

    if (item.action === 'switch_profile') {
      window.dispatchEvent(new CustomEvent('planzoo_open_who_is_shopping'));
      return;
    }

    if (item.action === 'plan_event') {
      window.dispatchEvent(new CustomEvent('planzoo_open_plan_modal'));
      return;
    }

    if (item.url && item.url !== '#') {
      router.push(item.url);
    }
  };

  const handleClear = () => {
    setQuery('');
    setIsOpen(false);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  // Group search results by section
  const groupedResults = useMemo(() => {
    const groups: {
      type: string;
      label: string;
      icon: string;
      items: SearchItem[];
    }[] = [];

    const categories = searchResults.filter((i) => i.type === 'category' || i.type === 'subcategory');
    const vendors = searchResults.filter((i) => i.type === 'vendor');
    const settings = searchResults.filter((i) => i.type === 'setting' || i.type === 'profile');
    const pages = searchResults.filter((i) => i.type === 'page');

    if (categories.length > 0) {
      groups.push({ type: 'categories', label: 'Categories & Subcategories', icon: 'LayoutGrid', items: categories });
    }
    if (vendors.length > 0) {
      groups.push({ type: 'vendors', label: 'Vendors & Packages', icon: 'Crown', items: vendors });
    }
    if (settings.length > 0) {
      groups.push({ type: 'settings', label: 'Settings & Profile Options', icon: 'Settings', items: settings });
    }
    if (pages.length > 0) {
      groups.push({ type: 'pages', label: 'Pages & Quick Actions', icon: 'Compass', items: pages });
    }

    return groups;
  }, [searchResults]);

  const defaultPlaceholder = t(
    'Search for venues, caterers, photographers, decorators, settings, profile...',
    'Search everything (categories, vendors, settings, profile)...'
  );

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {/* Search Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (query.trim()) {
            router.push(`/explore?q=${encodeURIComponent(query.trim())}`);
            setIsOpen(false);
            onNavigate?.();
          }
        }}
        style={{ width: '100%', margin: 0 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: '#FFFFFF',
            border: isInputActive ? '1.5px solid #722F37' : '1.5px solid #E8E0D5',
            borderRadius: isMobile ? '8px' : '9999px',
            padding: isMobile ? '7px 12px' : '8px 18px',
            gap: isMobile ? '8px' : '12px',
            boxShadow: isInputActive
              ? '0 0 0 3px rgba(114, 47, 55, 0.12), 0 4px 16px rgba(37, 44, 53, 0.08)'
              : '0 1px 3px rgba(37, 44, 53, 0.04)',
            transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <Search
            size={isMobile ? 16 : 18}
            color={isInputActive ? '#722F37' : '#8A97A8'}
            strokeWidth={2}
            style={{ flexShrink: 0, transition: 'color 0.2s' }}
          />

          <input
            ref={inputRef}
            type="text"
            className="nav-search-input"
            placeholder={placeholder || defaultPlaceholder}
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              setIsOpen(val.trim().length > 0);
              setSelectedIndex(-1);
            }}
            onFocus={() => {
              setIsFocused(true);
              if (query.trim().length > 0) {
                setIsOpen(true);
              }
            }}
            onBlur={() => {
              setIsFocused(false);
            }}
            onKeyDown={handleKeyDown}
            style={{
              border: 'none',
              background: 'transparent',
              outline: 'none',
              boxShadow: 'none',
              borderRadius: 0,
              width: '100%',
              fontSize: isMobile ? '13px' : '14px',
              color: '#252C35',
              fontWeight: 450,
              padding: 0,
              letterSpacing: '-0.01em',
            }}
          />

          {/* Clear X Button */}
          {query && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear search"
              style={{
                background: 'none',
                border: 'none',
                padding: '2px',
                cursor: 'pointer',
                color: '#94A3B8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#722F37')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#94A3B8')}
            >
              <X size={15} />
            </button>
          )}

          {/* Keyboard shortcut hint on desktop */}
          {!isMobile && !query && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '2px',
                fontSize: '11px',
                color: '#94A3B8',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                padding: '2px 7px',
                borderRadius: '6px',
                fontWeight: 600,
                flexShrink: 0,
                letterSpacing: '0.02em',
                pointerEvents: 'none',
              }}
            >
              <span>⌘K</span>
            </div>
          )}
        </div>
      </form>

      {/* ============================================================ */}
      {/* UNIVERSAL DROPDOWN RESULTS POPOVER (Only shown when typing)  */}
      {/* ============================================================ */}
      {isDropdownVisible && (
        <div
          className="no-scrollbar"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            right: 0,
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E8E0D5',
            boxShadow: '0 20px 48px -6px rgba(37, 44, 53, 0.2), 0 0 0 1px rgba(114, 47, 55, 0.05)',
            zIndex: 9999,
            overflow: 'hidden',
            maxHeight: 'min(72vh, 480px)',
            display: 'flex',
            flexDirection: 'column',
            animation: 'fadeIn 0.15s ease-out',
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {/* Results List Body (scrollbar hidden) */}
          <div
            className="no-scrollbar"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '6px 0',
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
          >
            {searchResults.length === 0 ? (
              <div style={{ padding: '36px 20px', textAlign: 'center' }}>
                <Search size={32} color="#CBD5E1" style={{ marginBottom: '8px' }} />
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#334155', marginBottom: '4px' }}>
                  No matches found for &ldquo;{query}&rdquo;
                </div>
                <div style={{ fontSize: '13px', color: '#64748B', maxWidth: '360px', margin: '0 auto 16px' }}>
                  Try searching for a category (e.g. Catering, Venues), setting (e.g. Password, Notifications), or profile.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    router.push(`/explore?q=${encodeURIComponent(query)}`);
                    setIsOpen(false);
                    onNavigate?.();
                  }}
                  style={{
                    padding: '8px 18px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    borderRadius: '8px',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Explore all vendors for &ldquo;{query}&rdquo;
                </button>
              </div>
            ) : (
              <>
                {/* Grouped Search Results */}
                {groupedResults.map((group, gIdx) => (
                  <div key={gIdx} style={{ marginBottom: '8px' }}>
                    {/* Section Header */}
                    <div
                      style={{
                        padding: '6px 16px',
                        fontSize: '11px',
                        fontWeight: 600,
                        color: '#6B7280',
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        backgroundColor: '#FCFBFA',
                        borderTop: gIdx > 0 ? '1px solid #F1EBE4' : 'none',
                        borderBottom: '1px solid #F8F4F0',
                      }}
                    >
                      <span>{group.label}</span>
                    </div>

                    {/* Group Items */}
                    <div>
                      {group.items.map((item) => {
                        const globalIdx = searchResults.indexOf(item);
                        const isSelected = selectedIndex === globalIdx;

                        return (
                          <div
                            key={item.id}
                            onClick={() => handleSelectItem(item)}
                            onMouseEnter={() => setSelectedIndex(globalIdx)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '9px 16px',
                              cursor: 'pointer',
                              backgroundColor: isSelected ? '#FDF5F6' : 'transparent',
                              borderLeft: isSelected ? '3px solid #722F37' : '3px solid transparent',
                              transition: 'all 0.12s ease',
                              gap: '12px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                              {/* Icon or Thumbnail */}
                              <div
                                style={{
                                  width: '34px',
                                  height: '34px',
                                  borderRadius: item.type === 'vendor' ? '8px' : '50%',
                                  backgroundColor: item.type === 'vendor' ? '#F1F5F9' : '#FAF6F0',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#722F37',
                                  flexShrink: 0,
                                  overflow: 'hidden',
                                  border: '1px solid #E8E0D5',
                                }}
                              >
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <ItemIcon iconName={item.icon} type={item.type} />
                                )}
                              </div>

                              {/* Title */}
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                  <span
                                    style={{
                                      fontSize: '14px',
                                      fontWeight: 700,
                                      color: isSelected ? '#722F37' : '#1E293B',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    <HighlightText text={item.title} query={query} />
                                  </span>

                                  {item.badge && (
                                    <span
                                      style={{
                                        fontSize: '10.5px',
                                        fontWeight: 700,
                                        padding: '1px 7px',
                                        borderRadius: '9999px',
                                        backgroundColor:
                                          item.type === 'vendor'
                                            ? '#ECFDF5'
                                            : item.type === 'category'
                                            ? '#FEF3C7'
                                            : item.type === 'subcategory'
                                            ? '#F8F4EE'
                                            : item.type === 'setting' || item.type === 'profile'
                                            ? '#EFF6FF'
                                            : '#F1F5F9',
                                        color:
                                          item.type === 'vendor'
                                            ? '#065F46'
                                            : item.type === 'category'
                                            ? '#92400E'
                                            : item.type === 'subcategory'
                                            ? '#5A232A'
                                            : item.type === 'setting' || item.type === 'profile'
                                            ? '#1E40AF'
                                            : '#475569',
                                      }}
                                    >
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Right Arrow / Action hint */}
                            <div
                              style={{
                                color: isSelected ? '#722F37' : '#CBD5E1',
                                display: 'flex',
                                alignItems: 'center',
                                flexShrink: 0,
                              }}
                            >
                              <ChevronRight size={16} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

        </div>
      )}
    </div>
  );
}

// Helper: Highlight query substring in text
function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;

  const q = query.trim().toLowerCase();
  const idx = text.toLowerCase().indexOf(q);

  if (idx === -1) return <>{text}</>;

  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);

  return (
    <>
      {before}
      <span style={{ backgroundColor: 'rgba(245, 158, 11, 0.25)', color: '#722F37', fontWeight: 600, borderRadius: '2px', padding: '0 2px' }}>
        {match}
      </span>
      {after}
    </>
  );
}

// Helper: Render Icon based on item properties
function ItemIcon({ iconName, type }: { iconName: string; type: SearchItemType }) {
  switch (iconName) {
    case 'Building2':
      return <Building2 size={16} color="#722F37" />;
    case 'UtensilsCrossed':
      return <UtensilsCrossed size={16} color="#B45309" />;
    case 'Camera':
      return <Camera size={16} color="#0284C7" />;
    case 'Sparkles':
      return <Sparkles size={16} color="#722F37" />;
    case 'Music':
      return <Music size={16} color="#EC4899" />;
    case 'HeartHandshake':
      return <HeartHandshake size={16} color="#E11D48" />;
    case 'Crown':
      return <Crown size={16} color="#D97706" />;
    case 'Scroll':
      return <Scroll size={16} color="#D97706" />;
    case 'Briefcase':
      return <Briefcase size={16} color="#475569" />;
    case 'Layers':
      return <Layers size={16} color="#059669" />;
    case 'Cake':
      return <Cake size={16} color="#E11D48" />;
    case 'Mail':
      return <Mail size={16} color="#6366F1" />;
    case 'Gift':
      return <Gift size={16} color="#F59E0B" />;
    case 'Palette':
      return <Palette size={16} color="#D97706" />;
    case 'Shirt':
      return <Shirt size={16} color="#4F46E5" />;
    case 'Car':
      return <Car size={16} color="#0D9488" />;
    case 'User':
      return <User size={16} color="#1E40AF" />;
    case 'Settings':
      return <Settings size={16} color="#334155" />;
    case 'ShieldCheck':
      return <ShieldCheck size={16} color="#059669" />;
    case 'Bell':
      return <Bell size={16} color="#D97706" />;
    case 'MapPin':
      return <MapPin size={16} color="#DC2626" />;
    case 'Calendar':
      return <Calendar size={16} color="#2563EB" />;
    case 'MessageSquare':
      return <MessageSquare size={16} color="#722F37" />;
    case 'ShoppingCart':
      return <ShoppingCart size={16} color="#059669" />;
    case 'Star':
      return <Star size={16} color="#F59E0B" />;
    case 'Sliders':
      return <Sliders size={16} color="#6366F1" />;
    case 'Users':
      return <Users size={16} color="#0284C7" />;
    case 'Compass':
      return <Compass size={16} color="#722F37" />;
    case 'LayoutGrid':
      return <LayoutGrid size={16} color="#722F37" />;
    case 'HelpCircle':
      return <HelpCircle size={16} color="#0284C7" />;
    case 'Globe':
      return <Globe size={16} color="#0D9488" />;
    default:
      return type === 'vendor' ? <Crown size={16} color="#722F37" /> : <Search size={16} color="#722F37" />;
  }
}
