'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Star,
  MapPin,
  CheckCircle,
  MessageSquare,
  Calendar,
  ShieldCheck,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Play,
  ArrowRight,
  Info,
  Clock,
  Sparkles,
  Phone,
  Lock,
  Layers,
  Video,
  Plus,
  X,
  Maximize2,
  Eye,
  EyeOff,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, Review, VendorPackage } from '@/lib/types';
import VendorCard from '@/components/VendorCard';
import VendorMapEmbed from '@/components/VendorMapEmbed';
import { useAuth } from '@/lib/auth';

export default function VendorDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const vendorId = params.id as string;
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [similarVendors, setSimilarVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);

  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [isSliderPaused, setIsSliderPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Collect every unique portfolio/service image uploaded by the vendor
  const galleryImages = useMemo(() => {
    if (!vendor) return [];
    const rawCandidates: string[] = [];
    if (vendor.coverImage) rawCandidates.push(vendor.coverImage);
    if (Array.isArray(vendor.images)) {
      vendor.images.forEach((img) => {
        if (typeof img === 'string' && img.trim()) rawCandidates.push(img.trim());
      });
    }
    if (Array.isArray(vendor.portfolio?.images)) {
      vendor.portfolio.images.forEach((img) => {
        if (typeof img === 'string' && img.trim()) rawCandidates.push(img.trim());
      });
    }
    const unique = Array.from(new Set(rawCandidates));
    if (unique.length === 0) {
      return ['https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80'];
    }
    return unique;
  }, [vendor]);

  // Reset active slide when vendor or image set changes
  useEffect(() => {
    setActivePhotoIdx(0);
  }, [vendor?.id, galleryImages.length]);

  // Auto-slide left-to-right one by one through every uploaded portfolio image
  useEffect(() => {
    if (galleryImages.length <= 1 || isSliderPaused) return;
    const timer = setInterval(() => {
      setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [galleryImages.length, isSliderPaused]);



  useEffect(() => {
    if (!vendorId) return;
    setLoading(true);
    Promise.all([
      api.getVendorById(vendorId),
      api.getReviews(vendorId),
      api.getSimilarVendors(vendorId),
    ])
      .then(([v, revs, similar]) => {
        if (v && v.id) {
          const safeParseArray = (val: any) => {
            if (!val) return [];
            if (Array.isArray(val)) return val;
            if (typeof val === 'string') {
              try {
                const parsed = JSON.parse(val);
                return Array.isArray(parsed) ? parsed : [];
              } catch {
                return [];
              }
            }
            return [];
          };

          const parsedPortfolio: any = v.portfolio && typeof v.portfolio === 'object' ? v.portfolio : { images: safeParseArray(v.images) };
          const parsedVideos = safeParseArray(v.videos || parsedPortfolio?.videos);
          const safeVendor: Vendor = {
            ...v,
            images: safeParseArray(v.images),
            services: safeParseArray(v.services),
            packages: safeParseArray(v.packages),
            amenities: safeParseArray(v.amenities),
            policies: safeParseArray(v.policies),
            faqs: safeParseArray(v.faqs),
            portfolio: parsedPortfolio,
            videos: parsedVideos,
            video: v.video || parsedPortfolio?.videoUrl || parsedVideos[0] || '',
          };

          setVendor(safeVendor);

          // Strictly record visit ONLY if the visitor is logged in to customer portal
          if (typeof window !== 'undefined') {
            let activeUser = user;
            if (!activeUser) {
              try {
                const stored = localStorage.getItem('planzoo_user') || localStorage.getItem('planzo_user');
                if (stored) activeUser = JSON.parse(stored);
              } catch {}
            }

            // If visitor is logged in, count their visit towards this vendor's portfolio
            if (activeUser && activeUser.id) {
              const sessionKey = `planzoo_vendor_visit_${v.id}_${activeUser.id}_${new Date().toISOString().slice(0, 13)}`;
              if (!sessionStorage.getItem(sessionKey)) {
                sessionStorage.setItem(sessionKey, '1');
                api.recordVendorVisit(v.id, {
                  visitorId: activeUser.id,
                  visitorName: activeUser.name || 'Registered Customer',
                  pageUrl: `/vendors/${v.id}`,
                  city: v.location?.city || '',
                  referrer: typeof document !== 'undefined' && document.referrer ? 'Direct / External' : 'Customer Portal Search',
                  device: window.innerWidth < 768 ? 'Mobile' : 'Desktop',
                });
              }
            }
          }
        } else {
          setVendor(null);
        }
        if (revs) setReviews(Array.isArray(revs) ? revs : []);
        if (similar) setSimilarVendors(Array.isArray(similar) ? similar : []);
      })
      .finally(() => setLoading(false));
  }, [vendorId]);

  const trackContactLead = (type: 'chat' | 'whatsapp' | 'call', subserviceName?: string) => {
    if (!vendor) return;
    let activeUser = user;
    if (!activeUser && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) activeUser = JSON.parse(stored);
      } catch {}
    }
    const custId = activeUser?.id || '';
    const custName = activeUser?.name?.trim() || (activeUser?.email ? activeUser.email.split('@')[0] : 'Customer');
    const custPhone = activeUser?.phone || '';
    const custEmail = activeUser?.email || '';

    api.recordVendorLead(vendor.id, {
      type,
      vendorName: vendor.name,
      customerId: custId,
      customerName: custName,
      customerPhone: custPhone,
      customerEmail: custEmail,
      subserviceName: subserviceName || (type === 'chat' ? 'Portal Chat Inquiry' : type === 'whatsapp' ? 'WhatsApp Chat' : 'Phone Call'),
    }).catch(() => {});
  };

  const handleStartChat = async () => {
    if (!vendor) return;

    let activeUser = user;
    if (!activeUser && typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) activeUser = JSON.parse(stored);
      } catch {}
    }

    const custId = activeUser?.id || '';
    const custName = activeUser?.name?.trim() || (activeUser?.email ? activeUser.email.split('@')[0] : 'Customer');
    const custPhone = activeUser?.phone || '';
    const custEmail = activeUser?.email || '';
    const custAvatar = activeUser?.avatar || '';

    trackContactLead('chat', 'Portal Chat Message');

    try {
      const thread = await api.connectWithVendor(vendor.id, {
        customerId: custId,
        customerName: custName,
        customerPhone: custPhone,
        customerEmail: custEmail,
        customerAvatar: custAvatar,
      });

      if (thread && thread.id) {
        router.push(`/messages?threadId=${thread.id}`);
      } else {
        router.push('/messages');
      }
    } catch {
      router.push('/messages');
    }
  };

  const getCleanPhone = (phone?: string) => {
    if (!phone) return '';
    const digits = phone.replace(/[^0-9]/g, '');
    if (!digits) return '';
    if (digits.length === 10) return '91' + digits;
    return digits;
  };

  const getTelUrl = (phone?: string) => {
    const cleaned = phone ? phone.replace(/[^0-9+]/g, '') : '';
    return cleaned ? `tel:${cleaned}` : '';
  };

  const getWhatsAppUrl = (vendorName?: string, phone?: string, subServiceName?: string, price?: number) => {
    const num = getCleanPhone(phone);
    if (!num) return '';
    const text = subServiceName
      ? `Hi ${vendorName || 'there'}, I found your '${subServiceName}' sub service (₹${Number(price || 0).toLocaleString()}) on PlanZoo and would like to inquire about availability and details.`
      : `Hi ${vendorName || 'there'}, I found your portfolio on PlanZoo and would like to inquire about your services.`;
    const msg = encodeURIComponent(text);
    return `https://wa.me/${num}?text=${msg}`;
  };

  if (loading || authLoading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div style={{ height: '420px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
      </div>
    );
  }

  if (!vendor || !vendor.id) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '10px', color: '#0F172A' }}>Vendor Portfolio Not Found</h2>
        <p style={{ color: '#64748B', fontSize: '15px', marginBottom: '24px' }}>
          This vendor portfolio has been removed from the platform or is no longer available.
        </p>
        <Link href="/explore" className="btn-primary" style={{ padding: '10px 24px' }}>
          Explore Available Vendors
        </Link>
      </div>
    );
  }

  if (vendor.isLive === false) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '100px 20px', minHeight: '70vh' }}>
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto',
          }}
        >
          <EyeOff size={36} />
        </div>
        <h2 style={{ fontSize: '26px', fontWeight: 600, marginBottom: '12px', color: '#0F172A' }}>
          This Service is Currently Off Live
        </h2>
        <p style={{ color: '#64748B', fontSize: '15px', maxWidth: '480px', margin: '0 auto 28px auto', lineHeight: 1.6 }}>
          The vendor has temporarily set this service to Off Live. It is currently not accepting new bookings or inquiries on the PlanZoo user portal.
        </p>
        <Link
          href="/explore"
          className="btn-primary"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '12px 28px',
            borderRadius: '12px',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Browse Live Services
        </Link>
      </div>
    );
  }

  return (
    <div style={{ paddingTop: '24px', paddingBottom: '80px' }}>
      <div className="container">
        
        {/* Breadcrumb Row */}
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-muted)' }}>
            <Link href="/" style={{ color: 'var(--text-secondary)' }}>Home</Link>
            <span>/</span>
            <Link href={`/explore?category=${encodeURIComponent(vendor.category)}`} style={{ color: 'var(--text-secondary)' }}>
              {vendor.category}
            </Link>
            <span>/</span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{vendor.name}</span>
          </div>
        </div>

        {/* Vendor Header Title & Badges */}
        <div style={{ marginBottom: '24px' }}>
          {/* Main Service */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <span style={{ fontSize: '12.5px', fontWeight: 600, textTransform: 'uppercase', color: '#1E293B', letterSpacing: '0.07em' }}>
              Main Service:
            </span>
            <span style={{ fontSize: '13px', fontWeight: 600, textTransform: 'uppercase', color: '#854D0E', letterSpacing: '0.05em' }}>
              {vendor.category}
            </span>
          </div>

          <h1 style={{ fontSize: 'clamp(24px, 2.6vw, 34px)', fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.22, marginBottom: '8px' }}>
            {vendor.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', fontSize: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 700 }}>
              <Star size={16} fill="#F59E0B" color="#F59E0B" />
              <span>{Number(vendor.rating || 0) > 0 ? Number(vendor.rating).toFixed(1) : 'New'}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({vendor.reviewCount || 0} customer reviews)</span>
            </div>
            <span>•</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
              <MapPin size={15} color="#6B7280" />
              <span>{[vendor.location?.area, vendor.location?.city].filter(Boolean).join(', ') || 'Location not specified'}</span>
              {vendor.location?.distance && (
                <span style={{ color: 'var(--text-muted)' }}>({vendor.location.distance})</span>
              )}
              <a
                href="#vendor-map-section"
                style={{
                  marginLeft: '6px',
                  color: '#722F37',
                  fontWeight: 700,
                  fontSize: '12.5px',
                  textDecoration: 'none',
                  backgroundColor: '#F8F4EE',
                  border: '1px solid #E8E0D5',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                <span>Google Map & Directions</span>
                <span>↓</span>
              </a>
            </div>
          </div>
        </div>

        {/* Portfolio Photo Gallery Slider (Left-to-Right Sliding Carousel) */}
        <div
          className="gallery-grid"
          onMouseEnter={() => setIsSliderPaused(true)}
          onMouseLeave={() => setIsSliderPaused(false)}
          onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
          onTouchEnd={(e) => {
            if (touchStartX === null || galleryImages.length <= 1) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX;
            const diff = touchStartX - endX;
            if (Math.abs(diff) > 40) {
              if (diff > 0) {
                setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length);
              } else {
                setActivePhotoIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
              }
            }
            setTouchStartX(null);
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: '440px',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            backgroundColor: '#0F172A',
            boxShadow: '0 10px 30px rgba(15, 23, 42, 0.08)',
            marginBottom: '40px',
          }}
        >
            {/* Horizontal Sliding Track */}
            <div
              style={{
                display: 'flex',
                width: '100%',
                height: '100%',
                transform: `translateX(-${activePhotoIdx * 100}%)`,
                transition: 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {galleryImages.map((img, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: '0 0 100%',
                    width: '100%',
                    height: '100%',
                    position: 'relative',
                  }}
                >
                  <img
                    src={img}
                    alt={`${vendor.name} portfolio ${idx + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                    }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80';
                    }}
                  />
                </div>
              ))}
            </div>

            {galleryImages.length > 1 && (
              <>
                {/* Left Navigation Arrow */}
                <button
                  type="button"
                  aria-label="Previous portfolio photo"
                  onClick={() =>
                    setActivePhotoIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
                  }
                  style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    color: '#252C35',
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 2,
                    transition: 'transform 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <ChevronLeft size={20} />
                </button>

                {/* Right Navigation Arrow */}
                <button
                  type="button"
                  aria-label="Next portfolio photo"
                  onClick={() => setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length)}
                  style={{
                    position: 'absolute',
                    right: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.92)',
                    color: '#252C35',
                    border: '1px solid rgba(0, 0, 0, 0.08)',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    zIndex: 2,
                    transition: 'transform 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <ChevronRight size={20} />
                </button>

                {/* Bottom Pagination Dots */}
                <div
                  style={{
                    position: 'absolute',
                    bottom: '16px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: 'rgba(15, 23, 42, 0.45)',
                    backdropFilter: 'blur(6px)',
                    padding: '6px 12px',
                    borderRadius: '9999px',
                    zIndex: 2,
                  }}
                >
                  {galleryImages.map((_, idx) => {
                    const isActive = idx === activePhotoIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`View photo ${idx + 1}`}
                        onClick={() => setActivePhotoIdx(idx)}
                        style={{
                          width: isActive ? '22px' : '8px',
                          height: '8px',
                          borderRadius: '9999px',
                          border: 'none',
                          padding: 0,
                          backgroundColor: isActive ? '#FFFFFF' : 'rgba(255, 255, 255, 0.5)',
                          cursor: 'pointer',
                          transition: 'all 0.25s ease',
                        }}
                      />
                    );
                  })}
                </div>
              </>
            )}
        </div>

        {/* 2-Column Content Layout: Left Details + Right Sticky Booking Box */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '48px' }} className="vendor-main-layout">
          
          {/* Left Column: Comprehensive Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
            
            {/* About & Services Section - Gated for guests */}
            {!isLoggedIn ? (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1.5px dashed #D8C6A2',
                  padding: '36px 28px',
                  textAlign: 'center',
                  boxShadow: '0 4px 20px rgba(114, 47, 55, 0.04)',
                  position: 'relative',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: '50%',
                    backgroundColor: '#FBF5EC',
                    color: '#722F37',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px auto',
                    border: '1px solid #E8E0D5',
                  }}
                >
                  <Lock size={26} />
                </div>

                <h3
                  style={{
                    fontSize: '20px',
                    fontWeight: 600,
                    color: '#252C35',
                    marginBottom: '20px',
                    letterSpacing: '-0.01em',
                  }}
                >
                  Vendor Information & Services Locked
                </h3>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <Link
                    href={`/login?redirect=/vendors/${vendor.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#722F37',
                      color: '#FFFFFF',
                      padding: '11px 26px',
                      borderRadius: '9999px',
                      fontSize: '14px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      boxShadow: '0 4px 12px rgba(114, 47, 55, 0.25)',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Lock size={15} /> Log In to View
                  </Link>

                  <Link
                    href={`/signup?redirect=/vendors/${vendor.id}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#FFFFFF',
                      color: '#722F37',
                      border: '1.5px solid #722F37',
                      padding: '10px 24px',
                      borderRadius: '9999px',
                      fontSize: '14px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Sparkles size={15} color="#D8C6A2" /> Create Free Account
                  </Link>
                </div>
              </div>
            ) : (
              <section>
                {/* About & Story */}
                <h2 style={{ fontSize: '22px', fontWeight: 600, marginBottom: '12px' }}>About {vendor.name}</h2>
                <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                  {vendor.about}
                </p>

                {/* Service Showcase Videos if available */}
                {((vendor.videos && vendor.videos.length > 0) || vendor.video || vendor.portfolio?.videoUrl) && (
                  <div style={{ marginTop: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <Video size={18} color="#2563EB" />
                      <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                        Service Video Showcase
                      </h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                      {(vendor.videos && vendor.videos.length > 0
                        ? vendor.videos
                        : [vendor.video || vendor.portfolio?.videoUrl].filter(Boolean)
                      ).map((vid, vIdx) => (
                        <div
                          key={vIdx}
                          style={{
                            borderRadius: '16px',
                            overflow: 'hidden',
                            backgroundColor: '#0F172A',
                            border: '1px solid #E2E8F0',
                            boxShadow: '0 4px 14px rgba(0,0,0,0.08)',
                            aspectRatio: '16/9',
                          }}
                        >
                          <video
                            src={vid as string}
                            controls
                            playsInline
                            preload="metadata"
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Google Map & Physical Location Section */}
            <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '32px' }} id="vendor-map-section">
              <VendorMapEmbed
                vendor={vendor}
                title={`Visit ${vendor.name} on Google Maps`}
                height={280}
              />
            </section>

            {/* Amenities & Policies */}
            <section style={{ borderTop: '1px solid var(--border-light)', paddingTop: '32px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }} className="responsive-form-grid-2">
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>Amenities & Facilities</h3>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    {(vendor.amenities || []).map((item, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Check size={15} color="#059669" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '12px' }}>Policies & Cancellation</h3>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                    {(vendor.policies || []).map((p, i) => (
                      <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                        <Info size={15} color="var(--brand-primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Action & Booking Card */}
          <div style={{ position: 'relative' }}>
            <div
              style={{
                position: 'sticky',
                top: '96px',
                backgroundColor: '#FFF',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-light)',
                padding: '28px',
                boxShadow: 'var(--shadow-lg)',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              }}
            >
              {/* Pricing & Contact Widget - Gated for guests */}
              {isLoggedIn ? (
                <>
                  {/* Pricing Header */}
                  <div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Starting From
                    </span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                      <span style={{ fontSize: '30px', fontWeight: 600, color: 'var(--text-primary)' }}>
                        ₹{vendor.startingPrice.toLocaleString()}
                      </span>
                      <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>/{vendor.priceUnit}</span>
                    </div>
                  </div>

                  {/* Escrow Guarantee Pill */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: '#ECFDF5',
                      color: '#065F46',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    <ShieldCheck size={16} color="#059669" />
                    <span>Protected by PlanZoo Buyer Escrow Guarantee</span>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <button
                      onClick={handleStartChat}
                      className="btn-primary"
                      style={{ width: '100%', padding: '13px', fontSize: '14.5px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                      <MessageSquare size={18} /> Chat Directly with Vendor
                    </button>

                    {getWhatsAppUrl(vendor.name, vendor.contactPhone) && (
                      <a
                        href={getWhatsAppUrl(vendor.name, vendor.contactPhone)}
                        onClick={() => trackContactLead('whatsapp', 'Profile WhatsApp Inquiry')}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '9px',
                          width: '100%',
                          padding: '13px',
                          borderRadius: 'var(--radius-pill)',
                          backgroundColor: '#25D366',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '14.5px',
                          textDecoration: 'none',
                          boxShadow: '0 4px 14px rgba(37, 211, 102, 0.32)',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#20BA5C')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#25D366')}
                      >
                        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.476-.15-.676.15-.2.301-.776.978-.952 1.179-.175.201-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.894-.798-1.498-1.784-1.674-2.085-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.501.101-.2.05-.376-.025-.526-.075-.15-.677-1.631-.927-2.234-.244-.587-.492-.507-.676-.516-.175-.008-.376-.01-.577-.01-.201 0-.527.075-.803.376s-1.053 1.028-1.053 2.508 1.078 2.91 1.229 3.111c.15.201 2.121 3.24 5.138 4.544.718.311 1.278.497 1.715.636.721.23 1.378.197 1.897.12.578-.087 1.78-.727 2.031-1.43.251-.703.251-1.305.176-1.43-.076-.126-.276-.201-.577-.352z" />
                          <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.05 21.95l4.908-1.34A9.953 9.953 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.2a8.163 8.163 0 01-4.228-1.177l-.303-.18-2.91.795.795-2.836-.197-.314A8.164 8.164 0 1112 20.2z" />
                        </svg>
                        <span>Chat on WhatsApp</span>
                      </a>
                    )}

                    {getTelUrl(vendor.contactPhone) && (
                      <a
                        href={getTelUrl(vendor.contactPhone)}
                        onClick={() => trackContactLead('call', 'Profile Direct Phone Call')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '12px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1.5px solid #CBD5E1',
                        backgroundColor: '#FFFFFF',
                        color: '#0F172A',
                        fontWeight: 700,
                        fontSize: '14px',
                        textDecoration: 'none',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#94A3B8';
                        e.currentTarget.style.backgroundColor = '#F8FAFC';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#CBD5E1';
                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                      }}
                    >
                      <Phone size={16} color="#2563EB" />
                      <span>Call Vendor</span>
                    </a>
                    )}

                    {!isLoggedIn && !vendor.contactPhone && (
                      <Link
                        href={`/login?redirect=/vendors/${vendor.id}`}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          width: '100%',
                          padding: '12px',
                          borderRadius: 'var(--radius-pill)',
                          border: '1.5px dashed #CBD5E1',
                          backgroundColor: '#F8FAFC',
                          color: '#334155',
                          fontWeight: 700,
                          fontSize: '13.5px',
                          textDecoration: 'none',
                        }}
                      >
                        <Lock size={15} color="#64748B" />
                        <span>Sign in to Call or WhatsApp</span>
                      </Link>
                    )}
                  </div>

                  {/* Direct Availability Notice */}
                  <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '16px', fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    <p>
                      <strong>Peak Season Reminder:</strong> Dates fill up rapidly 60-90 days in advance. Reserve early to lock in current pricing.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  {/* Locked Pricing Header */}
                  <div>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Starting From
                    </span>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '2px' }}>
                      <span style={{ fontSize: '28px', fontWeight: 600, color: '#94A3B8', letterSpacing: '2px' }}>
                        ₹••••••
                      </span>
                      <span style={{ fontSize: '12px', color: '#B45309', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Lock size={12} /> Log in to view
                      </span>
                    </div>
                  </div>

                  {/* Locked Actions - Log in / Sign up CTA */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <Link
                      href={`/login?redirect=/vendors/${vendor.id}`}
                      className="btn-primary"
                      style={{
                        width: '100%',
                        padding: '13px',
                        fontSize: '14.5px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        textDecoration: 'none',
                        boxShadow: '0 4px 14px rgba(114, 47, 55, 0.3)',
                      }}
                    >
                      <Lock size={16} /> Log In to Chat with Vendor
                    </Link>

                    <Link
                      href={`/signup?redirect=/vendors/${vendor.id}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        width: '100%',
                        padding: '12px',
                        borderRadius: 'var(--radius-pill)',
                        border: '1.5px solid #E8E0D5',
                        backgroundColor: '#FFF8F0',
                        color: '#722F37',
                        fontWeight: 700,
                        fontSize: '14px',
                        textDecoration: 'none',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#F5ECE0';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#FFF8F0';
                      }}
                    >
                      <Sparkles size={16} color="#D8C6A2" />
                      <span>Sign Up to Unlock WhatsApp & Call</span>
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* SERVICES / PACKAGES - Big Image Format & Price Only           */}
        {/* ============================================================ */}
        {Array.isArray(vendor.packages) && vendor.packages.filter((p) => p.isLive === true).length > 0 && (
          <div style={{ marginTop: '56px', borderTop: '1px solid var(--border-light)', paddingTop: '40px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                  Sub Services
                </h3>
                <p style={{ fontSize: '14px', color: '#64748B', margin: '4px 0 0 0' }}>
                  Available sub services offered by {vendor.name}
                </p>
              </div>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#722F37', backgroundColor: '#FDF2F4', border: '1px solid #F5D0D6', padding: '5px 14px', borderRadius: '9999px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {vendor.packages.filter((p) => p.isLive === true).length} Sub Service{vendor.packages.filter((p) => p.isLive === true).length > 1 ? 's' : ''}
              </span>
            </div>

            {/* Services Big Format Grid */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '24px',
              }}
            >
              {vendor.packages.filter((p) => p.isLive === true).map((pkg, idx) => {
                const subServiceUrl = `/vendors/${vendor.id}/sub-services/${encodeURIComponent(pkg.id || pkg.name)}`;
                return (
                  <div
                    key={pkg.id || idx}
                    className="vendor-box-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      minWidth: 0,
                      width: '100%',
                    }}
                  >
                    {/* Big Image Container - Clean Image with No Written Words - Clickable to Screen View */}
                    <Link
                      href={subServiceUrl}
                      className="vendor-box-image-container"
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '280px',
                        borderRadius: '20px',
                        overflow: 'hidden',
                        backgroundColor: '#F8F4EE',
                        border: '1px solid #E8E0D5',
                        boxShadow: '0 4px 14px rgba(37, 44, 53, 0.06)',
                        transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                        cursor: 'pointer',
                        display: 'block',
                        textDecoration: 'none',
                      }}
                      title={`Click to view full screen specifications for ${pkg.name}`}
                    >
                      {pkg.video ? (
                        <video
                          src={pkg.video}
                          controls
                          playsInline
                          preload="metadata"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            backgroundColor: '#000000',
                          }}
                        />
                      ) : (
                        <img
                          src={pkg.image || (pkg.images && pkg.images[0]) || vendor.coverImage}
                          alt={pkg.name}
                          className="vendor-box-img"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                            transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                          }}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              vendor.coverImage ||
                              'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=600&q=80';
                          }}
                        />
                      )}

                      {/* Screen View Hover Badge Cue */}
                      <div
                        className="subservice-screen-view-cue"
                        style={{
                          position: 'absolute',
                          bottom: '12px',
                          right: '12px',
                          backgroundColor: 'rgba(15, 23, 42, 0.82)',
                          backdropFilter: 'blur(6px)',
                          color: '#FFFFFF',
                          padding: '5px 12px',
                          borderRadius: '9999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          border: '1px solid rgba(255, 255, 255, 0.25)',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                          pointerEvents: 'none',
                          transition: 'all 0.2s ease',
                        }}
                      >
                        <Maximize2 size={12} color="#D8C6A2" />
                        <span>Screen View</span>
                      </div>
                    </Link>

                    {/* Below the Image: Title & Price Only */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        padding: '4px 2px 0 2px',
                      }}
                    >
                      <Link
                        href={subServiceUrl}
                        style={{
                          textDecoration: 'none',
                          color: '#1E293B',
                        }}
                      >
                        <h4
                          style={{
                            fontSize: '17.5px',
                            fontWeight: 600,
                            color: 'inherit',
                            margin: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            transition: 'color 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = '#722F37')}
                          onMouseLeave={(e) => (e.currentTarget.style.color = '#1E293B')}
                        >
                          {pkg.name}
                        </h4>
                      </Link>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        {/* Price - Only visible after login */}
                        {isLoggedIn ? (
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                            <span
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 600,
                                color: '#64748B',
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                              }}
                            >
                              Price
                            </span>
                            <span
                              style={{
                                fontSize: '21px',
                                fontWeight: 600,
                                color: '#059669',
                              }}
                            >
                              ₹{Number(pkg.price || 0).toLocaleString()}
                            </span>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                            <span style={{ fontSize: '18px', fontWeight: 600, color: '#94A3B8', letterSpacing: '2px' }}>
                              ₹••••••
                            </span>
                            <span style={{ fontSize: '11px', color: '#B45309', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Lock size={11} /> Log in to view
                            </span>
                          </div>
                        )}

                        {/* Enquiry Button */}
                        {isLoggedIn ? (
                          getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price) ? (
                            <a
                              href={getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price)}
                              onClick={() => trackContactLead('whatsapp', pkg.name)}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '7px 18px',
                                backgroundColor: '#722F37',
                                color: '#FFFFFF',
                                fontSize: '13px',
                                fontWeight: 700,
                                borderRadius: '8px',
                                textDecoration: 'none',
                                boxShadow: '0 2px 8px rgba(114, 47, 55, 0.15)',
                                transition: 'background-color 0.2s ease',
                                flexShrink: 0,
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                            >
                              Enquiry
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={handleStartChat}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '7px 18px',
                                backgroundColor: '#722F37',
                                color: '#FFFFFF',
                                fontSize: '13px',
                                fontWeight: 700,
                                borderRadius: '8px',
                                border: 'none',
                                cursor: 'pointer',
                                boxShadow: '0 2px 8px rgba(114, 47, 55, 0.15)',
                                transition: 'background-color 0.2s ease',
                                flexShrink: 0,
                              }}
                            >
                              Enquiry
                            </button>
                          )
                        ) : (
                          <Link
                            href={`/login?redirect=/vendors/${vendor.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              padding: '7px 18px',
                              backgroundColor: '#722F37',
                              color: '#FFFFFF',
                              fontSize: '13px',
                              fontWeight: 700,
                              borderRadius: '8px',
                              textDecoration: 'none',
                              boxShadow: '0 2px 8px rgba(114, 47, 55, 0.15)',
                              transition: 'background-color 0.2s ease',
                              flexShrink: 0,
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
                            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                          >
                            Enquiry
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

          </div>
        )}

        {/* Similar Vendors Section */}
        {similarVendors.length > 0 && (
          <div style={{ marginTop: '56px', borderTop: '1px solid var(--border-light)', paddingTop: '40px' }}>
            <h3 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '4px' }}>
              Similar {vendor.category} You Might Love
            </h3>
            <p style={{ fontSize: '14px', color: '#64748B', margin: '0 0 24px' }}>
              Explore Top Rated Vendors Near You
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '24px' }}>
              {similarVendors.map((sim) => (
                <VendorCard key={sim.id} vendor={sim} />
              ))}
            </div>
          </div>
        )}

        {/* FAQs Accordion - Positioned after Similar Services */}
        {vendor.faqs && vendor.faqs.length > 0 && (
          <div style={{ marginTop: '56px', borderTop: '1px solid var(--border-light)', paddingTop: '40px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 600, marginBottom: '20px' }}>Frequently Asked Questions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(vendor.faqs || []).map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    style={{
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-light)',
                      overflow: 'hidden',
                      backgroundColor: '#FFF',
                    }}
                  >
                    <button
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      style={{
                        width: '100%',
                        padding: '18px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        textAlign: 'left',
                        fontWeight: 700,
                        fontSize: '15.5px',
                        backgroundColor: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{faq.question}</span>
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                    {isOpen && (
                      <div style={{ padding: '0 20px 20px 20px', fontSize: '14.5px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Customer Reviews Section - Positioned after Similar Services */}
        {isLoggedIn && (
          <div style={{ marginTop: '56px', borderTop: '1px solid var(--border-light)', paddingTop: '40px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h2 style={{ fontSize: '24px', fontWeight: 600, margin: 0 }}>Verified Customer Reviews</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                  <Star size={18} fill="#F59E0B" color="#F59E0B" />
                  <span style={{ fontSize: '18px', fontWeight: 600 }}>
                    {Number(vendor.rating || 0) > 0 ? Number(vendor.rating).toFixed(1) : 'New'}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>based on {vendor.reviewCount || 0} celebrations</span>
                </div>
              </div>

              <Link
                href={`/reviews?vendorId=${vendor.id}`}
                className="btn-outline"
                style={{ padding: '8px 18px', fontSize: '13.5px' }}
              >
                Write a Review
              </Link>
            </div>

            {/* Dimensional Rating Bars (computed dynamically from submitted reviews) */}
            {reviews.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '16px',
                  padding: '20px 24px',
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: 'var(--bg-subtle)',
                  marginBottom: '28px',
                }}
              >
                {[
                  { name: 'Quality of Service', key: 'quality' as const },
                  { name: 'Communication', key: 'communication' as const },
                  { name: 'Value for Money', key: 'value' as const },
                  { name: 'Punctuality', key: 'punctuality' as const },
                  { name: 'Professionalism', key: 'professionalism' as const },
                ].map((dim, i) => {
                  const vals = reviews
                    .map((r) => Number(r.ratings?.[dim.key] ?? r.rating ?? 0))
                    .filter((v) => v > 0);
                  const avg = vals.length > 0 ? vals.reduce((sum, v) => sum + v, 0) / vals.length : 0;
                  const pct = Math.min(100, Math.max(0, (avg / 5) * 100));
                  return (
                    <div key={i}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '4px' }}>
                        <span>{dim.name}</span>
                        <span>{avg > 0 ? avg.toFixed(1) : '0.0'}</span>
                      </div>
                      <div style={{ height: '6px', borderRadius: '3px', backgroundColor: '#E5E7EB', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: 'var(--brand-primary)', borderRadius: '3px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Individual Review Cards */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  style={{
                    padding: '20px 24px',
                    borderRadius: 'var(--radius-lg)',
                    backgroundColor: '#FFF',
                    border: '1px solid var(--border-light)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={rev.customerAvatar}
                        alt={rev.customerName}
                        style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                      <div>
                        <h5 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>{rev.customerName}</h5>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {rev.eventType} • {rev.eventDate}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          fill={i < Math.round(Number(rev.rating || 0)) ? '#F59E0B' : 'none'}
                          color={i < Math.round(Number(rev.rating || 0)) ? '#F59E0B' : '#CBD5E1'}
                        />
                      ))}
                    </div>
                  </div>

                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '12px' }}>
                    &ldquo;{rev.comment}&rdquo;
                  </p>

                  {rev.photos && rev.photos.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {rev.photos.map((p, idx) => (
                        <img
                          key={idx}
                          src={p}
                          alt="review photo"
                          style={{ width: '60px', height: '60px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
