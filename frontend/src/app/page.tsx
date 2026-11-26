'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Sparkles,
  MapPin,
  CreditCard,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Star,
  Check,
  Lock,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Category, Vendor, SiteSectionItem } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';
import PlanEventModal from '@/components/PlanEventModal';
import FindExactlyTabs from '@/components/FindExactlyTabs';
import {
  DeliveryLocation,
  DEFAULT_DELIVERY_LOCATION,
  getStoredLocation,
  isVendorNearLocation,
  resolvePincodeQuick,
  formatLocationDisplay,
} from '@/lib/location';


export default function HomePage() {
  const router = useRouter();
  const { isLoggedIn, user } = useAuth();
  const { t } = useLanguage();
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [siteSections, setSiteSections] = useState<Record<string, SiteSectionItem>>({});
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const vendorSliderRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const checkSliderScroll = () => {
    if (!vendorSliderRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = vendorSliderRef.current;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const handleSlideLeft = () => {
    if (vendorSliderRef.current) {
      const scrollStep = Math.max(300, vendorSliderRef.current.clientWidth * 0.75);
      vendorSliderRef.current.scrollBy({ left: -scrollStep, behavior: 'smooth' });
    }
  };

  const handleSlideRight = () => {
    if (vendorSliderRef.current) {
      const scrollStep = Math.max(300, vendorSliderRef.current.clientWidth * 0.75);
      vendorSliderRef.current.scrollBy({ left: scrollStep, behavior: 'smooth' });
    }
  };

  // Active Delivery Location State (synchronized across entire platform)
  const [deliveryLocation, setDeliveryLocation] = useState<DeliveryLocation>(DEFAULT_DELIVERY_LOCATION);

  // Search Bar Form State
  const [eventType, setEventType] = useState('');
  const [location, setLocation] = useState('');
  const [budget, setBudget] = useState('');

  useEffect(() => {
    const loc = getStoredLocation();
    setDeliveryLocation(loc);
    if (loc.city) {
      setLocation(formatLocationDisplay(loc));
    }

    const handleLocationChange = (e: Event) => {
      const customEvent = e as CustomEvent<any>;
      if (customEvent.detail) {
        let locObj: DeliveryLocation | null = null;
        if (typeof customEvent.detail === 'string') {
          const pin = customEvent.detail;
          const quick = resolvePincodeQuick(pin);
          locObj = {
            pincode: pin,
            city: quick?.city || 'Bhilai',
            state: quick?.state || 'Chhattisgarh',
            area: quick?.area || '',
            displayName: quick?.area ? `${quick.area}, ${quick.city || 'Bhilai'}` : `${quick?.city || 'Bhilai'} (${pin})`,
          };
        } else if (customEvent.detail && typeof customEvent.detail === 'object') {
          locObj = customEvent.detail;
        }

        if (locObj) {
          setDeliveryLocation(locObj);
          if (locObj.city) {
            setLocation(formatLocationDisplay(locObj));
          }
        }
      }
    };

    window.addEventListener('planzoo_location_changed', handleLocationChange);
    return () => window.removeEventListener('planzoo_location_changed', handleLocationChange);
  }, []);

  useEffect(() => {
    api.getCategories().then((cats) => {
      if (cats && cats.length > 0) setCategories(cats);
    });

    api.getVendors({ liveOnly: true }).then((vens) => {
      setVendors(Array.isArray(vens) ? vens.filter((v) => v.isLive !== false) : []);
    }).catch(() => {
      setVendors([]);
    });

    api.getSiteSections().then((secs) => {
      if (secs && Object.keys(secs).length > 0) {
        setSiteSections(secs);
      }
    }).catch(() => {});
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (eventType) params.set('eventType', eventType);
    const targetCity = location.trim() || deliveryLocation.city;
    if (targetCity) params.set('city', targetCity);
    if (deliveryLocation.pincode) params.set('pincode', deliveryLocation.pincode);
    if (budget) params.set('budget', budget);
    router.push(`/explore?${params.toString()}`);
  };

  // Filter & sort vendors based on active delivery location & customer location:
  // - When customer chooses or inserts location from top bar: strictly shows matching nearby vendors
  // - If no vendors registered in that specific hub yet: shows top rated verified celebration vendors
  const { displayedVendorsList, isNearbyMatch } = React.useMemo(() => {
    if (!Array.isArray(vendors) || vendors.length === 0) {
      return { displayedVendorsList: [] as Vendor[], isNearbyMatch: false };
    }

    const activeLoc = deliveryLocation || getStoredLocation();

    // 1. Strictly match vendors against active delivery location
    const nearby = vendors.filter((v) => isVendorNearLocation(v, activeLoc));
    if (nearby.length > 0) {
      const sorted = nearby.sort(
        (a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0)
      );
      return { displayedVendorsList: sorted, isNearbyMatch: true };
    }

    // 2. Check if logged-in customer profile has city preference
    if (isLoggedIn && user?.city) {
      const userLoc: DeliveryLocation = { pincode: '', city: user.city };
      const userNearby = vendors.filter((v) => isVendorNearLocation(v, userLoc));
      if (userNearby.length > 0) {
        const sorted = userNearby.sort(
          (a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0)
        );
        return { displayedVendorsList: sorted, isNearbyMatch: true };
      }
    }

    // 3. Platform-wide fallback if no vendor registered in selected area yet
    const allSorted = [...vendors].sort(
      (a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviewCount || 0) - (a.reviewCount || 0)
    );
    return { displayedVendorsList: allSorted, isNearbyMatch: false };
  }, [vendors, deliveryLocation, isLoggedIn, user]);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkSliderScroll();
    }, 150);
    window.addEventListener('resize', checkSliderScroll);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', checkSliderScroll);
    };
  }, [displayedVendorsList.length]);

  // Dynamic Site Content from Database
  const heroSec = siteSections.home_hero;
  const heroImage = heroSec?.image_url || '/images/hero-celebration.jpg';
  const taglinePrefix = heroSec?.metadata?.tagline_prefix || 'Everything You Need to';
  const taglineHighlight = heroSec?.metadata?.tagline_highlight || 'Celebrate,';
  const taglineSuffix = heroSec?.metadata?.tagline_suffix || 'All in One Place.';
  const planningPlaceholder = heroSec?.metadata?.planning_placeholder || 'Wedding, Birthday, Corporate...';
  const locationPlaceholder = heroSec?.metadata?.location_placeholder || 'Enter city or area';
  const budgetPlaceholder = heroSec?.metadata?.budget_placeholder || 'Select budget';
  const searchCta = heroSec?.metadata?.search_cta || 'Search';

  const findTabsSec = siteSections.home_find_tabs;
  const findTabsTitle = findTabsSec?.title || 'Find Exactly What You Need';
  const findTabsCtaText = findTabsSec?.metadata?.cta_text || 'View All Categories';
  const findTabsCtaLink = findTabsSec?.metadata?.cta_link || '/categories';

  const topVendorsSec = siteSections.home_top_vendors;
  const topVendorsTitle = topVendorsSec?.title || 'Explore Top Rated Vendors Near You';
  const topVendorsCtaText = topVendorsSec?.metadata?.cta_text || 'View All Vendors';
  const topVendorsCtaLink = topVendorsSec?.metadata?.cta_link || '/explore';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '56px', backgroundColor: '#FFFFFF', paddingBottom: '32px' }}>
      
      {/* ============================================================ */}
      {/* 1. HERO SECTION                                              */}
      {/* ============================================================ */}
      <section
        style={{
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          minHeight: '460px',
        }}
      >
        {/* Right-side Royal Palace Celebration Banquet Image with smooth artistic gradient blend */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            width: '68%',
            height: '100%',
            backgroundImage: `url('${heroImage}')`,
            backgroundPosition: 'center 35%',
            backgroundSize: 'cover',
            backgroundRepeat: 'no-repeat',
            zIndex: 1,
          }}
        >
          {/* Multi-stop smooth cinematic gradient veil: guarantees crystal-clear text readability on the left while showcasing the grand candlelit banquet on the right */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(to right, #FFFFFF 0%, #FFFFFF 18%, rgba(255, 255, 255, 0.88) 38%, rgba(255, 255, 255, 0.22) 70%, rgba(114, 47, 55, 0.08) 100%)',
            }}
          />
        </div>

        <div className="container" style={{ position: 'relative', zIndex: 2, paddingTop: '52px', paddingBottom: '28px' }}>
          {/* Main Headline */}
          <h1
            style={{
              fontSize: 'clamp(32px, 4.4vw, 50px)',
              fontWeight: 800,
              lineHeight: 1.15,
              color: '#252C35',
              letterSpacing: '-0.03em',
              maxWidth: '640px',
              marginBottom: '32px',
            }}
          >
            {t(taglinePrefix, taglinePrefix)} <br />
            <span style={{ color: '#722F37' }}>{t(taglineHighlight, taglineHighlight)}</span> {t(taglineSuffix, taglineSuffix)}
          </h1>

          {/* Floating Search Bar Card */}
          <div
            style={{
              maxWidth: '1040px',
              backgroundColor: '#FFFFFF',
              borderRadius: '9999px',
              padding: '6px 10px',
              boxShadow: '0 14px 34px -4px rgba(37, 44, 53, 0.08), 0 0 0 1px #E8E0D5',
            }}
            className="hero-search-card-container"
          >
            <form
              onSubmit={handleSearchSubmit}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.4fr 1.1fr 1fr auto',
                alignItems: 'center',
                gap: '4px',
              }}
              className="hero-search-grid"
            >
              {/* Field 1: What are you planning? */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 12px',
                  borderRight: '1px solid #E8E0D5',
                }}
                className="hero-search-field"
              >
                <Sparkles size={16} color="#722F37" style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#252C35', lineHeight: 1.2 }}>
                    {t('What are you planning?', 'What are you planning?')}
                  </span>
                  <input
                    type="text"
                    placeholder={t(planningPlaceholder, planningPlaceholder)}
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    style={{
                      border: 'none',
                      padding: 0,
                      fontSize: '12.5px',
                      color: '#4A5565',
                      backgroundColor: 'transparent',
                      outline: 'none',
                      width: '100%',
                    }}
                  />
                </div>
              </div>

              {/* Field 2: Location */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 12px',
                  borderRight: '1px solid #E8E0D5',
                }}
                className="hero-search-field"
              >
                <MapPin size={16} color="#722F37" style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#252C35', lineHeight: 1.2 }}>
                    {t('Location / City', 'Location')}
                  </span>
                  <input
                    type="text"
                    placeholder={t(locationPlaceholder, locationPlaceholder)}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    style={{
                      border: 'none',
                      padding: 0,
                      fontSize: '12.5px',
                      color: '#4A5565',
                      backgroundColor: 'transparent',
                      outline: 'none',
                      width: '100%',
                    }}
                  />
                </div>
              </div>



              {/* Field 5: Budget */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '6px 12px',
                }}
                className="hero-search-field"
              >
                <CreditCard size={16} color="#722F37" style={{ flexShrink: 0 }} />
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#252C35', lineHeight: 1.2 }}>
                    {t('Budget', 'Budget')}
                  </span>
                  <input
                    type="text"
                    placeholder={t(budgetPlaceholder, budgetPlaceholder)}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    style={{
                      border: 'none',
                      padding: 0,
                      fontSize: '12.5px',
                      color: '#4A5565',
                      backgroundColor: 'transparent',
                      outline: 'none',
                      width: '100%',
                    }}
                  />
                </div>
              </div>

              {/* Field 6: Search Button */}
              <button
                type="submit"
                style={{
                  background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '13.5px',
                  padding: '11px 24px',
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  boxShadow: '0 4px 14px rgba(114, 47, 55, 0.35)',
                  transition: 'all 0.2s ease',
                  justifyContent: 'center',
                }}
                className="hero-search-btn"
              >
                <Search size={15} />
                <span>{t(searchCta, searchCta)}</span>
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/* 2. CATEGORIES: "Find Exactly What You Need"                  */}
      {/* ============================================================ */}
      <section className="container">
        {/* Section Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <h2
              style={{
                fontSize: '26px',
                fontWeight: 800,
                color: '#252C35',
                letterSpacing: '-0.02em',
                margin: 0,
              }}
            >
              {t(findTabsTitle, findTabsTitle)}
            </h2>
          </div>
        </div>

        {/* Categories Tab Grid */}
        <FindExactlyTabs />
      </section>

      {/* ============================================================ */}
      {/* 3. POPULAR VENDORS: "Top Rated Vendors Near You"             */}
      {/* ============================================================ */}
      {(displayedVendorsList.length > 0 || (isLoggedIn && user?.city)) && (
        <section className="container">
        {/* Section Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2
                style={{
                  fontSize: '26px',
                  fontWeight: 800,
                  color: '#252C35',
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                {t(topVendorsTitle, topVendorsTitle)}
              </h2>
            </div>


          </div>
        </div>

        {/* Carousel Container or Empty State */}
        {displayedVendorsList.length === 0 ? (
          <div
            style={{
              padding: '40px 24px',
              backgroundColor: '#FAF7F5',
              borderRadius: '16px',
              border: '1px dashed #D8C6A2',
              textAlign: 'center',
              marginTop: '12px',
            }}
          >
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E8E0D5',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '12px',
                color: '#722F37',
              }}
            >
              <MapPin size={22} />
            </div>
            <h3 suppressHydrationWarning style={{ fontSize: '17px', fontWeight: 700, color: '#252C35', margin: '0 0 6px 0' }}>
              No vendors found directly in {deliveryLocation.city || user?.city || 'your area'} yet
            </h3>
            <p style={{ fontSize: '13.5px', color: '#6E7B8D', maxWidth: '440px', margin: '0 auto 16px auto' }}>
              We are actively onboarding verified celebration vendors and event services in your city. You can still explore top-rated vendors across India.
            </p>
            <Link
              href="/explore"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 20px',
                borderRadius: '9999px',
                backgroundColor: '#722F37',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <span>Browse All Top Rated Vendors</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            {/* Left Sliding Arrow */}
            {canScrollLeft && (
              <button
                type="button"
                onClick={handleSlideLeft}
                aria-label="Slide Left"
                style={{
                  position: 'absolute',
                  left: '-18px',
                  top: '100px',
                  transform: 'translateY(-50%)',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #E8E0D5',
                  boxShadow: '0 4px 14px rgba(37, 44, 53, 0.15)',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 20,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#722F37';
                  e.currentTarget.style.color = '#FFFFFF';
                  e.currentTarget.style.borderColor = '#722F37';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                  e.currentTarget.style.color = '#722F37';
                  e.currentTarget.style.borderColor = '#E8E0D5';
                }}
              >
                <ChevronLeft size={20} />
              </button>
            )}

            {/* Right Sliding Arrow */}
            {canScrollRight && (
              <button
                type="button"
                onClick={handleSlideRight}
                aria-label="Slide Right"
                style={{
                  position: 'absolute',
                  right: '-18px',
                  top: '100px',
                  transform: 'translateY(-50%)',
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #E8E0D5',
                  boxShadow: '0 4px 14px rgba(37, 44, 53, 0.15)',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  zIndex: 20,
                  transition: 'all 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#722F37';
                  e.currentTarget.style.color = '#FFFFFF';
                  e.currentTarget.style.borderColor = '#722F37';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                  e.currentTarget.style.color = '#722F37';
                  e.currentTarget.style.borderColor = '#E8E0D5';
                }}
              >
                <ChevronRight size={20} />
              </button>
            )}

            {/* Left to Right Sliding Track */}
            <div
              ref={vendorSliderRef}
              onScroll={checkSliderScroll}
              className="no-scrollbar"
              style={{
                display: 'flex',
                gap: '16px',
                overflowX: 'auto',
                scrollSnapType: 'x mandatory',
                scrollBehavior: 'smooth',
                padding: '4px 2px 14px 2px',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {displayedVendorsList.map((vendor) => {
                return (
                  <Link
                    key={vendor.id}
                    href={`/vendors/${vendor.id}`}
                    className="vendor-box-card home-vendor-slide-card"
                    style={{
                      flex: '0 0 calc((100% - 48px) / 4)',
                      minWidth: '270px',
                      maxWidth: '320px',
                      scrollSnapAlign: 'start',
                    }}
                  >
                    {/* The Image Box Format - 100% Identical Frame */}
                    <div className="vendor-box-image-container">
                      <img
                        src={vendor.coverImage}
                        alt={vendor.name}
                        className="vendor-box-img"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80';
                        }}
                      />

                      {/* Dark Gradient Overlay with Title inside the Image Box at the bottom */}
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background:
                            'linear-gradient(to top, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.55) 50%, rgba(15, 23, 42, 0.1) 75%, transparent 100%)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'flex-end',
                          padding: '16px 14px 12px 14px',
                          pointerEvents: 'none',
                        }}
                      >
                        <h4
                          style={{
                            fontSize: '15.5px',
                            fontWeight: 800,
                            color: '#FFFFFF',
                            lineHeight: 1.25,
                            margin: 0,
                            letterSpacing: '-0.01em',
                            textShadow: '0 2px 4px rgba(0,0,0,0.6)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 1,
                            WebkitBoxOrient: 'vertical',
                          }}
                        >
                          {vendor.name}
                        </h4>

                        {/* Main Service Subheading below brand service name */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginTop: '3px',
                            fontSize: '11px',
                            lineHeight: 1.2,
                            textShadow: '0 1px 3px rgba(0,0,0,0.8)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              color: '#E8D5B5',
                              flexShrink: 0,
                            }}
                          >
                            {t('Main Service', 'Main Service')}:
                          </span>
                          <span
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 800,
                              color: '#FFFFFF',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {t(vendor.category, vendor.category)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Outside the Box: Description & Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '0 2px', minWidth: 0, width: '100%' }}>
                      {/* Subcategory & City */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: '#722F37',
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {t(vendor.subcategory || vendor.category, vendor.subcategory || vendor.category)}
                        </span>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '11px', color: '#6E7B8D', flexShrink: 0 }}>
                          <MapPin size={11} color="#722F37" />
                          <span>{vendor.location?.city || 'Raipur'}</span>
                        </div>
                      </div>

                      {/* Rating & Review Count */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                        <Star size={13} fill="#F59E0B" color="#F59E0B" />
                        <span style={{ fontSize: '12px', fontWeight: 700, color: '#252C35' }}>{vendor.rating}</span>
                        <span style={{ fontSize: '11px', color: '#6E7B8D' }}>
                          ({vendor.reviewCount} {t('reviews', 'reviews')})
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </section>
      )}




      {/* Plan Event Modal */}
      {isPlanModalOpen && <PlanEventModal onClose={() => setIsPlanModalOpen(false)} />}
    </div>
  );
}
