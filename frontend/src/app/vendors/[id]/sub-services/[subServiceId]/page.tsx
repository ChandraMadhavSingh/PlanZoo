'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Phone,
  MessageSquare,
  Sparkles,
  Star,
  MapPin,
  ShieldCheck,
  Lock,
  Play,
  Video,
  Image as ImageIcon,
  Info,
  Calendar,
  ChevronRight,
  Clock,
  ExternalLink,
  Check,
  Maximize2,
  X,
  Layers,
  EyeOff,
} from 'lucide-react';
import { api } from '@/lib/api';
import { safeDecodeURIComponent } from '@/lib/safe-browser';
import { Vendor, VendorPackage } from '@/lib/types';
import { useAuth } from '@/lib/auth';

export default function SubServiceScreenViewPage() {
  const params = useParams();
  const router = useRouter();
  const vendorId = params.id as string;
  const subServiceId = params.subServiceId as string;
  const { isLoggedIn, isLoading: authLoading, user } = useAuth();

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [isFullscreenModalOpen, setIsFullscreenModalOpen] = useState(false);

  useEffect(() => {
    if (!vendorId) return;
    setLoading(true);

    api
      .getVendorById(vendorId)
      .then((v) => {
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

          const safeVendor: Vendor = {
            ...v,
            images: safeParseArray(v.images),
            services: safeParseArray(v.services),
            packages: safeParseArray(v.packages),
            amenities: safeParseArray(v.amenities),
            policies: safeParseArray(v.policies),
            faqs: safeParseArray(v.faqs),
          };

          setVendor(safeVendor);
        } else {
          setVendor(null);
        }
      })
      .catch((err) => {
        console.error('Failed to load vendor:', err);
        setVendor(null);
      })
      .finally(() => setLoading(false));
  }, [vendorId]);

  // Find the selected Sub Service package
  const pkg = useMemo<VendorPackage | null>(() => {
    if (!vendor || !Array.isArray(vendor.packages) || vendor.packages.length === 0) return null;
    const decoded = safeDecodeURIComponent(subServiceId || '').trim();

    // 1. Match by exact package ID
    const byId = vendor.packages.find((p) => p.id === decoded || p.id === subServiceId);
    if (byId) return byId;

    // 2. Match by exact name or slug
    const byName = vendor.packages.find(
      (p) =>
        p.name.trim().toLowerCase() === decoded.toLowerCase() ||
        encodeURIComponent(p.name.trim().toLowerCase()) === decoded.toLowerCase()
    );
    if (byName) return byName;

    // 3. Match by index (e.g. "pkg-0", "tier-1", "0", "1")
    const num = parseInt(decoded.replace(/[^0-9]/g, ''), 10);
    if (!isNaN(num) && vendor.packages[num]) {
      return vendor.packages[num];
    }

    // Default to the first package if no specific match found
    return vendor.packages[0];
  }, [vendor, subServiceId]);

  // Collect all photos and videos for this sub service
  const subServiceMediaList = useMemo(() => {
    if (!pkg) return [];
    const list: Array<{ type: 'image' | 'video'; url: string; name?: string }> = [];

    // Media array if populated in vendor portal
    if (Array.isArray(pkg.media) && pkg.media.length > 0) {
      pkg.media.forEach((m) => {
        if (m && m.url) list.push(m);
      });
    }

    // Sub service video
    if (pkg.video && !list.some((m) => m.url === pkg.video)) {
      list.push({ type: 'video', url: pkg.video, name: `${pkg.name} Demo Video` });
    }

    // Sub service images list
    if (Array.isArray(pkg.images)) {
      pkg.images.forEach((imgUrl) => {
        if (imgUrl && !list.some((m) => m.url === imgUrl)) {
          list.push({ type: 'image', url: imgUrl, name: pkg.name });
        }
      });
    }

    // Sub service single image
    if (pkg.image && !list.some((m) => m.url === pkg.image)) {
      list.unshift({ type: 'image', url: pkg.image, name: pkg.name });
    }

    // Fallback to vendor cover image or images if package has no media of its own
    if (list.length === 0 && vendor) {
      const fallbackCover =
        vendor.coverImage ||
        (Array.isArray(vendor.images) && vendor.images[0]) ||
        'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80';
      list.push({ type: 'image', url: fallbackCover, name: pkg.name });
    }

    return list;
  }, [pkg, vendor]);

  const activeMedia = subServiceMediaList[activeMediaIdx] || subServiceMediaList[0];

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

  const getWhatsAppUrl = (vendorName?: string, phone?: string, pkgName?: string, price?: number) => {
    const num = getCleanPhone(phone);
    if (!num) return '';
    const msg = encodeURIComponent(
      `Hi ${vendorName || 'there'}, I saw your '${pkgName || 'Sub Service'}' package (₹${Number(
        price || 0
      ).toLocaleString()}) on PlanZoo and would like to inquire about date availability and booking details.`
    );
    return `https://wa.me/${num}?text=${msg}`;
  };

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
      subserviceId: pkg?.id,
      subserviceName: subserviceName || pkg?.name || (type === 'chat' ? 'Portal Chat Inquiry' : type === 'whatsapp' ? 'WhatsApp Chat' : 'Phone Call'),
    }).catch(() => {});
  };

  const handleStartChat = async () => {
    if (!isLoggedIn) {
      router.push(`/login?redirect=/vendors/${vendorId}/sub-services/${subServiceId}`);
      return;
    }
    if (!vendor) return;
    trackContactLead('chat', pkg?.name || 'Sub-Service Inquiry');
    await api.connectWithVendor(vendor.id);
    router.push('/messages');
  };

  if (loading || authLoading) {
    return (
      <div className="container" style={{ padding: '60px 20px', minHeight: '80vh' }}>
        <div style={{ height: '40px', width: '220px', marginBottom: '24px' }} className="skeleton" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px' }}>
          <div style={{ height: '520px', borderRadius: '24px' }} className="skeleton" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ height: '50px', width: '80%' }} className="skeleton" />
            <div style={{ height: '80px', width: '100%' }} className="skeleton" />
            <div style={{ height: '140px', width: '100%' }} className="skeleton" />
            <div style={{ height: '60px', width: '60%' }} className="skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (!vendor || !pkg) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '100px 20px', minHeight: '75vh' }}>
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: '#FDF2F4',
            color: '#722F37',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto',
          }}
        >
          <Info size={32} />
        </div>
        <h2 style={{ fontSize: '26px', fontWeight: 600, color: '#1E293B', marginBottom: '12px' }}>
          Sub Service Details Not Found
        </h2>
        <p style={{ color: '#64748B', fontSize: '15px', maxWidth: '480px', margin: '0 auto 28px auto' }}>
          The requested sub service package tier could not be located or may have been modified by the vendor.
        </p>
        <Link
          href={vendor ? `/vendors/${vendor.id}` : '/explore'}
          className="btn-primary"
          style={{ padding: '12px 28px', textDecoration: 'none' }}
        >
          {vendor ? `Return to ${vendor.name}` : 'Explore Vendors'}
        </Link>
      </div>
    );
  }

  if (vendor.isLive === false || pkg.isLive === false) {
    return (
      <div className="container" style={{ textAlign: 'center', padding: '100px 20px', minHeight: '75vh' }}>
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
        <h2 style={{ fontSize: '26px', fontWeight: 600, color: '#1E293B', marginBottom: '12px' }}>
          This Subservice is Currently Off Live
        </h2>
        <p style={{ color: '#64748B', fontSize: '15px', maxWidth: '480px', margin: '0 auto 28px auto', lineHeight: 1.6 }}>
          The vendor has temporarily set this service to Off Live. It is currently not accepting bookings or inquiries on the PlanZoo user portal.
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

  // Other sub services by this vendor
  const otherPackages = (vendor.packages || []).filter((p) => (p.id || p.name) !== (pkg.id || pkg.name) && p.isLive === true);

  return (
    <div style={{ backgroundColor: '#FAF9F6', minHeight: '100vh', paddingBottom: '90px' }}>

      {/* Screen View Top Navigation Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E8E0D5',
          position: 'sticky',
          top: 0,
          zIndex: 40,
          boxShadow: '0 2px 10px rgba(37, 44, 53, 0.03)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '14px',
            paddingBottom: '14px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Back button */}
          <Link
            href={`/vendors/${vendor.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '7px 14px',
              borderRadius: '9999px',
              backgroundColor: '#F8F4EE',
              border: '1px solid #E8E0D5',
              color: '#722F37',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#F1EAE0';
              e.currentTarget.style.borderColor = '#D8C6A2';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#F8F4EE';
              e.currentTarget.style.borderColor = '#E8E0D5';
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to {vendor.name}</span>
          </Link>

          {/* Breadcrumbs */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12.5px',
              color: '#64748B',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            <Link href="/" style={{ color: '#64748B', textDecoration: 'none' }}>
              Home
            </Link>
            <span>/</span>
            <Link href={`/explore?category=${encodeURIComponent(vendor.category)}`} style={{ color: '#64748B', textDecoration: 'none' }}>
              {vendor.category}
            </Link>
            <span>/</span>
            <Link href={`/vendors/${vendor.id}`} style={{ color: '#64748B', textDecoration: 'none' }}>
              {vendor.name}
            </Link>
            <span>/</span>
            <span style={{ color: '#1E293B', fontWeight: 700 }}>{pkg.name}</span>
          </div>


        </div>
      </div>

      {/* Main Screen View Canvas */}
      <div className="container" style={{ paddingTop: '32px' }}>
        {/* Screen View Banner Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '28px',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  backgroundColor: '#FDF2F4',
                  color: '#722F37',
                  border: '1px solid #F5D0D6',
                  padding: '4px 12px',
                  borderRadius: '9999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <strong>Sub Category</strong>
              </span>

              {pkg.popular && (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    backgroundColor: '#FEF3C7',
                    color: '#B45309',
                    border: '1px solid #FDE68A',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  ⭐ Popular Tier
                </span>
              )}

              <span
                style={{
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: '#065F46',
                  backgroundColor: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <ShieldCheck size={12} /> Verified Vendor Deliverable
              </span>
            </div>

            <h1
              style={{
                fontSize: '32px',
                fontWeight: 600,
                color: '#1E293B',
                margin: 0,
                letterSpacing: '-0.02em',
                lineHeight: 1.2,
              }}
            >
              {pkg.name}
            </h1>
          </div>

          {/* Quick Price Pill on Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              backgroundColor: '#FFFFFF',
              border: '1.5px solid #E8E0D5',
              padding: '10px 18px',
              borderRadius: '16px',
              boxShadow: '0 4px 12px rgba(37, 44, 53, 0.04)',
            }}
          >
            <div>
              <span style={{ fontSize: '11px', color: '#64748B', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block' }}>
                Service Price
              </span>
              {isLoggedIn ? (
                <span style={{ fontSize: '24px', fontWeight: 600, color: '#059669' }}>
                  ₹{Number(pkg.price || 0).toLocaleString()}
                </span>
              ) : (
                <span style={{ fontSize: '18px', fontWeight: 600, color: '#94A3B8', letterSpacing: '2px' }}>
                  ₹••••••
                </span>
              )}
            </div>

            {/* Quick Action Button */}
            {isLoggedIn ? (
              getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price) ? (
                <a
                  href={getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackContactLead('whatsapp', pkg.name)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    borderRadius: '8px',
                    textDecoration: 'none',
                    boxShadow: '0 2px 8px rgba(114, 47, 55, 0.2)',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                >
                  Instant Enquiry
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleStartChat}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(114, 47, 55, 0.2)',
                  }}
                >
                  Instant Enquiry
                </button>
              )
            ) : (
              <Link
                href={`/login?redirect=/vendors/${vendor.id}/sub-services/${encodeURIComponent(pkg.id || pkg.name)}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  borderRadius: '8px',
                  textDecoration: 'none',
                }}
              >
                <Lock size={13} /> Unlock
              </Link>
            )}
          </div>
        </div>

        {/* 2-Column Screen View Layout: Media Showcase (Left) + Mandatory Description & Details (Right) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
              gap: '36px',
              alignItems: 'start',
            }}
          >
            {/* ============================================================ */}
            {/* LEFT: HIGH RESOLUTION SHOWCASE & MEDIA GALLERY              */}
            {/* ============================================================ */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Main Stage Image / Video Box */}
              <div
                className="subservice-media-stage"
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '460px',
                borderRadius: '24px',
                overflow: 'hidden',
                backgroundColor: '#0F172A',
                border: '1.5px solid #E8E0D5',
                boxShadow: '0 12px 36px rgba(37, 44, 53, 0.1)',
              }}
            >
              {activeMedia?.type === 'video' ? (
                <video
                  src={activeMedia.url}
                  controls
                  autoPlay={false}
                  playsInline
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    backgroundColor: '#000000',
                  }}
                />
              ) : (
                <img
                  src={activeMedia?.url || vendor.coverImage}
                  alt={pkg.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      vendor.coverImage ||
                      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80';
                  }}
                />
              )}


            </div>

            {/* Thumbnail selector strip if multiple media uploaded */}
            {subServiceMediaList.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  overflowX: 'auto',
                  paddingBottom: '6px',
                }}
              >
                {subServiceMediaList.map((media, idx) => {
                  const isActive = idx === activeMediaIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveMediaIdx(idx)}
                      style={{
                        position: 'relative',
                        width: '84px',
                        height: '84px',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        border: isActive ? '3px solid #722F37' : '1.5px solid #E2E8F0',
                        backgroundColor: '#0F172A',
                        cursor: 'pointer',
                        padding: 0,
                        flexShrink: 0,
                        transition: 'all 0.2s ease',
                        boxShadow: isActive ? '0 4px 14px rgba(114, 47, 55, 0.25)' : 'none',
                        transform: isActive ? 'scale(1.02)' : 'scale(1)',
                      }}
                    >
                      {media.type === 'video' ? (
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFFFFF',
                            backgroundColor: '#252C35',
                          }}
                        >
                          <Video size={22} color="#A78BFA" />
                          <span style={{ fontSize: '9px', fontWeight: 700, marginTop: '2px', color: '#E8E0D5' }}>
                            VIDEO
                          </span>
                        </div>
                      ) : (
                        <img
                          src={media.url}
                          alt={`Thumbnail ${idx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Vendor Credentials Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '20px',
                border: '1.5px solid #E8E0D5',
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 4px 16px rgba(37, 44, 53, 0.04)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Offered Exclusively By
                </span>
                <Link
                  href={`/vendors/${vendor.id}`}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: '#722F37',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  View Profile <ChevronRight size={14} />
                </Link>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <img
                  src={vendor.logo || vendor.coverImage}
                  alt={vendor.name}
                  style={{
                    width: '58px',
                    height: '58px',
                    borderRadius: '14px',
                    objectFit: 'cover',
                    border: '1.5px solid #E8E0D5',
                  }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h4 style={{ fontSize: '17px', fontWeight: 600, color: '#1E293B', margin: '0 0 3px 0' }}>
                    {vendor.name}
                  </h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '13px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#B45309', fontWeight: 700 }}>
                      <Star size={14} fill="#F59E0B" color="#F59E0B" /> {Number(vendor.rating || 0) > 0 ? Number(vendor.rating).toFixed(1) : 'New'} ({vendor.reviewCount || 0} reviews)
                    </span>
                    <span style={{ color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <MapPin size={13} /> {[vendor.location?.area, vendor.location?.city].filter(Boolean).join(', ') || 'Location not specified'}
                    </span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid #F1EAE0',
                  paddingTop: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '12.5px',
                  color: '#475569',
                }}
              >
                <ShieldCheck size={16} color="#059669" />
                <span>
                  <strong>PlanZoo Verified Vendor:</strong> Identity, portfolio credentials, and bank account verified.
                </span>
              </div>
            </div>
          </div>

          {/* ============================================================ */}
          {/* RIGHT: MANDATORY DESCRIPTION & SERVICE SPECIFICATIONS       */}
          {/* ============================================================ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* 1. MANDATORY DESCRIPTION PUT BY VENDOR FROM VENDOR PORTAL */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                border: '1.5px solid #E8E0D5',
                padding: '28px',
                boxShadow: '0 6px 20px rgba(37, 44, 53, 0.05)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: '#FDF2F4',
                    color: '#722F37',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Sparkles size={18} />
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                  Service Description &amp; Scope
                </h3>
              </div>

              {/* Description Body Box */}
              <div
                style={{
                  backgroundColor: '#FFFDF9',
                  border: '1.5px solid #F1EAE0',
                  borderLeft: '4px solid #722F37',
                  borderRadius: '12px',
                  padding: '18px 20px',
                }}
              >
                <p
                  style={{
                    fontSize: '15.5px',
                    lineHeight: 1.65,
                    color: '#252C35',
                    margin: 0,
                    fontWeight: 500,
                    whiteSpace: 'pre-line',
                  }}
                >
                  {pkg.description ||
                    'Comprehensive sub service package customized for specific client requirements with premium deliverables, certified specialists, and complete on-ground support.'}
                </p>
              </div>
            </div>

            {/* 2. KEY INCLUSIONS & DELIVERABLES */}
            {Array.isArray(pkg.features) && pkg.features.length > 0 && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '24px',
                  border: '1.5px solid #E8E0D5',
                  padding: '28px',
                  boxShadow: '0 6px 20px rgba(37, 44, 53, 0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: '#ECFDF5',
                      color: '#065F46',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <CheckCircle2 size={18} color="#059669" />
                  </div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                    Key Inclusions &amp; Deliverables
                  </h3>
                </div>

                {/* Features List */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '12px' }}>
                  {pkg.features.map((feat, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '10px',
                        backgroundColor: '#F8FAF9',
                        border: '1px solid #E2E8F0',
                        borderRadius: '12px',
                        padding: '12px 14px',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#10B981';
                        e.currentTarget.style.backgroundColor = '#F0FDF4';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#E2E8F0';
                        e.currentTarget.style.backgroundColor = '#F8FAF9';
                      }}
                    >
                      <div
                        style={{
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          backgroundColor: '#D1FAE5',
                          color: '#059669',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '1px',
                        }}
                      >
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1E293B', lineHeight: 1.4 }}>
                        {feat}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. PRICING & BOOKING ACTION BOX */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                border: '1.5px solid #E8E0D5',
                padding: '28px',
                boxShadow: '0 8px 24px rgba(114, 47, 55, 0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '20px',
              }}
            >
              {/* Pricing Display */}
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Package Investment
                  </span>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '2px' }}>
                    {isLoggedIn ? (
                      <>
                        <span style={{ fontSize: '34px', fontWeight: 600, color: '#059669' }}>
                          ₹{Number(pkg.price || 0).toLocaleString()}
                        </span>
                        <span style={{ fontSize: '13px', color: '#64748B', fontWeight: 600 }}>
                          all-inclusive base package
                        </span>
                      </>
                    ) : (
                      <>
                        <span style={{ fontSize: '28px', fontWeight: 600, color: '#94A3B8', letterSpacing: '2px' }}>
                          ₹••••••
                        </span>
                        <span style={{ fontSize: '12.5px', color: '#B45309', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Lock size={12} /> Log in to view pricing
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              {isLoggedIn ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {/* WhatsApp Primary Button */}
                  {getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price) && (
                    <a
                      href={getWhatsAppUrl(vendor.name, vendor.contactPhone, pkg.name, pkg.price)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => trackContactLead('whatsapp', pkg.name)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        width: '100%',
                        padding: '14px',
                        borderRadius: '14px',
                        backgroundColor: '#25D366',
                        color: '#FFFFFF',
                        fontWeight: 600,
                        fontSize: '15px',
                        textDecoration: 'none',
                        boxShadow: '0 4px 16px rgba(37, 211, 102, 0.35)',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#20BA5C')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#25D366')}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.978-.276-.1-.476-.15-.676.15-.2.301-.776.978-.952 1.179-.175.201-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.894-.798-1.498-1.784-1.674-2.085-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.501.101-.2.05-.376-.025-.526-.075-.15-.677-1.631-.927-2.234-.244-.587-.492-.507-.676-.516-.175-.008-.376-.01-.577-.01-.201 0-.527.075-.803.376s-1.053 1.028-1.053 2.508 1.078 2.91 1.229 3.111c.15.201 2.121 3.24 5.138 4.544.718.311 1.278.497 1.715.636.721.23 1.378.197 1.897.12.578-.087 1.78-.727 2.031-1.43.251-.703.251-1.305.176-1.43-.076-.126-.276-.201-.577-.352z" />
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.05 21.95l4.908-1.34A9.953 9.953 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.2a8.163 8.163 0 01-4.228-1.177l-.303-.18-2.91.795.795-2.836-.197-.314A8.164 8.164 0 1112 20.2z"
                        />
                      </svg>
                      <span>Enquire &amp; Reserve via WhatsApp</span>
                    </a>
                  )}

                  {/* Dual Secondary Actions: Call & Chat */}
                  <div style={{ display: 'grid', gridTemplateColumns: getTelUrl(vendor.contactPhone) ? '1fr 1fr' : '1fr', gap: '10px' }}>
                    {getTelUrl(vendor.contactPhone) && (
                      <a
                        href={getTelUrl(vendor.contactPhone)}
                        onClick={() => trackContactLead('call', pkg.name)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          padding: '12px',
                          borderRadius: '12px',
                          border: '1.5px solid #CBD5E1',
                          backgroundColor: '#FFFFFF',
                          color: '#0F172A',
                          fontWeight: 700,
                          fontSize: '13.5px',
                          textDecoration: 'none',
                          transition: 'all 0.15s ease',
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
                        <Phone size={15} color="#2563EB" />
                        <span>Call Vendor</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={handleStartChat}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '12px',
                        borderRadius: '12px',
                        border: '1.5px solid #E8E0D5',
                        backgroundColor: '#F8F4EE',
                        color: '#722F37',
                        fontWeight: 700,
                        fontSize: '13.5px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#F1EAE0';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = '#F8F4EE';
                      }}
                    >
                      <MessageSquare size={15} color="#722F37" />
                      <span>PlanZoo Chat</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <Link
                    href={`/login?redirect=/vendors/${vendor.id}/sub-services/${encodeURIComponent(pkg.id || pkg.name)}`}
                    className="btn-primary"
                    style={{
                      width: '100%',
                      padding: '14px',
                      fontSize: '15px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      textDecoration: 'none',
                      borderRadius: '14px',
                    }}
                  >
                    <Lock size={16} /> Log In to Unlock Price &amp; Contact
                  </Link>

                  <Link
                    href={`/signup?redirect=/vendors/${vendor.id}/sub-services/${encodeURIComponent(pkg.id || pkg.name)}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      width: '100%',
                      padding: '12px',
                      borderRadius: '14px',
                      border: '1.5px solid #E8E0D5',
                      backgroundColor: '#FFF8F0',
                      color: '#722F37',
                      fontWeight: 700,
                      fontSize: '13.5px',
                      textDecoration: 'none',
                    }}
                  >
                    <Sparkles size={15} color="#D8C6A2" />
                    <span>Create Free Account in 30 Seconds</span>
                  </Link>
                </div>
              )}
            </div>

            {/* 4. VENDOR POLICIES & TERMS */}
            {Array.isArray(vendor.policies) && vendor.policies.length > 0 && (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '24px',
                  border: '1.5px solid #E8E0D5',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={16} color="#722F37" />
                  <h4 style={{ fontSize: '15.5px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                    Booking Policies &amp; Reschedule Terms
                  </h4>
                </div>
                <ul style={{ margin: 0, paddingLeft: '20px', color: '#475569', fontSize: '13px', lineHeight: 1.6 }}>
                  {vendor.policies.map((pol, idx) => (
                    <li key={idx} style={{ marginBottom: '4px' }}>
                      {pol}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================ */}
        {/* OTHER SUB SERVICES OFFERED BY THIS VENDOR                     */}
        {/* ============================================================ */}
        {otherPackages.length > 0 && (
          <div style={{ marginTop: '64px', borderTop: '1px solid #E8E0D5', paddingTop: '48px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontSize: '24px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                  Other Sub Services by {vendor.name}
                </h3>
                <p style={{ fontSize: '14px', color: '#64748B', margin: '4px 0 0 0' }}>
                  Explore alternative package tiers and specialized deliverables
                </p>
              </div>
              <Link
                href={`/vendors/${vendor.id}`}
                style={{
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#722F37',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                View All {vendor.packages.length} Sub Services <ChevronRight size={15} />
              </Link>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '24px',
              }}
            >
              {otherPackages.map((otherPkg, idx) => {
                const otherTargetUrl = `/vendors/${vendor.id}/sub-services/${encodeURIComponent(
                  otherPkg.id || otherPkg.name
                )}`;
                const otherImg =
                  otherPkg.image || (otherPkg.images && otherPkg.images[0]) || vendor.coverImage;

                return (
                  <div
                    key={otherPkg.id || idx}
                    className="vendor-box-card"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '20px',
                      padding: '12px',
                      border: '1px solid #E8E0D5',
                      boxShadow: '0 4px 14px rgba(37, 44, 53, 0.04)',
                    }}
                  >
                    <Link
                      href={otherTargetUrl}
                      style={{
                        position: 'relative',
                        width: '100%',
                        height: '200px',
                        borderRadius: '14px',
                        overflow: 'hidden',
                        backgroundColor: '#F8F4EE',
                        display: 'block',
                      }}
                    >
                      <img
                        src={otherImg}
                        alt={otherPkg.name}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                          transition: 'transform 0.3s ease',
                        }}
                      />
                    </Link>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', padding: '4px' }}>
                      <Link
                        href={otherTargetUrl}
                        style={{
                          fontSize: '16px',
                          fontWeight: 600,
                          color: '#1E293B',
                          textDecoration: 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {otherPkg.name}
                      </Link>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        {isLoggedIn ? (
                          <span style={{ fontSize: '18px', fontWeight: 600, color: '#059669' }}>
                            ₹{Number(otherPkg.price || 0).toLocaleString()}
                          </span>
                        ) : (
                          <span style={{ fontSize: '14px', fontWeight: 700, color: '#94A3B8' }}>
                            ₹••••••
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Photo Lightbox Modal */}
      {isFullscreenModalOpen && (
        <div
          onClick={() => setIsFullscreenModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.92)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backdropFilter: 'blur(10px)',
          }}
        >
          <button
            type="button"
            onClick={() => setIsFullscreenModalOpen(false)}
            style={{
              position: 'absolute',
              top: '20px',
              right: '20px',
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.2)',
              color: '#FFFFFF',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={24} />
          </button>

          <img
            src={activeMedia?.url || vendor.coverImage}
            alt={pkg.name}
            style={{
              maxWidth: '92vw',
              maxHeight: '90vh',
              objectFit: 'contain',
              borderRadius: '12px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
            }}
          />
        </div>
      )}
    </div>
  );
}
