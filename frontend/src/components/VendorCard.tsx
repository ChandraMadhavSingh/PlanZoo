'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Star, MapPin, CheckCircle, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { Vendor } from '@/lib/types';
import { api } from '@/lib/api';
import { useLanguage } from '@/lib/language';
import { useAuth } from '@/lib/auth';

interface VendorCardProps {
  vendor: Vendor;
}

export default function VendorCard({ vendor }: VendorCardProps) {
  const { t } = useLanguage();
  const { isLoggedIn } = useAuth();
  const [currentImgIdx, setCurrentImgIdx] = useState(0);

  const images = vendor.images && vendor.images.length > 0 ? vendor.images : [vendor.coverImage];

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIdx((prev) => (prev + 1) % images.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImgIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div
      className="card-hover"
      style={{
        backgroundColor: '#FFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border-light)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* Media Container */}
      <div style={{ position: 'relative', width: '100%', height: '240px', backgroundColor: '#E5E7EB', overflow: 'hidden' }}>
        <img
          src={images[currentImgIdx] || vendor.coverImage}
          alt={vendor.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.4s ease' }}
        />




        {/* Image Slider Controls */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              style={{
                position: 'absolute',
                top: '50%',
                left: '8px',
                transform: 'translateY(-50%)',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#111827',
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={nextImage}
              style={{
                position: 'absolute',
                top: '50%',
                right: '8px',
                transform: 'translateY(-50%)',
                width: '28px',
                height: '28px',
                borderRadius: '50%',
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#111827',
              }}
            >
              <ChevronRight size={16} />
            </button>
            {/* Dots */}
            <div
              style={{
                position: 'absolute',
                bottom: '8px',
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: '4px',
              }}
            >
              {images.map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: currentImgIdx === i ? '12px' : '6px',
                    height: '6px',
                    borderRadius: '3px',
                    backgroundColor: currentImgIdx === i ? '#FFF' : 'rgba(255,255,255,0.6)',
                    transition: 'all 0.2s',
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card Content */}
      <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', flex: 1, gap: '10px' }}>
        
        {/* Category & Rating Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              textTransform: 'uppercase',
              color: 'var(--brand-primary)',
              letterSpacing: '0.04em',
            }}
          >
            {vendor.subcategory || vendor.category}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '13px', fontWeight: 700 }}>
            <Star size={15} fill="#F59E0B" color="#F59E0B" />
            <span>{Number(vendor.rating || 0) > 0 ? Number(vendor.rating).toFixed(1) : 'New'}</span>
            <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: '12px' }}>
              ({vendor.reviewCount || 0})
            </span>
          </div>
        </div>

        {/* Vendor Title */}
        <Link href={`/vendors/${vendor.id}`}>
          <h3
            style={{
              fontSize: '17px',
              fontWeight: 700,
              lineHeight: 1.3,
              color: 'var(--text-primary)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {vendor.name}
          </h3>
        </Link>

        {/* Main Service Subheading */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', marginTop: '-4px' }}>
          <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#1E293B', letterSpacing: '0.05em' }}>
            {t('Main Service', 'Main Service')}:
          </span>
          <span style={{ fontWeight: 800, color: '#722F37' }}>
            {t(vendor.category, vendor.category)}
          </span>
        </div>

        {/* Location & Distance */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', fontSize: '13px' }}>
          <MapPin size={14} color="#6B7280" />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {[vendor.location?.area, vendor.location?.city].filter(Boolean).join(', ') || 'Location not specified'}
          </span>
          {vendor.location?.distance && (
            <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>• {vendor.location.distance}</span>
          )}
        </div>

        {/* Divider */}
        <div style={{ height: '1px', backgroundColor: 'var(--border-light)', margin: '4px 0' }} />

        {/* Price & Action Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
          <div>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>{t('Starts at', 'Starts at')}</span>
            {isLoggedIn ? (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '3px' }}>
                <span suppressHydrationWarning style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
                  ₹{(vendor.startingPrice || 0).toLocaleString('en-IN')}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>/{vendor.priceUnit || 'event'}</span>
              </div>
            ) : (
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                <span style={{ fontSize: '16px', fontWeight: 800, color: '#94A3B8', letterSpacing: '1.5px' }}>
                  ₹••••••
                </span>
                <span style={{ fontSize: '10.5px', color: '#B45309', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                  <Lock size={10} /> {t('Log in to view', 'Log in to view')}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Link
              href={`/vendors/${vendor.id}`}
              className="btn-primary"
              style={{ padding: '8px 16px', fontSize: '12px', borderRadius: 'var(--radius-pill)' }}
            >
              {t('View Details', 'View Portfolio')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
