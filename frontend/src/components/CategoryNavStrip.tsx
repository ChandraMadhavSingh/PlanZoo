'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { useLanguage } from '@/lib/language';
import { api } from '@/lib/api';

export interface CategoryItem {
  id: string;
  name: string;
  iconType: string;
  categoryFilter?: string;
  relatedServices?: string[];
}

interface CategoryNavStripProps {
  activeId?: string;
  onSelectCategory?: (id: string, filter?: string) => void;
  customCategories?: CategoryItem[];
}

// PlanZoo Event & Celebration Categories with all 100 related celebration services placed inside their category tab
const defaultCategories: CategoryItem[] = [
  {
    id: 'venues',
    name: 'Venues',
    iconType: 'venues',
    categoryFilter: 'cat-venues',
    relatedServices: [
      'Venues & Halls',
      'Resorts & Destination Weddings',
      'Accommodation & Hospitality',
      'Wedding Guest Accommodation',
    ],
  },
  {
    id: 'catering',
    name: 'Catering',
    iconType: 'catering',
    categoryFilter: 'cat-catering',
    relatedServices: [
      'Catering & Food',
      'Private Chefs',
      'Live Food Counters',
      'Bartending Services',
      'Bartender & Mixologist Hire',
      'Food Trucks & Mobile Catering',
      'Private Dining Experiences',
    ],
  },
  {
    id: 'photography',
    name: 'Photography',
    iconType: 'photography',
    categoryFilter: 'cat-photography',
    relatedServices: [
      'Photography & Videography',
      'Photo Booths',
      'Wedding Album Printing',
    ],
  },
  {
    id: 'decoration',
    name: 'Decoration',
    iconType: 'decoration',
    categoryFilter: 'cat-decoration',
    relatedServices: [
      'Decoration & Styling',
      'Florists & Flowers',
      'Flower Bouquets & Delivery',
      'Special Effects',
    ],
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    iconType: 'entertainment',
    categoryFilter: 'cat-entertainment',
    relatedServices: [
      'Music & Entertainment',
      'Live Bands & Singers',
      'Anchors & Emcees',
      'Magicians & Clowns',
      'Celebrity & Special Performers',
      'Wedding Choreographers',
      'Dance & Music Classes',
      'Artists & Activities',
      'Caricature & Face Painting',
      'Bouncy Castles & Kids\' Activities',
    ],
  },
  {
    id: 'beauty',
    name: 'Beauty & Hair',
    iconType: 'beauty',
    categoryFilter: 'cat-beauty',
    relatedServices: [
      'Makeup, Beauty & Styling',
      'Bridal Styling',
      'Groom Styling',
      'Saree Draping Services',
    ],
  },
  {
    id: 'planners',
    name: 'Planners',
    iconType: 'planners',
    categoryFilter: 'cat-planners',
    relatedServices: [
      'Event & Wedding Planners',
      'Pre-Wedding & Wedding Events',
      'Proposal Planning',
      'Baby Shower Planning',
      'Anniversary Planning',
      'Engagement Planning',
      'Sangeet & Reception Planning',
      'Bachelor & Bachelorette Parties',
      'Birthday & Kids\' Parties',
      'Housewarming Celebrations',
      'Naming Ceremonies',
      'Graduation & Farewell Parties',
      'Retirement Parties',
      'Reunions & Get-Togethers',
      'Festival Celebrations',
      'College Fests & Youth Events',
      'Pool Parties',
      'Yacht & Boat Parties',
      'Adventure & Outdoor Activities',
      'Event Consultancy',
    ],
  },
  // Newly Added Distinct Categories at Front from the 100 Services List
  {
    id: 'rituals',
    name: 'Pandits & Rituals',
    iconType: 'rituals',
    categoryFilter: 'cat-rituals',
    relatedServices: [
      'Pandits & Priests',
      'Wedding Ritual Services',
      'Religious Functions',
      'Religious & Cultural Events',
    ],
  },
  {
    id: 'corporate',
    name: 'Corporate Events',
    iconType: 'corporate',
    categoryFilter: 'cat-corporate',
    relatedServices: [
      'Corporate Events',
      'Corporate & Event Technology',
      'Exhibitions & Trade Shows',
      'Conferences & Seminars',
      'Product Launches',
      'Award Ceremonies',
      'Team-Building Activities',
      'Event Registration Services',
      'Livestreaming Services',
      'Event Marketing & Promotion',
    ],
  },
  {
    id: 'rentals',
    name: 'Rentals & Stage',
    iconType: 'rentals',
    categoryFilter: 'cat-rentals',
    relatedServices: [
      'Rentals & Event Equipment',
      'Tent & Canopy Rentals',
      'Furniture Rentals',
      'Event Furniture & Decor Rentals',
      'Sound & Lighting',
      'LED Screens & Stage Equipment',
      'Fireworks & Pyrotechnics',
      'Generators & Power Backup',
      'Air Conditioning & Cooling Rentals',
      'Security & Event Staff',
      'Event Staff & Waiters',
      'Valet Parking',
      'Guest Management',
      'Event Cleaning Services',
      'Event Permissions & Logistics',
      'Event Insurance',
    ],
  },
  {
    id: 'cakes',
    name: 'Cakes',
    iconType: 'cakes',
    categoryFilter: 'cat-cakes',
    relatedServices: ['Cakes & Desserts', 'Bakeries & Custom Cakes'],
  },
  {
    id: 'invitations',
    name: 'Invitations',
    iconType: 'invitations',
    categoryFilter: 'cat-invitations',
    relatedServices: [
      'Invitations & Gifts',
      'Invitation Designers',
      'Wedding Invitation Printing',
      'Party Supplies & Accessories',
    ],
  },
  {
    id: 'gifts',
    name: 'Gifts & Favors',
    iconType: 'gifts',
    categoryFilter: 'cat-gifts',
    relatedServices: [
      'Return Gifts & Wedding Favours',
      'Corporate Gifting',
      'Personalised Gifts',
      'Custom Merchandise',
    ],
  },
  {
    id: 'mehendi',
    name: 'Mehendi',
    iconType: 'mehendi',
    categoryFilter: 'cat-mehendi',
    relatedServices: ['Mehendi Artists', 'Haldi & Mehendi Planning'],
  },
  {
    id: 'couture',
    name: 'Bridal Wear',
    iconType: 'couture',
    categoryFilter: 'cat-couture',
    relatedServices: [
      'Bridal Wear & Groom Wear',
      'Clothing & Accessories',
      'Jewellery & Accessories',
      'Costume & Dress Rentals',
    ],
  },
  {
    id: 'cars',
    name: 'Luxury Cars',
    iconType: 'cars',
    categoryFilter: 'cat-cars',
    relatedServices: [
      'Wedding Cars & Luxury Vehicles',
      'Transportation & Travel',
    ],
  },
];

function CategoryNavStripContent({
  activeId,
  onSelectCategory,
  customCategories,
}: CategoryNavStripProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useLanguage();

  const searchParamsKey = searchParams.toString();
  const isHidden =
    pathname?.startsWith('/login') ||
    pathname?.startsWith('/signup') ||
    pathname?.startsWith('/notifications') ||
    pathname?.startsWith('/menu');

  const [dbCategories, setDbCategories] = useState<CategoryItem[] | null>(null);

  useEffect(() => {
    if (!customCategories && !isHidden) {
      // 1. Prioritize master categories directly from database
      api.getCategories().then((cats) => {
        if (cats && cats.length > 0) {
          const mapped: CategoryItem[] = cats.map((c) => {
            const tabId = c.slug || c.id.replace(/^cat-/, '');
            return {
              id: tabId,
              name: c.name, // Always use name from database categories table
              iconType: tabId,
              categoryFilter: c.id,
              relatedServices: Array.isArray(c.subcategories) ? c.subcategories : [],
            };
          });
          setDbCategories(mapped);
        } else {
          // Fallback to category tabs
          api.getCategoryTabs().then((tabs) => {
            if (tabs && tabs.length > 0) {
              const mapped: CategoryItem[] = tabs.map((tab) => ({
                id: tab.id,
                name: tab.name,
                iconType: tab.icon_type || tab.id,
                categoryFilter: tab.category_filter,
                relatedServices: defaultCategories.find((d) => d.id === tab.id)?.relatedServices || [],
              }));
              setDbCategories(mapped);
            }
          }).catch(() => {});
        }
      }).catch(() => {});
    }
  }, [customCategories, isHidden]);

  const categories = customCategories || dbCategories || defaultCategories;

  // Derive active category from current URL searchParams and pathname
  const derivedActiveId = useMemo(() => {
    if (activeId) return activeId;

    const catIdParam = searchParams.get('catId');
    if (catIdParam) {
      const found = categories.find((c) => c.id === catIdParam);
      if (found) return found.id;
    }

    if (pathname.startsWith('/explore')) {
      const categoryParam = searchParams.get('category');
      if (categoryParam) {
        const match = categories.find((c) => c.categoryFilter === categoryParam);
        if (match) return match.id;
      }

      const queryParam = searchParams.get('query');
      if (queryParam) {
        const match = categories.find(
          (c) =>
            c.name.toLowerCase() === queryParam.toLowerCase() ||
            c.id.toLowerCase() === queryParam.toLowerCase() ||
            (c.relatedServices && c.relatedServices.some((s) => s.toLowerCase() === queryParam.toLowerCase()))
        );
        if (match) return match.id;
      }
    }

    if (pathname === '/') {
      return '';
    }

    return '';
  }, [activeId, searchParams, pathname, categories]);

  // Optimistic ID so the icon shifts instantly on the very 1st click (0ms delay)
  const [optimisticId, setOptimisticId] = useState<string | null>(null);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [activeTabId, setActiveTabId] = useState<string>(derivedActiveId);

  useEffect(() => {
    setActiveTabId(derivedActiveId);
  }, [derivedActiveId]);

  useEffect(() => {
    const handleCatSelected = (e: Event) => {
      const custom = e as CustomEvent<{ catId: string }>;
      if (custom.detail?.catId) {
        setActiveTabId(custom.detail.catId);
      }
    };
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const catId = params.get('catId');
      if (catId) setActiveTabId(catId);
    };
    window.addEventListener('planzoo_category_selected', handleCatSelected);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('planzoo_category_selected', handleCatSelected);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Clear optimistic ID when route settles
  useEffect(() => {
    setOptimisticId(null);
  }, [pathname, searchParamsKey]);

  if (isHidden) {
    return null;
  }

  const currentActiveId = optimisticId || activeTabId || derivedActiveId;


  const getCategoryHref = (cat: CategoryItem) => {
    if (cat.id === 'home' || cat.id === 'for-you') {
      return '/';
    }
    const filter = cat.categoryFilter || `cat-${cat.id}`;
    return `/explore?category=${filter}&catId=${cat.id}`;
  };

  const handleItemClick = (e: React.MouseEvent, cat: CategoryItem) => {
    const filter = cat.categoryFilter || (cat.id !== 'home' ? `cat-${cat.id}` : 'all');
    const href = getCategoryHref(cat);

    setHoveredCatId(null);
    setOptimisticId(cat.id);
    setActiveTabId(cat.id);

    // Instant zero-lag cross-component event sync
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', href);
      window.dispatchEvent(
        new CustomEvent('planzoo_category_selected', {
          detail: {
            catId: cat.id,
            categoryFilter: filter,
            name: cat.name,
            query: '',
            href,
          },
        })
      );
      window.dispatchEvent(new PopStateEvent('popstate'));
    }

    if (onSelectCategory) {
      e.preventDefault();
      onSelectCategory(cat.id, filter);
      return;
    }

    if (pathname.startsWith('/explore')) {
      e.preventDefault();
      router.replace(href, { scroll: false });
    }
  };

  // Illustrated dual-tone line icons with champagne-gold (#D8C6A2) accents
  const renderIcon = (type: string) => {
    const cleanType = (type || '').toLowerCase().replace(/^cat-/, '').trim();
    switch (cleanType) {
      case 'home':
      case 'for-you':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M13 13V10C13 7.24 15.24 5 18 5C20.76 5 23 7.24 23 10V13" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M9 13H27L28.5 30C28.5 31.1 27.6 32 26.5 32H9.5C8.4 32 7.5 31.1 7.5 30L9 13Z" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M13.5 13C13.5 16 15.5 18 18 18C20.5 18 22.5 16 22.5 13H13.5Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
          </svg>
        );

      case 'venues':
      case 'venue':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 5C14 9 14 13 14 13H22C22 13 22 9 18 5Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="18" y1="3" x2="18" y2="5" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="7" y="13" width="22" height="17" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M15 30V22C15 20.3 16.3 19 18 19C19.7 19 21 20.3 21 22V30" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
            <rect x="9.5" y="15.5" width="3" height="3" fill="#D8C6A2" />
            <rect x="23.5" y="15.5" width="3" height="3" fill="#D8C6A2" />
          </svg>
        );

      case 'catering':
      case 'food-and-catering':
      case 'caterers':
      case 'caterers-services':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <line x1="18" y1="7" x2="18" y2="10" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="18" cy="6.5" r="1.5" fill="#252C35" />
            <path d="M7 23C7 15.82 11.92 10 18 10C24.08 10 29 15.82 29 23H7Z" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M12 23C12 17 14.5 12 18 12C21.5 12 24 17 24 23H12Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.4" />
            <line x1="5" y1="26" x2="31" y2="26" stroke="#252C35" strokeWidth="2" strokeLinecap="round" />
            <line x1="8" y1="29" x2="28" y2="29" stroke="#D8C6A2" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );

      case 'photography':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M13 10L15 7H21L23 10H28C29.1 10 30 10.9 30 12V27C30 28.1 29.1 29 28 29H8C6.9 29 6 28.1 6 27V12C6 10.9 6.9 10 8 10H13Z" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="18" cy="19.5" r="5.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="18" cy="19.5" r="2.8" fill="#D8C6A2" />
            <circle cx="25.5" cy="13.5" r="1.2" fill="#D8C6A2" />
          </svg>
        );

      case 'decoration':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="14" cy="18" rx="6.5" ry="9" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <ellipse cx="22" cy="18" rx="6.5" ry="9" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M14 13C16 13 18 15 18 18C18 15 20 13 22 13" stroke="#D8C6A2" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="14" cy="16" rx="2" ry="3.5" fill="#D8C6A2" />
            <path d="M14 27L14 31M22 27L22 31" stroke="#252C35" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M18 7L19 10L22 11L19.5 13L20 16L18 14L16 16L16.5 13L14 11L17 10L18 7Z" fill="#D8C6A2" />
          </svg>
        );

      case 'entertainment':
      case 'entertainment-dj':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="18" cy="18" r="12" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="18" cy="18" r="5.5" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
            <circle cx="18" cy="18" r="1.8" fill="#252C35" />
            <path d="M26 12L31 8" stroke="#252C35" strokeWidth="2" strokeLinecap="round" />
            <circle cx="31" cy="8" r="2" fill="#D8C6A2" />
          </svg>
        );

      case 'beauty':
      case 'beauty-and-fashion':
      case 'fashion':
      case 'fashion-designer':
      case 'makeup':
      case 'make':
      case 'cat-make':
      case 'makeup-artist':
      case 'make-up-artist':
      case 'make up artist':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="13" y="16" width="10" height="15" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M15 16V10C15 10 15 6 18 6C21 6 21 10 21 10V16" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <line x1="13" y1="21" x2="23" y2="21" stroke="#252C35" strokeWidth="1.6" />
            <circle cx="18" cy="26" r="1.8" fill="#D8C6A2" />
          </svg>
        );

      case 'planners':
      case 'event':
      case 'cat-event':
      case 'event-planners':
      case 'wedding-planners':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="7" y="9" width="22" height="22" rx="3" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M7 15H29" stroke="#252C35" strokeWidth="1.8" />
            <line x1="12" y1="5" x2="12" y2="9" stroke="#252C35" strokeWidth="2" strokeLinecap="round" />
            <line x1="24" y1="5" x2="24" y2="9" stroke="#252C35" strokeWidth="2" strokeLinecap="round" />
            <rect x="11" y="19" width="4" height="4" rx="1" fill="#D8C6A2" />
            <rect x="21" y="19" width="4" height="4" rx="1" fill="#D8C6A2" />
          </svg>
        );

      // 8. Pandits & Rituals
      case 'rituals':
      case 'pandits':
      case 'pandits-and-rituals':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 4C18 4 15 7.5 15 9.5C15 11.2 16.3 12.5 18 12.5C19.7 12.5 21 11.2 21 9.5C21 7.5 18 4 18 4Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
            <path d="M13 13C11 11 9 11 9 11" stroke="#252C35" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M23 13C25 11 27 11 27 11" stroke="#252C35" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="13" y="12.5" width="10" height="3.5" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.6" />
            <path d="M11 16C11 16 9 20 9 24C9 28 13 30 18 30C23 30 27 28 27 24C27 20 25 16 25 16H11Z" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="18" cy="23" r="3.2" fill="#D8C6A2" />
          </svg>
        );

      // 9. Corporate Events (New Category at Front)
      case 'corporate':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="8" y="10" width="20" height="19" rx="3" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M14 10V7C14 5.9 14.9 5 16 5H20C21.1 5 22 5.9 22 7V10" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M8 17H28" stroke="#252C35" strokeWidth="1.6" />
            <rect x="15" y="15" width="6" height="5" rx="1" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
          </svg>
        );

      // 10. Rentals & Stage (New Category at Front)
      case 'rentals':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 5L6 14H30L18 5Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M9 14V30M27 14V30M18 14V30" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <line x1="6" y1="30" x2="30" y2="30" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="18" cy="9" r="1.8" fill="#FFFFFF" />
          </svg>
        );

      case 'cakes':
      case 'cakes-and-desserts':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="7" y="20" width="22" height="10" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <rect x="11" y="13" width="14" height="7" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <line x1="18" y1="8" x2="18" y2="13" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="18" cy="7" rx="1.8" ry="2.5" fill="#D8C6A2" />
            <path d="M11 17C13 17 14 18 18 18C22 18 23 17 25 17" stroke="#D8C6A2" strokeWidth="2" strokeLinecap="round" />
          </svg>
        );

      case 'invitations':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="6" y="9" width="24" height="18" rx="2" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <path d="M6 11L18 20L30 11" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="18" cy="20" r="3" fill="#D8C6A2" />
          </svg>
        );

      case 'gifts':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="7" y="14" width="22" height="16" rx="2" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <rect x="5" y="10" width="26" height="5" rx="1.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <line x1="18" y1="10" x2="18" y2="30" stroke="#D8C6A2" strokeWidth="3" strokeLinecap="round" />
            <path d="M18 10C15 6 12 7 13 9C14 11 18 10 18 10Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
            <path d="M18 10C21 6 24 7 23 9C22 11 18 10 18 10Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.6" />
          </svg>
        );

      case 'mehendi':
      case 'mehendi-artists':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M11 28C11 28 11 20 12 17C13 14 14 11 14 8C14 6.5 15.5 6 16.5 7C17.5 8 18 12 18 12C18 12 18.5 7 19.5 7C20.5 7 21 8 21 11C21 13 21 14 21 14C21 14 22 9 23 9C24 9 25 10 24.5 13C24 16 23.5 18 24 19C24.5 20 26 15 27 16C28 17 27 20 26 22C24.5 25 24 28 24 28" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="17.5" cy="20" r="2.8" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.4" />
          </svg>
        );

      case 'couture':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M18 6L14 10H22L18 6Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M16 6C16 8 20 8 20 6" stroke="#D8C6A2" strokeWidth="2" strokeLinecap="round" />
            <path d="M13 15H23L27 30H9L13 15Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M9 26H27V30H9V26Z" fill="#D8C6A2" stroke="#1E293B" strokeWidth="1.4" />
            <line x1="13" y1="15" x2="23" y2="15" stroke="#D8C6A2" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );

      case 'cars':
      case 'luxury-cars-and-travel':
      case 'vehical':
      case 'vehicle':
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 22L12 13H24L28 22H31V26H5V22H8Z" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M13 15H23L25 21H11L13 15Z" fill="#D8C6A2" stroke="#252C35" strokeWidth="1.4" />
            <circle cx="10" cy="27" r="3.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="10" cy="27" r="1.6" fill="#D8C6A2" />
            <circle cx="26" cy="27" r="3.5" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="26" cy="27" r="1.6" fill="#D8C6A2" />
          </svg>
        );

      default:
        return (
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="18" cy="18" r="10" fill="#FFFFFF" stroke="#252C35" strokeWidth="1.8" />
            <circle cx="18" cy="18" r="4" fill="#D8C6A2" />
          </svg>
        );
    }
  };

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderBottom: '1px solid #E8E0D5',
        width: '100%',
        maxWidth: '100vw',
      }}
      className="category-strip-wrapper"
    >
      {/* 1. Primary Category Tabs Row */}
      <div
        style={{
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
        }}
        className="category-strip-container"
        onMouseLeave={() => setHoveredCatId(null)}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: '2px',
            paddingTop: '6px',
            minWidth: 'max-content',
          }}
        >
          {categories.map((cat) => {
            const isActive = currentActiveId === cat.id;
            const isHovered = hoveredCatId === cat.id;
            const href = getCategoryHref(cat);

            return (
              <div
                key={cat.id}
                onMouseEnter={() => setHoveredCatId(cat.id)}
                onMouseLeave={() => setHoveredCatId(null)}
                style={{ position: 'relative' }}
              >
                <Link
                  href={href}
                  scroll={false}
                  onClick={(e) => handleItemClick(e, cat)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    padding: '4px 10px 0 10px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    position: 'relative',
                    textDecoration: 'none',
                    transition: 'transform 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {/* Category Icon Container */}
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: '10px',
                      backgroundColor: isActive || isHovered ? '#F8F4EE' : 'transparent',
                      border: isActive || isHovered ? '1px solid #E8E0D5' : '1px solid transparent',
                      transition: 'background-color 0.15s ease',
                    }}
                  >
                    {renderIcon(cat.iconType)}
                  </div>

                  {/* Category Label */}
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#252C35' : '#4A5565',
                      letterSpacing: '-0.01em',
                      whiteSpace: 'nowrap',
                      paddingBottom: '8px',
                    }}
                  >
                    {t(cat.name, cat.name)}
                  </span>

                  {/* Deep Burgundy Active Underline Bar */}
                  {isActive && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: '6px',
                        right: '6px',
                        height: '3px',
                        backgroundColor: '#722F37',
                        borderRadius: '2px 2px 0 0',
                      }}
                    />
                  )}
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function CategoryNavStrip(props: CategoryNavStripProps) {
  return (
    <Suspense fallback={null}>
      <CategoryNavStripContent {...props} />
    </Suspense>
  );
}
