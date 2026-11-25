// Category pricing and plan duration matrix for PlanZoo Vendor Subscriptions
// Based on PlanZoo Subscription Matrix:
// Tier 1: Venues, Caterers, Event Planners, Luxury Vehicles -> ₹999/mo
// Tier 2: Photography, Decoration, Entertainment/DJ, Makeup Artists, Fashion Designers -> ₹699/mo
// Tier 3: Mehendi Artists, Pandits, Cakes & Desserts -> ₹399/mo

export type PlanDurationKey = 'monthly' | '6months' | 'yearly';
export type SubscriptionTierNumber = 1 | 2 | 3;

export interface PlanDurationOption {
  key: PlanDurationKey;
  label: string;
  durationMonths: number;
  badge?: string;
  recommended?: boolean;
  amount: number;
  originalAmount: number;
  discountPercent: number;
  savings: number;
  effectiveMonthly: number;
}

export interface CategoryTierInfo {
  tier: SubscriptionTierNumber;
  tierName: string;
  categoriesIncluded: string[];
  baseMonthlyFee: number;
  plans: Record<PlanDurationKey, PlanDurationOption>;
}

export const SUBSCRIPTION_TIERS: Record<SubscriptionTierNumber, CategoryTierInfo> = {
  1: {
    tier: 1,
    tierName: 'Tier 1 • Premium Categories',
    categoriesIncluded: ['Venues', 'Caterers', 'Event Planners', 'Luxury Vehicles'],
    baseMonthlyFee: 999,
    plans: {
      monthly: {
        key: 'monthly',
        label: 'Monthly Plan',
        durationMonths: 1,
        amount: 999,
        originalAmount: 999,
        discountPercent: 0,
        savings: 0,
        effectiveMonthly: 999,
      },
      '6months': {
        key: '6months',
        label: '6 Months Plan',
        durationMonths: 6,
        badge: '10% OFF',
        amount: 5399,
        originalAmount: 5994,
        discountPercent: 10,
        savings: 595,
        effectiveMonthly: 899,
      },
      yearly: {
        key: 'yearly',
        label: 'Yearly Plan',
        durationMonths: 12,
        badge: 'BEST VALUE • 20% OFF',
        recommended: true,
        amount: 9599,
        originalAmount: 11988,
        discountPercent: 20,
        savings: 2389,
        effectiveMonthly: 799,
      },
    },
  },
  2: {
    tier: 2,
    tierName: 'Tier 2 • Creative & Production Categories',
    categoriesIncluded: [
      'Photography',
      'Decoration',
      'Entertainment/DJ',
      'Makeup Artists',
      'Fashion Designers',
    ],
    baseMonthlyFee: 699,
    plans: {
      monthly: {
        key: 'monthly',
        label: 'Monthly Plan',
        durationMonths: 1,
        amount: 699,
        originalAmount: 699,
        discountPercent: 0,
        savings: 0,
        effectiveMonthly: 699,
      },
      '6months': {
        key: '6months',
        label: '6 Months Plan',
        durationMonths: 6,
        badge: '10% OFF',
        amount: 3774,
        originalAmount: 4194,
        discountPercent: 10,
        savings: 420,
        effectiveMonthly: 629,
      },
      yearly: {
        key: 'yearly',
        label: 'Yearly Plan',
        durationMonths: 12,
        badge: 'BEST VALUE • 20% OFF',
        recommended: true,
        amount: 6710,
        originalAmount: 8388,
        discountPercent: 20,
        savings: 1678,
        effectiveMonthly: 559,
      },
    },
  },
  3: {
    tier: 3,
    tierName: 'Tier 3 • Specialty & Ritual Categories',
    categoriesIncluded: ['Mehendi Artists', 'Pandits', 'Cakes & Desserts'],
    baseMonthlyFee: 399,
    plans: {
      monthly: {
        key: 'monthly',
        label: 'Monthly Plan',
        durationMonths: 1,
        amount: 399,
        originalAmount: 399,
        discountPercent: 0,
        savings: 0,
        effectiveMonthly: 399,
      },
      '6months': {
        key: '6months',
        label: '6 Months Plan',
        durationMonths: 6,
        badge: '10% OFF',
        amount: 2154,
        originalAmount: 2394,
        discountPercent: 10,
        savings: 240,
        effectiveMonthly: 359,
      },
      yearly: {
        key: 'yearly',
        label: 'Yearly Plan',
        durationMonths: 12,
        badge: 'BEST VALUE • 20% OFF',
        recommended: true,
        amount: 3830,
        originalAmount: 4788,
        discountPercent: 20,
        savings: 958,
        effectiveMonthly: 319,
      },
    },
  },
};

/**
 * Matches a vendor category string to its subscription tier (1, 2, or 3)
 */
export function getCategorySubscriptionTier(category: string = ''): CategoryTierInfo {
  const norm = category.toLowerCase().trim();

  // Tier 1 keywords: Venues, Caterers, Event Planners, Luxury Vehicles
  if (
    norm.includes('venue') ||
    norm.includes('cater') ||
    norm.includes('planner') ||
    norm.includes('event') ||
    norm.includes('vehicle') ||
    norm.includes('car') ||
    norm.includes('banquet') ||
    norm.includes('resort') ||
    norm.includes('hotel')
  ) {
    return SUBSCRIPTION_TIERS[1];
  }

  // Tier 3 keywords: Mehendi, Pandits, Cakes & Desserts
  if (
    norm.includes('mehendi') ||
    norm.includes('mehndi') ||
    norm.includes('henna') ||
    norm.includes('pandit') ||
    norm.includes('priest') ||
    norm.includes('puja') ||
    norm.includes('cake') ||
    norm.includes('dessert') ||
    norm.includes('bakery')
  ) {
    return SUBSCRIPTION_TIERS[3];
  }

  // Tier 2 keywords: Photography, Decoration, Entertainment/DJ, Makeup, Fashion
  if (
    norm.includes('photo') ||
    norm.includes('video') ||
    norm.includes('decor') ||
    norm.includes('dj') ||
    norm.includes('entertain') ||
    norm.includes('music') ||
    norm.includes('makeup') ||
    norm.includes('fashion') ||
    norm.includes('wear') ||
    norm.includes('beauty')
  ) {
    return SUBSCRIPTION_TIERS[2];
  }

  // Default fallback is Tier 2
  return SUBSCRIPTION_TIERS[2];
}

export const PLAN_PERKS = [
  'Service immediately published LIVE on PlanZoo customer portal',
  'Visible in Explore, Search, Category listings & filters',
  'Unlimited customer messages & direct chat thread leads',
  'WhatsApp enquiry button & direct telephone contact enabled',
  'Verified partner badge & priority discovery placement',
  'Full real-time lead analytics & visitor conversion stats',
];

