export interface SiteSectionItem {
  id: string;
  section_key: string;
  title: string;
  subtitle: string;
  badge?: string;
  image_url?: string | null;
  metadata?: Record<string, any>;
  is_active?: boolean;
}

export interface EventTypeItem {
  id: string;
  name: string;
  slug: string;
  default_guest_count: number;
  default_budget: number;
  icon: string;
  display_order: number;
  is_active?: boolean;
}

export interface PopularLocationItem {
  id: string;
  pincode: string;
  city: string;
  state: string;
  is_default: boolean;
  display_order: number;
  is_active?: boolean;
}

export interface CategoryTabItem {
  id: string;
  name: string;
  category_id?: string;
  category_filter?: string;
  href: string;
  icon_type?: string;
  banner_badge?: string;
  display_order: number;
  is_active?: boolean;
}

export const INITIAL_SITE_SECTIONS: SiteSectionItem[] = [
  {
    id: 'sec-hero',
    section_key: 'home_hero',
    title: 'Everything You Need to Celebrate, All in One Place.',
    subtitle: 'Discover, plan, compare, book, and celebrate. PlanZoo is the luxury event-services marketplace.',
    badge: 'PlanZoo Premier Experience',
    image_url: '/images/hero-celebration.jpg',
    metadata: {
      tagline_prefix: 'Everything You Need to',
      tagline_highlight: 'Celebrate,',
      tagline_suffix: 'All in One Place.',
      planning_placeholder: 'Wedding, Birthday, Corporate...',
      location_placeholder: 'Enter city or area',
      budget_placeholder: 'Select budget',
      search_cta: 'Search',
      stat_events: '10,000+ Celebrations Hosted',
      stat_rating: '4.9/5 Vendor Satisfaction'
    },
    is_active: true,
  },
  {
    id: 'sec-find-tabs',
    section_key: 'home_find_tabs',
    title: 'Find Exactly What You Need',
    subtitle: 'Explore verified vendors curated across 12 high-demand celebration categories',
    badge: '100% Verified Vendors',
    image_url: null,
    metadata: {
      cta_text: 'View All Categories',
      cta_link: '/categories',
    },
    is_active: true,
  },
  {
    id: 'sec-top-vendors',
    section_key: 'home_top_vendors',
    title: 'Explore Top Rated Vendors Near You',
    subtitle: 'Handpicked, highly rated vendors with verified portfolios, transparent pricing, and verified quality.',
    badge: 'Top Rated',
    image_url: null,
    metadata: {
      cta_text: 'View All Vendors',
      cta_link: '/explore',
    },
    is_active: true,
  },
  {
    id: 'sec-ai-planner',
    section_key: 'home_ai_planner',
    title: 'Plan With PlanZoo',
    subtitle: 'Tell us your event type, guest count, and budget. Our smart planner suggests tailored packages instantly.',
    badge: 'Smart Event Planner',
    image_url: null,
    metadata: {
      cta_text: 'Start Planning Now',
    },
    is_active: true,
  },
  {
    id: 'sec-footer',
    section_key: 'home_footer',
    title: 'PlanZoo - Your Complete Celebration Marketplace',
    subtitle: 'Making dream weddings, birthdays, anniversaries, and corporate galas stress-free and unforgettable.',
    badge: 'Luxury Event Platform',
    image_url: null,
    metadata: {
      support_phone: '+91 8000 123 456',
      support_email: 'support@planzoo.in',
      copyright: '© 2026 PlanZoo. All rights reserved.',
    },
    is_active: true,
  },
];

export const INITIAL_EVENT_TYPES: EventTypeItem[] = [
  { id: 'evt-wedding', name: 'Wedding', slug: 'wedding', default_guest_count: 250, default_budget: 1500000, icon: '💍', display_order: 1 },
  { id: 'evt-sangeet', name: 'Sangeet / Cocktail', slug: 'sangeet-cocktail', default_guest_count: 200, default_budget: 800000, icon: '💃', display_order: 2 },
  { id: 'evt-reception', name: 'Reception', slug: 'reception', default_guest_count: 300, default_budget: 1200000, icon: '🥂', display_order: 3 },
  { id: 'evt-birthday', name: 'Birthday Party', slug: 'birthday-party', default_guest_count: 80, default_budget: 150000, icon: '🎂', display_order: 4 },
  { id: 'evt-anniversary', name: 'Anniversary', slug: 'anniversary', default_guest_count: 100, default_budget: 250000, icon: '🎈', display_order: 5 },
  { id: 'evt-corporate', name: 'Corporate Gala', slug: 'corporate-gala', default_guest_count: 300, default_budget: 1000000, icon: '💼', display_order: 6 },
  { id: 'evt-baby-shower', name: 'Baby Shower', slug: 'baby-shower', default_guest_count: 60, default_budget: 120000, icon: '👶', display_order: 7 },
  { id: 'evt-engagement', name: 'Engagement', slug: 'engagement', default_guest_count: 150, default_budget: 500000, icon: '✨', display_order: 8 },
];

export const INITIAL_POPULAR_LOCATIONS: PopularLocationItem[] = [
  { id: 'loc-bhilai-raipur', pincode: '490023', city: 'Bhilai / Raipur', state: 'Chhattisgarh', is_default: true, display_order: 1 },
  { id: 'loc-mumbai', pincode: '400001', city: 'Mumbai', state: 'Maharashtra', is_default: false, display_order: 2 },
  { id: 'loc-delhi', pincode: '110001', city: 'Delhi NCR', state: 'Delhi', is_default: false, display_order: 3 },
  { id: 'loc-bengaluru', pincode: '560001', city: 'Bengaluru', state: 'Karnataka', is_default: false, display_order: 4 },
  { id: 'loc-jaipur', pincode: '302001', city: 'Jaipur', state: 'Rajasthan', is_default: false, display_order: 5 },
  { id: 'loc-panaji', pincode: '403001', city: 'Panaji', state: 'Goa', is_default: false, display_order: 6 },
  { id: 'loc-udaipur', pincode: '313001', city: 'Udaipur', state: 'Rajasthan', is_default: false, display_order: 7 },
  { id: 'loc-kolkata', pincode: '700001', city: 'Kolkata', state: 'West Bengal', is_default: false, display_order: 8 },
  { id: 'loc-hyderabad', pincode: '500001', city: 'Hyderabad', state: 'Telangana', is_default: false, display_order: 9 },
  { id: 'loc-chennai', pincode: '600001', city: 'Chennai', state: 'Tamil Nadu', is_default: false, display_order: 10 },
];

export const INITIAL_CATEGORY_TABS: CategoryTabItem[] = [
  {
    id: 'venues',
    name: 'Venues & Halls',
    category_id: 'venues',
    category_filter: 'cat-venues',
    href: '/explore?category=cat-venues&catId=venues',
    icon_type: 'venues',
    banner_badge: 'Banquet & Lawns',
    display_order: 1,
  },
  {
    id: 'catering',
    name: 'Catering & Food',
    category_id: 'catering',
    category_filter: 'cat-catering',
    href: '/explore?category=cat-catering&catId=catering',
    icon_type: 'catering',
    banner_badge: 'Gourmet Dining',
    display_order: 2,
  },
  {
    id: 'photography',
    name: 'Photography',
    category_id: 'photography',
    category_filter: 'cat-photography',
    href: '/explore?category=cat-photography&catId=photography',
    icon_type: 'photography',
    banner_badge: 'Cinematic & Candid',
    display_order: 3,
  },
  {
    id: 'decoration',
    name: 'Decoration & Styling',
    category_id: 'decoration',
    category_filter: 'cat-decoration',
    href: '/explore?category=cat-decoration&catId=decoration',
    icon_type: 'decoration',
    banner_badge: 'Floral & Themes',
    display_order: 4,
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    category_id: 'entertainment',
    category_filter: 'cat-entertainment',
    href: '/explore?category=cat-entertainment&catId=entertainment',
    icon_type: 'entertainment',
    banner_badge: 'DJ, Live Band & Anchor',
    display_order: 5,
  },
  {
    id: 'planners',
    name: 'Wedding Planners',
    category_id: 'planners',
    category_filter: 'cat-planners',
    href: '/explore?category=cat-planners&catId=planners',
    icon_type: 'planners',
    banner_badge: 'Full Coordination',
    display_order: 6,
  },
  {
    id: 'beauty',
    name: 'Beauty & Makeup',
    category_id: 'beauty',
    category_filter: 'cat-beauty',
    href: '/explore?category=cat-beauty&catId=beauty',
    icon_type: 'beauty',
    banner_badge: 'Bridal & Groom',
    display_order: 7,
  },
  {
    id: 'rituals',
    name: 'Pandits & Rituals',
    category_id: 'rituals',
    category_filter: 'cat-rituals',
    href: '/explore?category=cat-rituals&catId=rituals',
    icon_type: 'rituals',
    banner_badge: 'Vedic Ceremonies',
    display_order: 8,
  },
  {
    id: 'corporate',
    name: 'Corporate Events',
    category_id: 'corporate',
    category_filter: 'cat-corporate',
    href: '/explore?category=cat-corporate&catId=corporate',
    icon_type: 'corporate',
    banner_badge: 'Conferences & Galas',
    display_order: 9,
  },
  {
    id: 'rentals',
    name: 'Rentals & Stage',
    category_id: 'rentals',
    category_filter: 'cat-rentals',
    href: '/explore?category=cat-rentals&catId=rentals',
    icon_type: 'rentals',
    banner_badge: 'Light, Sound & Furniture',
    display_order: 10,
  },
  {
    id: 'cakes',
    name: 'Cakes & Desserts',
    category_id: 'cakes',
    category_filter: 'cat-cakes',
    href: '/explore?category=cat-cakes&catId=cakes',
    icon_type: 'cakes',
    banner_badge: 'Custom Bakery',
    display_order: 11,
  },
  {
    id: 'invitations',
    name: 'Invitations & Gifts',
    category_id: 'invitations',
    category_filter: 'cat-invitations',
    href: '/explore?category=cat-invitations&catId=invitations',
    icon_type: 'invitations',
    banner_badge: 'Digital & Box Hampers',
    display_order: 12,
  },
];
