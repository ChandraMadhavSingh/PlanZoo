'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/lib/language';
import { api } from '@/lib/api';

export interface PlanZooCategoryTab {
  id: string;
  name: string;
  href: string;
  catFilter: string;
  catId: string;
}

export const PLANZOO_CATEGORY_TABS: PlanZooCategoryTab[] = [
  {
    id: 'venues',
    name: 'Venues & Halls',
    href: '/explore?category=cat-venues&catId=venues',
    catFilter: 'cat-venues',
    catId: 'venues',
  },
  {
    id: 'catering',
    name: 'Catering & Food',
    href: '/explore?category=cat-catering&catId=catering',
    catFilter: 'cat-catering',
    catId: 'catering',
  },
  {
    id: 'photography',
    name: 'Photography',
    href: '/explore?category=cat-photography&catId=photography',
    catFilter: 'cat-photography',
    catId: 'photography',
  },
  {
    id: 'decoration',
    name: 'Decoration & Styling',
    href: '/explore?category=cat-decoration&catId=decoration',
    catFilter: 'cat-decoration',
    catId: 'decoration',
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    href: '/explore?category=cat-entertainment&catId=entertainment',
    catFilter: 'cat-entertainment',
    catId: 'entertainment',
  },
  {
    id: 'planners',
    name: 'Wedding Planners',
    href: '/explore?category=cat-planners&catId=planners',
    catFilter: 'cat-planners',
    catId: 'planners',
  },
  {
    id: 'beauty',
    name: 'Beauty & Makeup',
    href: '/explore?category=cat-beauty&catId=beauty',
    catFilter: 'cat-beauty',
    catId: 'beauty',
  },
  {
    id: 'rituals',
    name: 'Pandits & Rituals',
    href: '/explore?category=cat-rituals&catId=rituals',
    catFilter: 'cat-rituals',
    catId: 'rituals',
  },
  {
    id: 'corporate',
    name: 'Corporate Events',
    href: '/explore?category=cat-corporate&catId=corporate',
    catFilter: 'cat-corporate',
    catId: 'corporate',
  },
  {
    id: 'rentals',
    name: 'Rentals & Stage',
    href: '/explore?category=cat-rentals&catId=rentals',
    catFilter: 'cat-rentals',
    catId: 'rentals',
  },
  {
    id: 'cakes',
    name: 'Cakes & Desserts',
    href: '/explore?category=cat-cakes&catId=cakes',
    catFilter: 'cat-cakes',
    catId: 'cakes',
  },
  {
    id: 'invitations',
    name: 'Invitations & Gifts',
    href: '/explore?category=cat-invitations&catId=invitations',
    catFilter: 'cat-invitations',
    catId: 'invitations',
  },
];

export default function FindExactlyTabs() {
  const { t } = useLanguage();
  const [tabs, setTabs] = useState<PlanZooCategoryTab[]>(PLANZOO_CATEGORY_TABS);

  useEffect(() => {
    // 1. Fetch dynamic categories tabs from backend
    api.getCategoryTabs().then((data) => {
      if (data && data.length > 0) {
        setTabs(
          data.map((item) => ({
            id: item.id,
            name: item.name,
            href: item.href || `/explore?category=${item.category_filter || 'cat-' + item.id}&catId=${item.id}`,
            catFilter: item.category_filter || `cat-${item.id}`,
            catId: item.category_id || item.id,
          }))
        );
      } else {
        // Fallback: fetch master categories directly from DB
        api.getCategories().then((cats) => {
          if (cats && cats.length > 0) {
            setTabs(
              cats.map((c) => {
                const tabId = c.slug || c.id.replace(/^cat-/, '');
                return {
                  id: tabId,
                  name: c.name,
                  href: `/explore?category=${c.id}&catId=${tabId}`,
                  catFilter: c.id,
                  catId: tabId,
                };
              })
            );
          }
        }).catch(() => {});
      }
    }).catch(() => {});
  }, []);

  return (
    <div className="find-tabs-grid" style={{ width: '100%', margin: '0 auto' }}>
      {tabs.map((tab) => (
        <Link key={tab.id} href={tab.href} className="find-tab-card">
          <div className="find-tab-box">
            <CategoryIllustratedIcon id={tab.id} />
          </div>

          <div className="find-tab-label">
            <span>{tab.name}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

function CategoryIllustratedIcon({ id }: { id: string }) {
  const cleanId = (id || '').toLowerCase().replace(/^cat-/, '').trim();
  switch (cleanId) {
    // 1. Venues & Halls: Palace banquet with golden dome, pillars & arched entrance
    case 'venues':
    case 'venue':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Central Dome */}
          <path
            d="M24 7C20.5 11 20.5 15 20.5 15H27.5C27.5 15 27.5 11 24 7Z"
            fill="#FBBF24"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Spire & Flag */}
          <line x1="24" y1="4" x2="24" y2="7" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="24,4 27,5.5 24,7" fill="#DC2626" />
          {/* Palace Main Body */}
          <rect x="9" y="15" width="30" height="25" rx="2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
          {/* Grand Arched Entrance */}
          <path
            d="M19 40V28C19 25.2 21.2 23 24 23C26.8 23 29 25.2 29 28V40"
            fill="#FEF3C7"
            stroke="#1E293B"
            strokeWidth="1.6"
          />
          {/* Side Arched Windows */}
          <path d="M12 24V21C12 19.9 12.9 19 14 19C15.1 19 16 19.9 16 21V24H12Z" fill="#E0F2FE" stroke="#1E293B" strokeWidth="1.4" />
          <path d="M32 24V21C32 19.9 32.9 19 34 19C35.1 19 36 19.9 36 21V24H32Z" fill="#E0F2FE" stroke="#1E293B" strokeWidth="1.4" />
          {/* Entrance Door line */}
          <line x1="24" y1="28" x2="24" y2="40" stroke="#B45309" strokeWidth="1.4" strokeDasharray="2 2" />
          {/* Palace Steps */}
          <line x1="7" y1="40" x2="41" y2="40" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    // 2. Catering & Food: Gourmet silver cloche platter with golden accents & savory steam
    case 'catering':
    case 'food-and-catering':
    case 'caterers':
    case 'caterers-services':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Steam curves */}
          <path d="M21 9C20 12 22 13 21 16" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M27 9C26 12 28 13 27 16" stroke="#94A3B8" strokeWidth="1.5" strokeLinecap="round" />
          {/* Cloche Handle */}
          <circle cx="24" cy="18" r="2.5" fill="#F59E0B" stroke="#1E293B" strokeWidth="1.6" />
          {/* Cloche Dome */}
          <path
            d="M10 32C10 22 16.2 18 24 18C31.8 18 38 22 38 32H10Z"
            fill="#F8FAFC"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Dome Golden Trim */}
          <path
            d="M14 32C15 25 19 21 24 21C29 21 33 25 34 32"
            fill="#FEF3C7"
            stroke="#F59E0B"
            strokeWidth="1.4"
          />
          {/* Serving Platter Base */}
          <rect x="7" y="32" width="34" height="4" rx="2" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.8" />
          {/* Garnish Leaves */}
          <circle cx="24" cy="34" r="1.5" fill="#22C55E" />
        </svg>
      );

    // 3. Photography: Modern DSLR camera with cyan/blue lens glint & flash
    case 'photography':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Camera Top Bump */}
          <path d="M18 14L20 10H28L30 14H18Z" fill="#475569" stroke="#1E293B" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Camera Body */}
          <rect x="8" y="14" width="32" height="24" rx="4" fill="#334155" stroke="#1E293B" strokeWidth="2" />
          {/* Flash & Red Recording Dot */}
          <circle cx="14" cy="19" r="1.8" fill="#EF4444" />
          <rect x="31" y="17.5" width="4" height="3" rx="1" fill="#FDE047" stroke="#1E293B" strokeWidth="1" />
          {/* Outer Lens Ring */}
          <circle cx="24" cy="26" r="8.5" fill="#1E293B" stroke="#64748B" strokeWidth="1.8" />
          {/* Inner Lens Glass */}
          <circle cx="24" cy="26" r="6" fill="#38BDF8" />
          {/* Glint Highlight */}
          <path d="M21 23C22 22 23.5 21.5 25 21.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="26" cy="28" r="1.5" fill="#FFFFFF" />
        </svg>
      );

    // 4. Decoration & Styling: Romantic floral celebration arch with fairy lanterns
    case 'decoration':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Arch Frame */}
          <path
            d="M12 40V22C12 15.4 17.4 10 24 10C30.6 10 36 15.4 36 22V40"
            stroke="#94A3B8"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Hanging Fairy Lantern */}
          <line x1="24" y1="10" x2="24" y2="18" stroke="#1E293B" strokeWidth="1.4" />
          <polygon points="24,18 21.5,23 26.5,23" fill="#FDE047" stroke="#1E293B" strokeWidth="1.4" />
          {/* Floral Clusters */}
          {/* Top-center floral */}
          <circle cx="24" cy="10" r="3.5" fill="#FB7185" stroke="#1E293B" strokeWidth="1.4" />
          <circle cx="24" cy="10" r="1.5" fill="#FEF08A" />
          {/* Left floral cluster */}
          <circle cx="14" cy="18" r="3.5" fill="#FB923C" stroke="#1E293B" strokeWidth="1.4" />
          <circle cx="11" cy="22" r="2.8" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.2" />
          <circle cx="16" cy="23" r="2" fill="#22C55E" />
          {/* Right floral cluster */}
          <circle cx="34" cy="18" r="3.5" fill="#FB923C" stroke="#1E293B" strokeWidth="1.4" />
          <circle cx="37" cy="22" r="2.8" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.2" />
          <circle cx="32" cy="23" r="2" fill="#22C55E" />
          {/* Ground Bases */}
          <line x1="9" y1="40" x2="15" y2="40" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="33" y1="40" x2="39" y2="40" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    // 5. Entertainment: DJ headphones, vinyl turntable & musical notes
    case 'entertainment':
    case 'entertainment-dj':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Headphone Band */}
          <path
            d="M10 26V21C10 13.3 16.3 7 24 7C31.7 7 38 13.3 38 21V26"
            fill="none"
            stroke="#722F37"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Left Earcup */}
          <rect x="8" y="24" width="6" height="11" rx="3" fill="#A855F7" stroke="#1E293B" strokeWidth="1.6" />
          {/* Right Earcup */}
          <rect x="34" y="24" width="6" height="11" rx="3" fill="#A855F7" stroke="#1E293B" strokeWidth="1.6" />
          {/* Center Vinyl Record */}
          <circle cx="24" cy="26" r="10" fill="#1E293B" stroke="#334155" strokeWidth="1.4" />
          <circle cx="24" cy="26" r="6" stroke="#475569" strokeWidth="1" />
          <circle cx="24" cy="26" r="3.5" fill="#FBBF24" />
          <circle cx="24" cy="26" r="1.2" fill="#1E293B" />
          {/* Floating Musical Notes */}
          <path d="M19 14L22 12V17M20.5 17C20.5 17.8 19.8 18.5 19 18.5C18.2 18.5 17.5 17.8 17.5 17C17.5 16.2 18.2 15.5 19 15.5H22" stroke="#F59E0B" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M29 13L32 11V16M30.5 16C30.5 16.8 29.8 17.5 29 17.5C28.2 17.5 27.5 16.8 27.5 16C27.5 15.2 28.2 14.5 29 14.5H32" stroke="#EC4899" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );

    // 6. Wedding Planners: Intertwined royal wedding rings & planner schedule
    case 'planners':
    case 'event':
    case 'cat-event':
    case 'event-planners':
    case 'wedding-planners':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Planner Clipboard / Pad in background */}
          <rect x="10" y="10" width="28" height="31" rx="3" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.8" />
          <rect x="17" y="7" width="14" height="5" rx="1.5" fill="#722F37" stroke="#1E293B" strokeWidth="1.4" />
          {/* Schedule Checklist lines */}
          <line x1="16" y1="18" x2="32" y2="18" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="16" y1="23" x2="28" y2="23" stroke="#D97706" strokeWidth="1.5" strokeLinecap="round" />
          {/* Checkmark icon */}
          <path d="M14 18L15.2 19.2L17.5 17" stroke="#059669" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          {/* Two Intertwined Wedding Rings in foreground */}
          {/* Left Ring */}
          <circle cx="21" cy="31" r="6.5" fill="none" stroke="#F59E0B" strokeWidth="2.2" />
          {/* Right Ring with Solitaire Diamond */}
          <circle cx="28" cy="31" r="6.5" fill="none" stroke="#FBBF24" strokeWidth="2.2" />
          {/* Sparkling Diamond */}
          <polygon points="28,21 31,24 28,26 25,24" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.2" />
          <path d="M28,19L28,20M25,21L26,22M31,21L30,22" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    // 7. Beauty & Makeup / Fashion Designer / Make up artist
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
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Compact Mirror / Blush */}
          <ellipse cx="17" cy="32" rx="9" ry="5.5" fill="#FCE7F3" stroke="#1E293B" strokeWidth="1.8" />
          <ellipse cx="17" cy="32" rx="6" ry="3.5" fill="#FB7185" />
          {/* Luxury Lipstick */}
          <rect x="29" y="24" width="7" height="15" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="30" y="19" width="5" height="5" fill="#FBBF24" stroke="#1E293B" strokeWidth="1.2" />
          <path d="M30 19L35 15V19H30Z" fill="#E11D48" stroke="#1E293B" strokeWidth="1.2" strokeLinejoin="round" />
          {/* Makeup Powder Brush */}
          <line x1="12" y1="12" x2="22" y2="24" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12 12L8 8C7 7 8 5 10 5C12 5 13 6 14 8L16 12" fill="#FDA4AF" stroke="#1E293B" strokeWidth="1.4" strokeLinejoin="round" />
          {/* Shimmer sparkle */}
          <circle cx="27" cy="11" r="1.5" fill="#F59E0B" />
          <circle cx="38" cy="16" r="1.2" fill="#F43F5E" />
        </svg>
      );

    // 8. Pandits & Rituals
    case 'rituals':
    case 'pandits':
    case 'pandits-and-rituals':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Holy Diya Flame on Right */}
          <path
            d="M36 17C36 17 33 21 33 23C33 24.7 34.3 26 36 26C37.7 26 39 24.7 39 23C39 21 36 17 36 17Z"
            fill="#F59E0B"
            stroke="#EA580C"
            strokeWidth="1.2"
          />
          <path d="M30 26C30 26 30 30 36 30C42 30 42 26 42 26H30Z" fill="#D97706" stroke="#1E293B" strokeWidth="1.4" />

          {/* Kalash Base Pot */}
          <ellipse cx="20" cy="19" rx="8" ry="2.5" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" />
          <path
            d="M13 21C13 21 10 25 10 30C10 35 14 38 20 38C26 38 30 35 30 30C30 25 27 21 27 21H13Z"
            fill="#FBBF24"
            stroke="#1E293B"
            strokeWidth="1.8"
          />
          {/* Auspicious Tilak Swastik on Kalash */}
          <circle cx="20" cy="29" r="2.5" fill="#DC2626" />
          {/* Mango Leaves (Amrapallav) */}
          <path d="M15 19L10 13C12 11 16 13 16 17" fill="#22C55E" stroke="#1E293B" strokeWidth="1.4" />
          <path d="M25 19L30 13C28 11 24 13 24 17" fill="#22C55E" stroke="#1E293B" strokeWidth="1.4" />
          {/* Coconut on top (Nariyal) */}
          <ellipse cx="20" cy="14" rx="4.5" ry="5" fill="#78350F" stroke="#1E293B" strokeWidth="1.6" />
          {/* Red Mauli thread around neck */}
          <line x1="12" y1="21" x2="28" y2="21" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 9. Corporate Events: Presentation stage podium with conference display & award
    case 'corporate':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Presentation Screen in background */}
          <rect x="8" y="8" width="32" height="19" rx="2.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          {/* Growth Chart Line on screen */}
          <path d="M12 21L18 16L24 19L32 13" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="32,13 32,16 35,13" fill="#38BDF8" />
          {/* Screen Stand */}
          <line x1="24" y1="27" x2="24" y2="31" stroke="#64748B" strokeWidth="2" />
          {/* Speaker Podium in foreground */}
          <path d="M18 31H30L28 41H20L18 31Z" fill="#3B82F6" stroke="#1E293B" strokeWidth="1.8" />
          <rect x="16" y="29" width="16" height="3" rx="1" fill="#1D4ED8" stroke="#1E293B" strokeWidth="1.4" />
          {/* Dual Gooseneck Microphones */}
          <path d="M20 29V25M28 29V25" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20" cy="24.5" r="1.2" fill="#E2E8F0" />
          <circle cx="28" cy="24.5" r="1.2" fill="#E2E8F0" />
        </svg>
      );

    // 10. Rentals & Stage: Royal Shamiana canopy marquee tent & stage lighting
    case 'rentals':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Tent Peak & Flag */}
          <line x1="24" y1="6" x2="24" y2="10" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
          <polygon points="24,6 28,7.5 24,9" fill="#F59E0B" />
          {/* Canopy Roof */}
          <path
            d="M24 10L6 19H42L24 10Z"
            fill="#722F37"
            stroke="#1E293B"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Scalloped Valance stripes */}
          <path d="M6 19C10 22 14 22 18 19C22 22 26 22 30 19C34 22 38 22 42 19" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.4" />
          {/* Main Tent Poles */}
          <line x1="9" y1="19" x2="9" y2="38" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <line x1="24" y1="19" x2="24" y2="38" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <line x1="39" y1="19" x2="39" y2="38" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          {/* Stage Platform */}
          <rect x="5" y="38" width="38" height="4" rx="1.5" fill="#D97706" stroke="#1E293B" strokeWidth="1.8" />
        </svg>
      );

    // 11. Cakes & Desserts
    case 'cakes':
    case 'cakes-and-desserts':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Cake Candle / Sparkler */}
          <line x1="24" y1="8" x2="24" y2="14" stroke="#F59E0B" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="24,6 25.5,9 24,10 22.5,9" fill="#EF4444" />
          {/* Top Tier */}
          <rect x="17" y="14" width="14" height="7" rx="1.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.6" />
          <path d="M17 17C19 18.5 21 18.5 24 17C27 18.5 29 18.5 31 17" stroke="#F43F5E" strokeWidth="1.4" />
          {/* Middle Tier */}
          <rect x="13" y="21" width="22" height="9" rx="1.5" fill="#FCE7F3" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M13 25C16 27 20 27 24 25C28 27 32 27 35 25" stroke="#F43F5E" strokeWidth="1.4" />
          {/* Bottom Tier */}
          <rect x="9" y="30" width="30" height="9" rx="1.5" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
          <path d="M9 34C13 36 19 36 24 34C29 36 35 36 39 34" stroke="#FBBF24" strokeWidth="1.4" />
          {/* Cake Serving Platter */}
          <line x1="6" y1="39" x2="42" y2="39" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    // 12. Invitations & Gifts: Royal invitation envelope with wax seal & celebration bow
    case 'invitations':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Envelope Body */}
          <rect x="8" y="14" width="32" height="24" rx="2.5" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.8" />
          {/* Open Top Flap with Card Peeking Out */}
          <polygon points="8,14 24,26 40,14" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Invitation Card Peeking */}
          <rect x="12" y="8" width="24" height="12" rx="1.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.4" />
          {/* Golden Card Lines */}
          <line x1="16" y1="12" x2="26" y2="12" stroke="#722F37" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="16" y1="15" x2="22" y2="15" stroke="#D97706" strokeWidth="1.2" strokeLinecap="round" />
          {/* Royal Wax Seal in Center */}
          <circle cx="24" cy="26" r="4.2" fill="#722F37" stroke="#991B1B" strokeWidth="1.2" />
          <circle cx="24" cy="26" r="2.2" fill="#D8C6A2" />
          {/* Celebration Ribbon Accents */}
          <path d="M22 30L19 36M26 30L29 36" stroke="#722F37" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    // 13. Luxury Cars & Vehicles
    case 'cars':
    case 'luxury-cars-and-travel':
    case 'vehical':
    case 'vehicle':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 28L14 18C15 16 17 15 19 15H29C31 15 33 16 34 18L38 28H10Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.8" />
          <rect x="7" y="27" width="34" height="10" rx="3" fill="#38BDF8" stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="14" cy="37" r="4.5" fill="#1E293B" stroke="#64748B" strokeWidth="1.6" />
          <circle cx="14" cy="37" r="2" fill="#FDE047" />
          <circle cx="34" cy="37" r="4.5" fill="#1E293B" stroke="#64748B" strokeWidth="1.6" />
          <circle cx="34" cy="37" r="2" fill="#FDE047" />
          <line x1="16" y1="21" x2="32" y2="21" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    // 14. Mehendi Artists
    case 'mehendi':
    case 'mehendi-artists':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="24" cy="24" r="14" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="9" stroke="#B45309" strokeWidth="1.4" strokeDasharray="2 2" />
          <circle cx="24" cy="24" r="4" fill="#B45309" />
          <circle cx="24" cy="14" r="1.5" fill="#92400E" />
          <circle cx="24" cy="34" r="1.5" fill="#92400E" />
          <circle cx="14" cy="24" r="1.5" fill="#92400E" />
          <circle cx="34" cy="24" r="1.5" fill="#92400E" />
        </svg>
      );

    default:
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="10" width="28" height="28" rx="6" fill="#FAF6F0" stroke="#722F37" strokeWidth="1.8" />
          <path d="M24 16L26.5 21.5L32 22.5L28 26.5L29 32L24 29L19 32L20 26.5L16 22.5L21.5 21.5L24 16Z" fill="#FBBF24" stroke="#D97706" strokeWidth="1.2" />
        </svg>
      );
  }
}
