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
    id: 'opt-bookings',
    type: 'page',
    title: 'My Bookings & Orders',
    subtitle: 'View confirmed vendor bookings, milestones, and receipts',
    url: '/bookings',
    keywords: ['bookings', 'orders', 'my bookings', 'reservations', 'booked vendors', 'receipt', 'invoice', 'status'],
    icon: 'Calendar',
    badge: 'Orders',
  },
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
    title: 'Cart & Booking Inquiries',
    subtitle: 'Review shortlisted vendor packages and send combined inquiries',
    url: '/cart',
    keywords: ['cart', 'quotes', 'inquiries', 'bag', 'checkout', 'shortlist', 'saved items'],
    icon: 'ShoppingCart',
    badge: 'Cart',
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

  // ==========================================
  // 3. MAIN CATEGORIES
  // ==========================================
  {
    id: 'cat-venues',
    type: 'category',
    title: 'Venues & Halls',
    subtitle: 'Banquet halls, palaces, wedding lawns, resorts & open-air farmhouses',
    url: '/explore?category=cat-venues&catId=venues',
    keywords: ['venues', 'venue', 'halls', 'banquet', 'resort', 'lawn', 'palace', 'farmhouse', 'marriage hall', 'kalyana mandapam'],
    icon: 'Building2',
    badge: 'Category',
  },
  {
    id: 'cat-catering',
    type: 'category',
    title: 'Food & Catering',
    subtitle: 'Gourmet buffets, live food stalls, veg feasts, and beverage counters',
    url: '/explore?category=cat-catering&catId=catering',
    keywords: ['catering', 'food', 'caterer', 'buffet', 'live counter', 'chaat', 'dinner', 'lunch', 'veg catering', 'non veg'],
    icon: 'UtensilsCrossed',
    badge: 'Category',
  },
  {
    id: 'cat-photography',
    type: 'category',
    title: 'Photography & Cinema',
    subtitle: 'Candid wedding photography, cinematic films, pre-wedding & drone shoots',
    url: '/explore?category=cat-photography&catId=photography',
    keywords: ['photography', 'photographer', 'photo', 'video', 'cinematography', 'candid', 'pre wedding', 'drone', 'album'],
    icon: 'Camera',
    badge: 'Category',
  },
  {
    id: 'cat-decoration',
    type: 'category',
    title: 'Decoration & Styling',
    subtitle: 'Floral mandaps, grand stage decor, theme lighting, and floral styling',
    url: '/explore?category=cat-decoration&catId=decoration',
    keywords: ['decoration', 'decor', 'decorator', 'flowers', 'floral', 'mandap', 'stage decor', 'lighting', 'theme decor'],
    icon: 'Sparkles',
    badge: 'Category',
  },
  {
    id: 'cat-entertainment',
    type: 'category',
    title: 'Entertainment & DJ',
    subtitle: 'Live bands, wedding DJs, LED walls, dhol players, and celebrity anchors',
    url: '/explore?category=cat-entertainment&catId=entertainment',
    keywords: ['entertainment', 'dj', 'music', 'sound', 'live band', 'singer', 'dhol', 'anchor', 'orchestra', 'dance troupe'],
    icon: 'Music',
    badge: 'Category',
  },
  {
    id: 'cat-planners',
    type: 'category',
    title: 'Wedding & Event Planners',
    subtitle: 'Full-service wedding planning, day-of coordination, and luxury themes',
    url: '/explore?category=cat-planners&catId=planners',
    keywords: ['planners', 'event planner', 'wedding planner', 'management', 'coordination', 'destination wedding planner'],
    icon: 'HeartHandshake',
    badge: 'Category',
  },
  {
    id: 'cat-beauty',
    type: 'category',
    title: 'Beauty, Makeup & Styling',
    subtitle: 'Bridal HD makeup, hair styling, airbrush, groom grooming, and draping',
    url: '/explore?category=cat-beauty&catId=beauty',
    keywords: ['beauty', 'makeup', 'makeup artist', 'bridal makeup', 'hairstyling', 'airbrush', 'groom makeup', 'saree draping'],
    icon: 'Crown',
    badge: 'Category',
  },
  {
    id: 'cat-rituals',
    type: 'category',
    title: 'Pandits & Rituals',
    subtitle: 'Vedic pandits, wedding priests, hawan samagri, and astrologers',
    url: '/explore?category=cat-rituals&catId=rituals',
    keywords: ['pandits', 'pandit', 'priest', 'pujari', 'rituals', 'puja', 'hawan', 'kundali', 'vedic ceremony'],
    icon: 'Scroll',
    badge: 'Category',
  },
  {
    id: 'cat-corporate',
    type: 'category',
    title: 'Corporate Events',
    subtitle: 'Conferences, annual award galas, seminars, and product launches',
    url: '/explore?category=cat-corporate&catId=corporate',
    keywords: ['corporate', 'conference', 'seminar', 'annual meet', 'gala', 'corporate party', 'business event'],
    icon: 'Briefcase',
    badge: 'Category',
  },
  {
    id: 'cat-rentals',
    type: 'category',
    title: 'Rentals & Stage Setup',
    subtitle: 'Tents, shamianas, luxury sofas, staging, and generator power backup',
    url: '/explore?category=cat-rentals&catId=rentals',
    keywords: ['rentals', 'tents', 'shamiana', 'furniture', 'stage rental', 'generator', 'chairs', 'props rental'],
    icon: 'Layers',
    badge: 'Category',
  },
  {
    id: 'cat-cakes',
    type: 'category',
    title: 'Cakes & Desserts',
    subtitle: 'Multi-tier wedding cakes, artisan bakery, dessert tables, and pastries',
    url: '/explore?category=cat-cakes&catId=cakes',
    keywords: ['cakes', 'cake', 'desserts', 'bakery', 'cake shop', 'patisserie', 'cupcakes', 'wedding cake', 'pastry'],
    icon: 'Cake',
    badge: 'Category',
  },
  {
    id: 'cat-invitations',
    type: 'category',
    title: 'Invitations & Cards',
    subtitle: 'Digital video invites, luxury boxed wedding cards, and custom e-invites',
    url: '/explore?category=cat-invitations&catId=invitations',
    keywords: ['invitations', 'cards', 'invites', 'wedding card', 'e invite', 'video invitation', 'digital cards'],
    icon: 'Mail',
    badge: 'Category',
  },
  {
    id: 'cat-gifts',
    type: 'category',
    title: 'Gifts & Wedding Favours',
    subtitle: 'Personalized gift hampers, return gifts, dry fruit boxes, and favours',
    url: '/explore?category=cat-gifts',
    keywords: ['gifts', 'favours', 'return gifts', 'hampers', 'gift boxes', 'wedding favors', 'dry fruits'],
    icon: 'Gift',
    badge: 'Category',
  },
  {
    id: 'cat-mehendi',
    type: 'category',
    title: 'Mehendi Artists',
    subtitle: 'Bridal henna, Arabic designs, floral patterns, and guest mehendi teams',
    url: '/explore?category=cat-mehendi',
    keywords: ['mehendi', 'mehndi', 'henna', 'bridal mehendi', 'arabic mehendi', 'mehendi artist'],
    icon: 'Palette',
    badge: 'Category',
  },
  {
    id: 'cat-couture',
    type: 'category',
    title: 'Bridal Wear & Groom Couture',
    subtitle: 'Designer lehengas, bridal gowns, sherwanis, tuxedos, and wedding suits',
    url: '/explore?category=cat-couture',
    keywords: ['couture', 'bridal wear', 'lehenga', 'sherwani', 'tuxedo', 'suit', 'designer wear', 'wedding dress'],
    icon: 'Shirt',
    badge: 'Category',
  },
  {
    id: 'cat-cars',
    type: 'category',
    title: 'Luxury & Vintage Cars',
    subtitle: 'Vintage cars for doli/baraat, luxury sedans, and guest tempo travellers',
    url: '/explore?category=cat-cars',
    keywords: ['cars', 'luxury cars', 'vintage car', 'doli car', 'baraat car', 'tempo traveller', 'guest bus'],
    icon: 'Car',
    badge: 'Category',
  },

  // ==========================================
  // 4. POPULAR SUBCATEGORIES & SPECIAL SERVICES
  // ==========================================
  {
    id: 'sub-banquet-halls',
    type: 'subcategory',
    title: 'Banquet Halls & AC Auditoriums',
    subtitle: 'Venues • Indoor air-conditioned halls with grand stages',
    url: '/explore?category=cat-venues&q=Banquet+Halls',
    keywords: ['banquet hall', 'ac hall', 'party hall', 'indoor venue', 'marriage hall', 'convention centre'],
    icon: 'Building2',
    badge: 'Subcategory',
  },
  {
    id: 'sub-resorts-destination',
    type: 'subcategory',
    title: 'Resorts & Destination Forts',
    subtitle: 'Venues • Heritage palaces, luxury beachside resorts and retreat estates',
    url: '/explore?category=cat-venues&q=Resorts',
    keywords: ['resort', 'destination wedding', 'heritage fort', 'palace wedding', 'retreat', 'hill station venue'],
    icon: 'Building2',
    badge: 'Subcategory',
  },
  {
    id: 'sub-marriage-lawns',
    type: 'subcategory',
    title: 'Marriage Lawns & Farmhouses',
    subtitle: 'Venues • Open-air landscaped lawns, poolside spaces, and farmhouses',
    url: '/explore?category=cat-venues&q=Lawns',
    keywords: ['lawns', 'farmhouse', 'open air lawn', 'poolside', 'garden venue', 'outdoor venue'],
    icon: 'Building2',
    badge: 'Subcategory',
  },
  {
    id: 'sub-live-counters',
    type: 'subcategory',
    title: 'Live Counters & Street Food Chaat',
    subtitle: 'Catering • Live pasta, wood-fired pizza, chaat stalls & kebab grills',
    url: '/explore?category=cat-catering&q=Live+Counters',
    keywords: ['live counter', 'street food', 'chaat counter', 'live stalls', 'pasta counter', 'snack counter'],
    icon: 'UtensilsCrossed',
    badge: 'Subcategory',
  },
  {
    id: 'sub-cake-shop',
    type: 'subcategory',
    title: 'Cake Shop & Patisserie Bakery',
    subtitle: 'Catering & Cakes • Artisan cake shops, dessert tables, and custom pastries',
    url: '/explore?category=cat-cakes&q=Cake+Shop',
    keywords: ['cake shop', 'bakery', 'patisserie', 'dessert bar', 'custom cakes', 'pastries', 'cupcakes'],
    icon: 'Cake',
    badge: 'Subcategory',
  },
  {
    id: 'sub-mocktail-bar',
    type: 'subcategory',
    title: 'Artisanal Mocktail & Cocktail Bar',
    subtitle: 'Catering • Molecular mocktails, flair bartenders, and fruit cocktail counters',
    url: '/explore?category=cat-catering&q=Mocktail+Bar',
    keywords: ['mocktail bar', 'cocktail bar', 'bar counter', 'bartender', 'beverages', 'drinks counter'],
    icon: 'UtensilsCrossed',
    badge: 'Subcategory',
  },
  {
    id: 'sub-candid-photo',
    type: 'subcategory',
    title: 'Candid Wedding Photography',
    subtitle: 'Photography • Emotional unscripted photojournalism and bride portraits',
    url: '/explore?category=cat-photography&q=Candid',
    keywords: ['candid photography', 'candid photographer', 'wedding candid', 'bride portraits', 'photojournalism'],
    icon: 'Camera',
    badge: 'Subcategory',
  },
  {
    id: 'sub-cinematic-film',
    type: 'subcategory',
    title: 'Cinematic Films & Teaser Trailers',
    subtitle: 'Photography • 4K drone cinematography, wedding cinema, and instagram reels',
    url: '/explore?category=cat-photography&q=Cinematic',
    keywords: ['cinematic', 'wedding film', 'teaser trailer', 'reels', '4k drone', 'cinematography', 'video shoot'],
    icon: 'Camera',
    badge: 'Subcategory',
  },
  {
    id: 'sub-pre-wedding',
    type: 'subcategory',
    title: 'Pre-Wedding Shoots & Concept Stories',
    subtitle: 'Photography • Scenic outdoor shoots, studio sets, and romantic concepts',
    url: '/explore?category=cat-photography&q=Pre-Wedding',
    keywords: ['pre wedding shoot', 'couple shoot', 'concept shoot', 'outdoor photography', 'engagement shoot'],
    icon: 'Camera',
    badge: 'Subcategory',
  },
  {
    id: 'sub-mandap-decor',
    type: 'subcategory',
    title: 'Mandap, Varmala & Stage Setup',
    subtitle: 'Decoration • Traditional floral mandaps, rotating varmala, and flower canopies',
    url: '/explore?category=cat-decoration&q=Mandap',
    keywords: ['mandap decor', 'varmala stage', 'stage setup', 'canopy decor', 'traditional decor'],
    icon: 'Sparkles',
    badge: 'Subcategory',
  },
  {
    id: 'sub-dj-sound',
    type: 'subcategory',
    title: 'DJ, Sound & LED Dance Floor',
    subtitle: 'Entertainment • High-energy club sound systems, SFX, and cold pyros',
    url: '/explore?category=cat-entertainment&q=DJ',
    keywords: ['dj sound', 'sound setup', 'led wall', 'dance floor', 'sangeet dj', 'pyro', 'sfx'],
    icon: 'Music',
    badge: 'Subcategory',
  },
];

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

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch real vendors from backend for dynamic indexing
  useEffect(() => {
    api.getVendors({ liveOnly: true }).then((data) => {
      if (Array.isArray(data)) {
        setLiveVendors(data.filter((v) => v.isLive !== false));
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

  // Merge static catalog + dynamic vendors into unified searchable index
  const fullIndex = useMemo<SearchItem[]>(() => {
    const vendorItems: SearchItem[] = liveVendors.map((v) => {
      const city = v.location?.city || '';
      const services = Array.isArray(v.services) ? v.services : [];
      const pkgs = Array.isArray(v.packages) ? v.packages.map((p) => p.name) : [];
      const priceStr = v.startingPrice ? `Starting from ₹${v.startingPrice.toLocaleString()}` : '';

      return {
        id: `ven-${v.id}`,
        type: 'vendor',
        title: v.name,
        subtitle: `${v.category} • ${v.subcategory || city} ${priceStr ? `• ${priceStr}` : ''}`,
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
        badge: `${v.rating || 5.0} ★ ${v.category}`,
        price: priceStr,
        rating: v.rating,
        image: v.coverImage,
      };
    });

    return [...STATIC_CATALOG, ...vendorItems];
  }, [liveVendors]);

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
                        fontWeight: 800,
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
      <span style={{ backgroundColor: 'rgba(245, 158, 11, 0.25)', color: '#722F37', fontWeight: 800, borderRadius: '2px', padding: '0 2px' }}>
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
