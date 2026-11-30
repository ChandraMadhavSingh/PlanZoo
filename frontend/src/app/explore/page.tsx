'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Search,
  Filter,
  SlidersHorizontal,
  MapPin,
  Star,
  CheckCircle,
  RotateCcw,
  Sparkles,
  Users,
  IndianRupee,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, Category } from '@/lib/types';
import VendorCard from '@/components/VendorCard';
import { getStoredLocation, resolvePincodeQuick, DeliveryLocation } from '@/lib/location';

const CATEGORY_TITLES: Record<string, string> = {
  // Navigation Strip Tab IDs
  home: 'Event Professionals & Venues',
  'for-you': 'Event Professionals & Venues',
  venues: 'Venues',
  catering: 'Catering',
  photography: 'Photography',
  decoration: 'Decoration',
  entertainment: 'Entertainment',
  beauty: 'Beauty & Hair',
  planners: 'Planners',
  rituals: 'Pandits & Rituals',
  corporate: 'Corporate Events',
  rentals: 'Rentals & Stage',
  cakes: 'Cakes',
  invitations: 'Invitations',
  gifts: 'Gifts & Favors',
  mehendi: 'Mehendi',
  couture: 'Bridal Wear',
  cars: 'Luxury Cars',

  // Database / URL Category Filter IDs
  'cat-venues': 'Venues',
  'cat-caterers': 'Caterers services',
  'cat-catering': 'Caterers services',
  'cat-photography': 'Photography',
  'cat-decoration': 'Decoration',
  'cat-entertainment': 'Entertainment',
  'cat-fashion': 'Fashion Designer',
  'cat-beauty': 'Fashion Designer',
  'cat-event': 'Event Planners',
  'cat-planners': 'Event Planners',
  'cat-pandits': 'Pandits',
  'cat-rituals': 'Pandits',
  'cat-cakes': 'Cakes/Desserts',
  'cat-mehendi': 'Mehendi Artists',
  'cat-make': 'make up artist',
  'cat-makeup-artist': 'make up artist',
  'cat-vehical': 'Vehical',
  'cat-cars': 'Vehical',
  'cat-corporate': 'Corporate Events',
  'cat-rentals': 'Rentals & Stage',
  'cat-invitations': 'Invitations',
  'cat-gifts': 'Gifts & Favors',
  'cat-couture': 'Bridal Wear',
  'cat-other': 'Event Services',
};

function getCategoryDisplayName(catOrId: string, dynamicCategories: Category[] = []): string {
  if (!catOrId) return 'Event Professionals & Venues';
  
  if (dynamicCategories.length > 0) {
    const clean = catOrId.toLowerCase().trim();
    const cleanNoCat = clean.replace(/^cat-/, '');
    const found = dynamicCategories.find(
      (c) =>
        c.id.toLowerCase() === clean ||
        c.slug.toLowerCase() === clean ||
        c.id.toLowerCase() === `cat-${cleanNoCat}` ||
        c.slug.toLowerCase() === cleanNoCat ||
        c.name.toLowerCase() === clean
    );
    if (found) return found.name;
  }

  if (CATEGORY_TITLES[catOrId]) {
    return CATEGORY_TITLES[catOrId];
  }
  if (catOrId.startsWith('cat-')) {
    return catOrId
      .replace(/^cat-/, '')
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return catOrId;
}

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Filters State
  const [activeCatId, setActiveCatId] = useState(searchParams.get('catId') || '');
  const [query, setQuery] = useState(searchParams.get('query') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [city, setCity] = useState(() => {
    const urlCity = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('city') : null;
    if (urlCity) return urlCity;
    const stored = getStoredLocation();
    if (stored && stored.city) return stored.city;
    return 'All Cities';
  });
  const [availableCities, setAvailableCities] = useState<string[]>(() => {
    const initial = [
      'All Cities',
      'Bhilai',
      'Raipur',
      'Mumbai',
      'Delhi NCR',
      'Bangalore',
      'Goa',
      'Udaipur',
      'Jaipur',
    ];
    const stored = getStoredLocation();
    if (stored?.city && !initial.includes(stored.city)) {
      initial.push(stored.city);
    }
    return initial;
  });
  const MIN_INVESTMENT = 10000;
  const MAX_INVESTMENT = 50000000;

  const [minRating, setMinRating] = useState<number | undefined>(undefined);
  const [maxPrice, setMaxPrice] = useState<number>(() => {
    const p = searchParams.get('maxPrice');
    return p ? Number(p) : MAX_INVESTMENT;
  });
  const [priceInput, setPriceInput] = useState<string>(() => {
    const p = searchParams.get('maxPrice');
    const val = p ? Number(p) : MAX_INVESTMENT;
    return val.toLocaleString('en-IN');
  });

  const handlePriceInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value.replace(/[^0-9]/g, '');
    if (!rawVal) {
      setPriceInput('');
      return;
    }
    const num = Number(rawVal);
    setPriceInput(num.toLocaleString('en-IN'));
    if (num >= MIN_INVESTMENT && num <= MAX_INVESTMENT) {
      setMaxPrice(num);
    }
  };

  const handlePriceInputBlur = () => {
    const rawVal = priceInput.replace(/[^0-9]/g, '');
    const num = Number(rawVal);
    if (!rawVal || isNaN(num) || num < MIN_INVESTMENT) {
      setMaxPrice(MIN_INVESTMENT);
      setPriceInput(MIN_INVESTMENT.toLocaleString('en-IN'));
    } else if (num > MAX_INVESTMENT) {
      setMaxPrice(MAX_INVESTMENT);
      setPriceInput(MAX_INVESTMENT.toLocaleString('en-IN'));
    } else {
      setMaxPrice(num);
      setPriceInput(num.toLocaleString('en-IN'));
    }
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setMaxPrice(val);
    setPriceInput(val.toLocaleString('en-IN'));
  };

  const sliderPercentage = Math.min(
    100,
    Math.max(0, ((maxPrice - MIN_INVESTMENT) / (MAX_INVESTMENT - MIN_INVESTMENT)) * 100)
  );

  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState('recommended');
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  // Sync with global delivery location changes from Navbar / LocationModal
  useEffect(() => {
    const handleLocationChange = (e: Event) => {
      const customEvent = e as CustomEvent<any>;
      if (customEvent.detail) {
        let newCity = '';
        if (typeof customEvent.detail === 'string') {
          const pin = customEvent.detail;
          const quick = resolvePincodeQuick(pin);
          newCity = quick?.city || '';
        } else if (customEvent.detail && customEvent.detail.city) {
          newCity = customEvent.detail.city;
        }
        if (newCity) {
          setCity(newCity);
          setAvailableCities((prev) => (prev.includes(newCity) ? prev : [...prev, newCity]));
        }
      }
    };

    window.addEventListener('planzoo_location_changed', handleLocationChange);
    return () => window.removeEventListener('planzoo_location_changed', handleLocationChange);
  }, []);

  // Sync with searchParams if URL search query changes (e.g. back/forward, direct link)
  useEffect(() => {
    const cat = searchParams.get('category') || 'all';
    const cId = searchParams.get('catId') || (cat.startsWith('cat-') ? cat.replace(/^cat-/, '') : '');
    const q = searchParams.get('query') || '';
    const c = searchParams.get('city');

    setActiveCatId(cId);
    setCategory(cat);
    setQuery(q);
    if (c) setCity(c);
  }, [searchParams.toString()]);

  // Instant zero-lag cross-component event sync when clicking any category tab
  useEffect(() => {
    const handleCategorySelected = (e: Event) => {
      const customEvent = e as CustomEvent<{
        catId: string;
        categoryFilter?: string;
        name: string;
        query?: string;
        href?: string;
      }>;
      if (customEvent.detail) {
        const { catId, categoryFilter, query: qParam } = customEvent.detail;
        setActiveCatId(catId);
        setQuery(qParam !== undefined ? qParam : '');
        const nextCat = categoryFilter || (catId !== 'home' ? `cat-${catId}` : 'all');
        setCategory(nextCat);
      }
    };

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const cat = params.get('category') || 'all';
      const catId = params.get('catId') || (cat.startsWith('cat-') ? cat.replace(/^cat-/, '') : '');
      const q = params.get('query') || '';
      setActiveCatId(catId);
      setCategory(cat);
      setQuery(q);
    };

    window.addEventListener('planzoo_category_selected', handleCategorySelected);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('planzoo_category_selected', handleCategorySelected);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  useEffect(() => {
    api.getCategories().then((cats) => {
      if (cats && cats.length > 0) setCategories(cats);
    });
    api.getCities().then((cityList) => {
      if (cityList && cityList.length > 0) {
        setAvailableCities((prev) => Array.from(new Set(['All Cities', ...prev, ...cityList])));
      }
    });
  }, []);

  const loadVendors = async () => {
    setLoading(true);
    try {
      let activeCat = category;
      let activeQ = query;
      let activeCity = city;

      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const urlCat = urlParams.get('category');
        const urlQ = urlParams.get('query');
        const urlCity = urlParams.get('city');
        if (urlCat) activeCat = urlCat;
        if (urlQ !== null) activeQ = urlQ;
        if (urlCity) activeCity = urlCity;
      }

      const data = await api.getVendors({
        query: activeQ.trim() || undefined,
        category: activeCat !== 'all' ? activeCat : undefined,
        city: activeCity !== 'All Cities' ? activeCity : undefined,
        minRating,
        maxPrice: maxPrice < MAX_INVESTMENT ? maxPrice : undefined,
        verifiedOnly: verifiedOnly || undefined,
        liveOnly: true,
        sort,
      });
      setVendors(data.filter((v) => v.isLive !== false));
    } catch {
      setVendors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVendors();
  }, [query, category, city, minRating, maxPrice, verifiedOnly, sort]);

  const resetFilters = () => {
    setActiveCatId('');
    setQuery('');
    setCategory('all');
    setCity('All Cities');
    setMinRating(undefined);
    setMaxPrice(MAX_INVESTMENT);
    setPriceInput(MAX_INVESTMENT.toLocaleString('en-IN'));
    setVerifiedOnly(false);
    setSort('recommended');
  };

  const activeFiltersCount =
    (category !== 'all' ? 1 : 0) +
    (city !== 'All Cities' ? 1 : 0) +
    (minRating ? 1 : 0) +
    (maxPrice < MAX_INVESTMENT ? 1 : 0) +
    (verifiedOnly ? 1 : 0);

  const ratingCounts = useMemo(() => {
    const total = vendors.length;
    const over45 = vendors.filter((v) => (v.rating || 0) >= 4.5).length;
    const over48 = vendors.filter((v) => (v.rating || 0) >= 4.8).length;
    return { total, over45, over48 };
  }, [vendors]);

  const sectionHeadline = useMemo(() => {
    let catId = activeCatId;
    let currentCatFilter = category;
    let q = query ? query.trim() : '';

    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlCatId = urlParams.get('catId');
      const urlCat = urlParams.get('category');
      const urlQ = urlParams.get('query');

      if (urlCatId) {
        catId = urlCatId;
      } else if (urlCat && urlCat !== 'all') {
        catId = urlCat.replace(/^cat-/, '');
      }

      if (urlCat) {
        currentCatFilter = urlCat;
      }
      if (urlQ !== null) {
        q = urlQ.trim();
      }
    }

    if (!catId) {
      catId =
        searchParams.get('catId') ||
        (currentCatFilter && currentCatFilter !== 'all' ? currentCatFilter.replace(/^cat-/, '') : '') ||
        '';
    }

    if (!currentCatFilter || currentCatFilter === 'all') {
      currentCatFilter = searchParams.get('category') || 'all';
    }

    // 1. Direct category tab from CategoryNavStrip has top priority
    const cleanCatId = (catId || '').toLowerCase().trim();
    const cleanNoCat = cleanCatId.replace(/^cat-/, '');
    const matchedCategory = categories.find(
      (c) =>
        c.id.toLowerCase() === cleanCatId ||
        c.slug.toLowerCase() === cleanCatId ||
        c.id.toLowerCase() === `cat-${cleanNoCat}` ||
        c.slug.toLowerCase() === cleanNoCat ||
        c.name.toLowerCase() === cleanCatId
    );

    if (catId && (matchedCategory || CATEGORY_TITLES[catId])) {
      const catTitle = matchedCategory ? matchedCategory.name : (CATEGORY_TITLES[catId] || getCategoryDisplayName(catId, categories));
      // Only show sub-service query if it actually belongs to related services of THIS active category
      const relatedForThisCat =
        (matchedCategory?.subcategories && matchedCategory.subcategories.length > 0)
          ? matchedCategory.subcategories
          : (CATEGORY_RELATED_SERVICES[catId] || CATEGORY_RELATED_SERVICES[`cat-${catId}`] || []);
      const isSubServiceOfThisCat = relatedForThisCat.some((s) => s.toLowerCase() === q.toLowerCase());

      if (q && isSubServiceOfThisCat && q.toLowerCase() !== catTitle.toLowerCase() && q.toLowerCase() !== catId.toLowerCase()) {
        return `Explore ${q}`;
      }
      return `Explore ${catTitle}`;
    }

    // 2. Category filter parameter (e.g. cat-rituals)
    if (currentCatFilter && currentCatFilter !== 'all') {
      const displayName = getCategoryDisplayName(currentCatFilter, categories);
      return `Explore ${displayName}`;
    }

    // 3. Standalone query
    if (q) {
      return `Explore ${q}`;
    }

    return 'Explore Event Professionals & Venues';
  }, [activeCatId, category, query, searchParams, categories]);

  const currentKey = useMemo(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const urlCatId = urlParams.get('catId');
      const urlCat = urlParams.get('category');
      if (urlCatId) return urlCatId;
      if (urlCat && urlCat !== 'all') return urlCat.replace(/^cat-/, '');
    }
    return (
      activeCatId ||
      searchParams.get('catId') ||
      (category !== 'all' ? category.replace(/^cat-/, '') : null) ||
      (searchParams.get('category') && searchParams.get('category') !== 'all'
        ? (searchParams.get('category') || '').replace(/^cat-/, '')
        : null)
    );
  }, [activeCatId, category, searchParams]);

  const activeRelatedServices = useMemo(() => {
    if (!currentKey) return [];
    const keyClean = currentKey.toLowerCase().trim();
    const keyNoCat = keyClean.replace(/^cat-/, '');
    const matchedCategory = categories.find(
      (c) =>
        c.id.toLowerCase() === keyClean ||
        c.slug.toLowerCase() === keyClean ||
        c.id.toLowerCase() === `cat-${keyNoCat}` ||
        c.slug.toLowerCase() === keyNoCat ||
        c.name.toLowerCase() === keyClean
    );
    if (matchedCategory && Array.isArray(matchedCategory.subcategories) && matchedCategory.subcategories.length > 0) {
      return matchedCategory.subcategories;
    }
    return (
      CATEGORY_RELATED_SERVICES[currentKey] ||
      CATEGORY_RELATED_SERVICES[`cat-${currentKey}`] ||
      []
    );
  }, [currentKey, categories]);

  return (
    <div style={{ paddingTop: '32px', paddingBottom: '80px' }}>
      <div className="container">
        
        {/* Page Header */}
        <div style={{ marginBottom: '20px' }}>
          <h1
            suppressHydrationWarning
            className="explore-page-title"
            style={{ fontSize: 'clamp(22px, 2.2vw, 28px)', fontWeight: 600, letterSpacing: '-0.015em', margin: '0 0 10px 0' }}
          >
            {sectionHeadline}
          </h1>

          {/* Related Services Inside this Category Tab */}
          {activeRelatedServices.length > 0 && (
            <div
              suppressHydrationWarning
              className="explore-related-services"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '12px' }}
            >
              <span
                className="explore-related-label"
                style={{ fontSize: '12px', fontWeight: 700, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.03em', marginRight: '4px' }}
              >
                Related Services:
              </span>
              <div className="explore-related-pills">
                {activeRelatedServices.map((service) => {
                  const isSelected = query.toLowerCase() === service.toLowerCase();
                  return (
                    <button
                      key={service}
                      type="button"
                      className={`explore-related-pill${isSelected ? ' active' : ''}`}
                      onClick={() => {
                        const nextQ = isSelected ? '' : service;
                        setQuery(nextQ);
                        const currentCat = category !== 'all' ? category : (activeCatId ? `cat-${activeCatId}` : '');
                        const catParam = currentCat ? `&category=${currentCat}` : '';
                        const catIdParam = activeCatId ? `&catId=${activeCatId}` : '';
                        const qParam = nextQ ? `query=${encodeURIComponent(nextQ)}` : '';
                        const newSearch = [qParam, catParam.replace('&', ''), catIdParam.replace('&', '')].filter(Boolean).join('&');
                        router.push(`/explore${newSearch ? `?${newSearch}` : ''}`, { scroll: false });
                      }}
                      style={{
                        padding: '5px 12px',
                        borderRadius: '9999px',
                        fontSize: '12.5px',
                        fontWeight: isSelected ? 700 : 500,
                        backgroundColor: isSelected ? '#722F37' : '#F8F4EE',
                        color: isSelected ? '#FFFFFF' : '#252C35',
                        border: `1px solid ${isSelected ? '#722F37' : '#E8E0D5'}`,
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        boxShadow: '0 1px 3px rgba(37, 44, 53, 0.04)',
                      }}
                    >
                      {service}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Search & Top Action Bar */}
        <div
          className="glass-panel"
          style={{
            padding: '16px',
            marginBottom: '28px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          {/* Search Input */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1', minWidth: 'min(100%, 240px)' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search
                size={18}
                color="#9CA3AF"
                style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by vendor name, cuisine, lighting, mandap, drone..."
                style={{ width: '100%', paddingLeft: '40px', borderRadius: 'var(--radius-pill)', height: '46px' }}
              />
            </div>
          </div>
        </div>

        {/* Main Content Layout: Sidebar Filters + Results */}
        <div style={{ display: 'grid', gridTemplateColumns: '330px 1fr', gap: '32px' }} className="explore-layout">
          
          {/* Left Sidebar Filter Panel */}
          <aside
            style={{
              backgroundColor: '#FFF',
              borderRadius: 'var(--radius-lg)',
              border: '1px solid var(--border-light)',
              padding: '22px 20px',
              height: 'fit-content',
              display: 'flex',
              flexDirection: 'column',
              gap: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div
                suppressHydrationWarning
                style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '16px' }}
              >
                <SlidersHorizontal size={18} /> Filters {activeFiltersCount > 0 && `(${activeFiltersCount})`}
              </div>
              {activeFiltersCount > 0 && (
                <button
                  onClick={resetFilters}
                  style={{ fontSize: '12px', color: 'var(--brand-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <RotateCcw size={12} /> Reset
                </button>
              )}
            </div>

            {/* City Filter */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
                City / Location
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                style={{ width: '100%', fontSize: '13px' }}
              >
                {availableCities.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>

            {/* Investment / Price Range Slider */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '10px' }}>
                <label style={{ fontSize: '13.5px', fontWeight: 700, color: '#252C35', flex: 1 }}>
                  Budget
                </label>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    border: '1.5px solid #722F37',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    backgroundColor: '#FFFFFF',
                    flexShrink: 0,
                    minWidth: '122px',
                    boxSizing: 'border-box',
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#333333', marginRight: '5px', flexShrink: 0 }}>
                    Rs.
                  </span>
                  <input
                    type="text"
                    value={mounted ? priceInput : '5,00,00,000'}
                    onChange={handlePriceInputChange}
                    onBlur={handlePriceInputBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="investment-amount-input"
                  />
                </div>
              </div>

              <div style={{ position: 'relative', width: '100%', padding: '2px 0' }}>
                <input
                  type="range"
                  min={MIN_INVESTMENT}
                  max={MAX_INVESTMENT}
                  step={10000}
                  value={maxPrice}
                  onChange={handleSliderChange}
                  className="investment-range-slider"
                  style={{
                    background: `linear-gradient(to right, #722F37 0%, #722F37 ${sliderPercentage}%, #E8E0D5 ${sliderPercentage}%, #E8E0D5 100%)`,
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#6B7280', fontWeight: 500, marginTop: '4px' }}>
                <span>Rs. 10,000</span>
                <span>Rs. 5,00,00,000</span>
              </div>
            </div>

            {/* Minimum Rating */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
                Customer Rating
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                {[
                  { label: `All (${ratingCounts.total})`, val: undefined },
                  { label: `4.5+ ★ (${ratingCounts.over45})`, val: 4.5 },
                  { label: `4.8+ ★ (${ratingCounts.over48})`, val: 4.8 },
                ].map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setMinRating(item.val)}
                    style={{
                      flex: 1,
                      padding: '8px',
                      borderRadius: 'var(--radius-md)',
                      fontSize: '12px',
                      fontWeight: 600,
                      border: minRating === item.val ? '1.5px solid var(--brand-primary)' : '1px solid var(--border-light)',
                      backgroundColor: minRating === item.val ? 'var(--rose-50)' : 'transparent',
                      color: minRating === item.val ? 'var(--brand-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--border-light)', paddingTop: '16px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={verifiedOnly}
                  onChange={(e) => setVerifiedOnly(e.target.checked)}
                  style={{ accentColor: 'var(--brand-primary)', width: '16px', height: '16px' }}
                />
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <CheckCircle size={14} color="#2563EB" /> Verified Vendors Only
                </span>
              </label>
            </div>
          </aside>

          {/* Results Column */}
          <main>
            {/* Sorting & Result Counts Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div suppressHydrationWarning>
                <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {vendors.length} Verified Vendors Found
                </span>
                {(category !== 'all' || activeCatId) && (
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)', marginLeft: '6px' }}>
                    in {getCategoryDisplayName(category !== 'all' ? category : activeCatId, categories)}
                  </span>
                )}
              </div>

              {/* Sorting */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Sort by:</span>
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    style={{ fontSize: '13px', fontWeight: 600, padding: '6px 12px', borderRadius: 'var(--radius-pill)' }}
                  >
                    <option value="recommended">Recommended</option>
                    <option value="popular">Most Popular</option>
                    <option value="rating">Highest Rated</option>
                    <option value="price_asc">Price: Low to High</option>
                    <option value="price_desc">Price: High to Low</option>
                    <option value="nearest">Nearest First</option>
                    <option value="most_booked">Most Booked</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Results Grid / List */}
            {loading ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '24px',
                }}
                className="explore-results-grid"
              >
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} style={{ height: '380px', borderRadius: 'var(--radius-lg)' }} className="skeleton" />
                ))}
              </div>
            ) : vendors.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '64px 20px',
                  backgroundColor: '#FFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: 'var(--rose-50)',
                    color: 'var(--brand-primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '16px',
                  }}
                >
                  <Search size={28} />
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>
                  No matching event vendors found
                </h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', maxWidth: '420px', margin: '0 auto 20px auto' }}>
                  Try loosening your price or rating filter, or search across &ldquo;All Cities&rdquo; to view top-tier traveling professionals.
                </p>
                <button onClick={resetFilters} className="btn-primary" style={{ padding: '10px 24px' }}>
                  <RotateCcw size={16} /> Reset All Filters
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                  gap: '24px',
                }}
                className="explore-results-grid"
              >
                {vendors.map((vendor) => (
                  <VendorCard key={vendor.id} vendor={vendor} />
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

const CATEGORY_RELATED_SERVICES: Record<string, string[]> = {
  venues: ['Venues & Halls', 'Resorts & Destination Weddings', 'Accommodation & Hospitality', 'Wedding Guest Accommodation'],
  'cat-venues': ['Venues & Halls', 'Resorts & Destination Weddings', 'Accommodation & Hospitality', 'Wedding Guest Accommodation'],
  caterers: ['Catering & Food', 'Private Chefs', 'Live Food Counters', 'Bartending Services', 'Bartender & Mixologist Hire', 'Food Trucks & Mobile Catering', 'Private Dining Experiences'],
  'cat-caterers': ['Catering & Food', 'Private Chefs', 'Live Food Counters', 'Bartending Services', 'Bartender & Mixologist Hire', 'Food Trucks & Mobile Catering', 'Private Dining Experiences'],
  catering: ['Catering & Food', 'Private Chefs', 'Live Food Counters', 'Bartending Services', 'Bartender & Mixologist Hire', 'Food Trucks & Mobile Catering', 'Private Dining Experiences'],
  'cat-catering': ['Catering & Food', 'Private Chefs', 'Live Food Counters', 'Bartending Services', 'Bartender & Mixologist Hire', 'Food Trucks & Mobile Catering', 'Private Dining Experiences'],
  photography: ['Photography & Videography', 'Photo Booths', 'Wedding Album Printing'],
  'cat-photography': ['Photography & Videography', 'Photo Booths', 'Wedding Album Printing'],
  decoration: ['Decoration & Styling', 'Florists & Flowers', 'Flower Bouquets & Delivery', 'Special Effects'],
  'cat-decoration': ['Decoration & Styling', 'Florists & Flowers', 'Flower Bouquets & Delivery', 'Special Effects'],
  entertainment: ['Music & Entertainment', 'Live Bands & Singers', 'Anchors & Emcees', 'Magicians & Clowns', 'Celebrity & Special Performers', 'Wedding Choreographers', 'Dance & Music Classes', 'Artists & Activities', 'Caricature & Face Painting', 'Bouncy Castles & Kids\' Activities'],
  'cat-entertainment': ['Music & Entertainment', 'Live Bands & Singers', 'Anchors & Emcees', 'Magicians & Clowns', 'Celebrity & Special Performers', 'Wedding Choreographers', 'Dance & Music Classes', 'Artists & Activities', 'Caricature & Face Painting', 'Bouncy Castles & Kids\' Activities'],
  fashion: ['Makeup, Beauty & Styling', 'Bridal Styling', 'Groom Styling', 'Saree Draping Services'],
  'cat-fashion': ['Makeup, Beauty & Styling', 'Bridal Styling', 'Groom Styling', 'Saree Draping Services'],
  beauty: ['Makeup, Beauty & Styling', 'Bridal Styling', 'Groom Styling', 'Saree Draping Services'],
  'cat-beauty': ['Makeup, Beauty & Styling', 'Bridal Styling', 'Groom Styling', 'Saree Draping Services'],
  event: ['Event & Wedding Planners', 'Pre-Wedding & Wedding Events', 'Proposal Planning', 'Baby Shower Planning', 'Anniversary Planning', 'Engagement Planning', 'Sangeet & Reception Planning', 'Bachelor & Bachelorette Parties', 'Birthday & Kids\' Parties', 'Housewarming Celebrations', 'Naming Ceremonies', 'Graduation & Farewell Parties', 'Retirement Parties', 'Reunions & Get-Togethers', 'Festival Celebrations', 'College Fests & Youth Events', 'Pool Parties', 'Yacht & Boat Parties', 'Adventure & Outdoor Activities', 'Event Consultancy'],
  'cat-event': ['Event & Wedding Planners', 'Pre-Wedding & Wedding Events', 'Proposal Planning', 'Baby Shower Planning', 'Anniversary Planning', 'Engagement Planning', 'Sangeet & Reception Planning', 'Bachelor & Bachelorette Parties', 'Birthday & Kids\' Parties', 'Housewarming Celebrations', 'Naming Ceremonies', 'Graduation & Farewell Parties', 'Retirement Parties', 'Reunions & Get-Togethers', 'Festival Celebrations', 'College Fests & Youth Events', 'Pool Parties', 'Yacht & Boat Parties', 'Adventure & Outdoor Activities', 'Event Consultancy'],
  planners: ['Event & Wedding Planners', 'Pre-Wedding & Wedding Events', 'Proposal Planning', 'Baby Shower Planning', 'Anniversary Planning', 'Engagement Planning', 'Sangeet & Reception Planning', 'Bachelor & Bachelorette Parties', 'Birthday & Kids\' Parties', 'Housewarming Celebrations', 'Naming Ceremonies', 'Graduation & Farewell Parties', 'Retirement Parties', 'Reunions & Get-Togethers', 'Festival Celebrations', 'College Fests & Youth Events', 'Pool Parties', 'Yacht & Boat Parties', 'Adventure & Outdoor Activities', 'Event Consultancy'],
  pandits: ['Pandits & Priests', 'Wedding Ritual Services', 'Religious Functions', 'Religious & Cultural Events'],
  'cat-pandits': ['Pandits & Priests', 'Wedding Ritual Services', 'Religious Functions', 'Religious & Cultural Events'],
  rituals: ['Pandits & Priests', 'Wedding Ritual Services', 'Religious Functions', 'Religious & Cultural Events'],
  'cat-rituals': ['Pandits & Priests', 'Wedding Ritual Services', 'Religious Functions', 'Religious & Cultural Events'],
  corporate: ['Corporate Events', 'Corporate & Event Technology', 'Exhibitions & Trade Shows', 'Conferences & Seminars', 'Product Launches', 'Award Ceremonies', 'Team-Building Activities', 'Event Registration Services', 'Livestreaming Services', 'Event Marketing & Promotion'],
  'cat-corporate': ['Corporate Events', 'Corporate & Event Technology', 'Exhibitions & Trade Shows', 'Conferences & Seminars', 'Product Launches', 'Award Ceremonies', 'Team-Building Activities', 'Event Registration Services', 'Livestreaming Services', 'Event Marketing & Promotion'],
  rentals: ['Rentals & Event Equipment', 'Tent & Canopy Rentals', 'Furniture Rentals', 'Event Furniture & Decor Rentals', 'Sound & Lighting', 'LED Screens & Stage Equipment', 'Fireworks & Pyrotechnics', 'Generators & Power Backup', 'Air Conditioning & Cooling Rentals', 'Security & Event Staff', 'Event Staff & Waiters', 'Valet Parking', 'Guest Management', 'Event Cleaning Services', 'Event Permissions & Logistics', 'Event Insurance'],
  'cat-rentals': ['Rentals & Event Equipment', 'Tent & Canopy Rentals', 'Furniture Rentals', 'Event Furniture & Decor Rentals', 'Sound & Lighting', 'LED Screens & Stage Equipment', 'Fireworks & Pyrotechnics', 'Generators & Power Backup', 'Air Conditioning & Cooling Rentals', 'Security & Event Staff', 'Event Staff & Waiters', 'Valet Parking', 'Guest Management', 'Event Cleaning Services', 'Event Permissions & Logistics', 'Event Insurance'],
  cakes: ['Cakes & Desserts', 'Bakeries & Custom Cakes'],
  invitations: ['Invitations & Gifts', 'Invitation Designers', 'Wedding Invitation Printing', 'Party Supplies & Accessories'],
  gifts: ['Return Gifts & Wedding Favours', 'Corporate Gifting', 'Personalised Gifts', 'Custom Merchandise'],
  mehendi: ['Mehendi Artists', 'Haldi & Mehendi Planning'],
  make: ['Bridal Makeup', 'HD Airbrush Makeup', 'Party & Reception Makeup', 'Hairstyling & Saree Draping', 'Pre-Bridal Packages'],
  'cat-make': ['Bridal Makeup', 'HD Airbrush Makeup', 'Party & Reception Makeup', 'Hairstyling & Saree Draping', 'Pre-Bridal Packages'],
  'makeup-artist': ['Bridal Makeup', 'HD Airbrush Makeup', 'Party & Reception Makeup', 'Hairstyling & Saree Draping', 'Pre-Bridal Packages'],
  'cat-makeup-artist': ['Bridal Makeup', 'HD Airbrush Makeup', 'Party & Reception Makeup', 'Hairstyling & Saree Draping', 'Pre-Bridal Packages'],
  couture: ['Bridal Wear & Groom Wear', 'Clothing & Accessories', 'Jewellery & Accessories', 'Costume & Dress Rentals'],
  vehical: ['Wedding Cars & Luxury Vehicles', 'Transportation & Travel'],
  'cat-vehical': ['Wedding Cars & Luxury Vehicles', 'Transportation & Travel'],
  cars: ['Wedding Cars & Luxury Vehicles', 'Transportation & Travel'],
  'cat-cars': ['Wedding Cars & Luxury Vehicles', 'Transportation & Travel'],
};

function ExplorePageInner() {
  const searchParams = useSearchParams();
  const key = searchParams ? searchParams.toString() : 'explore';
  return <ExploreContent key={key} />;
}

export default function ExplorePage() {
  return (
    <React.Suspense fallback={<div className="container" style={{ padding: '60px 20px' }}><div style={{ height: '480px', borderRadius: 'var(--radius-xl)' }} className="skeleton" /></div>}>
      <ExplorePageInner />
    </React.Suspense>
  );
}
