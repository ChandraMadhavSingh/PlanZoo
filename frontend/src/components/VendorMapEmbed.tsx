'use client';

import React, { useState } from 'react';
import { MapPin, Navigation, ExternalLink, Copy, Check, Compass, ShieldCheck } from 'lucide-react';
import { Vendor } from '@/lib/types';

export interface VendorMapEmbedProps {
  vendor: Partial<Vendor> | any;
  isAdminView?: boolean;
  title?: string;
  subtitle?: string;
  height?: number | string;
  style?: React.CSSProperties;
}

export default function VendorMapEmbed({
  vendor,
  isAdminView = false,
  title,
  subtitle,
  height = 240,
  style,
}: VendorMapEmbedProps) {
  const [copied, setCopied] = useState(false);

  // Extract location fields with fallbacks
  const lat = vendor.latitude ?? vendor.location?.latitude ?? null;
  const lng = vendor.longitude ?? vendor.location?.longitude ?? null;
  const rawUrl = vendor.googleMapsUrl || vendor.google_maps_url || vendor.location?.googleMapsUrl || '';
  const street = vendor.mapAddress || vendor.map_address || vendor.location?.mapAddress || '';
  const area = vendor.location?.area || vendor.area || '';
  const city = vendor.location?.city || vendor.city || 'India';
  const pincode = vendor.location?.pincode || vendor.pincode || '';
  const vendorName = vendor.name || 'Vendor';

  // Embed URL for Google Maps iframe
  const embedUrl = React.useMemo(() => {
    if (lat !== null && lng !== null && !isNaN(Number(lat)) && !isNaN(Number(lng))) {
      return `https://maps.google.com/maps?q=${lat},${lng}&hl=en&z=15&output=embed`;
    }
    const query = [street, area, city, pincode, 'India'].filter(Boolean).join(', ');
    return `https://maps.google.com/maps?q=${encodeURIComponent(query || `${vendorName}, ${city}`)}&hl=en&z=14&output=embed`;
  }, [lat, lng, street, area, city, pincode, vendorName]);

  // Direct Google Maps link (Clean Pinpoint without driving route blue line)
  const directNavigationUrl = React.useMemo(() => {
    let parsedLat = lat !== null && !isNaN(Number(lat)) ? Number(lat) : null;
    let parsedLng = lng !== null && !isNaN(Number(lng)) ? Number(lng) : null;

    if ((parsedLat === null || parsedLng === null) && rawUrl && typeof rawUrl === 'string') {
      const qMatch = rawUrl.match(/[?&]q=(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
      if (qMatch) {
        parsedLat = parseFloat(qMatch[1]);
        parsedLng = parseFloat(qMatch[3]);
      } else {
        const atMatch = rawUrl.match(/@(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
        if (atMatch) {
          parsedLat = parseFloat(atMatch[1]);
          parsedLng = parseFloat(atMatch[3]);
        }
      }
    }

    if (parsedLat !== null && parsedLng !== null && !isNaN(parsedLat) && !isNaN(parsedLng)) {
      return `https://www.google.com/maps?q=${parsedLat.toFixed(6)},${parsedLng.toFixed(6)}`;
    }

    const cityStr = city || 'Bhilai';
    const cleanCity = String(cityStr).toLowerCase();
    if (cleanCity.includes('bhilai')) {
      return 'https://www.google.com/maps?q=21.229818,81.345520';
    }
    if (cleanCity.includes('raipur')) {
      return 'https://www.google.com/maps?q=21.251384,81.629641';
    }
    if (cleanCity.includes('durg')) {
      return 'https://www.google.com/maps?q=21.190449,81.284920';
    }

    const query = [street, area, cityStr, pincode, 'Chhattisgarh, India'].filter(Boolean).join(', ');
    return `https://www.google.com/maps?q=${encodeURIComponent(query || 'Bhilai, Chhattisgarh, India')}`;
  }, [rawUrl, lat, lng, street, area, city, pincode]);

  const copyCoords = () => {
    if (lat && lng) {
      navigator.clipboard.writeText(`${lat}, ${lng}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const defaultTitle = isAdminView ? 'Physical Location & Verification Route' : 'Location & Google Map';
  const defaultSubtitle = isAdminView
    ? 'Exact location pinpoint for field verification and physical site inspection'
    : `Visit ${vendorName} or navigate with Google Maps`;

  return (
    <div
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1.5px solid #E8E0D5',
        overflow: 'hidden',
        boxShadow: '0 4px 16px rgba(37, 44, 53, 0.04)',
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid #F1EBE4',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          backgroundColor: '#FAF8F5',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              backgroundColor: '#F8F4EE',
              color: '#722F37',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid #E8E0D5',
            }}
          >
            <Compass size={18} color="#722F37" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '15.5px', fontWeight: 800, color: '#252C35', margin: 0 }}>
                {title || defaultTitle}
              </h3>
              {isAdminView && (
                lat && lng ? (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#ECFDF5',
                      color: '#065F46',
                      border: '1px solid #A7F3D0',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <ShieldCheck size={12} color="#059669" />
                    <span>GPS Pinpoint Verified</span>
                  </span>
                ) : (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      backgroundColor: '#FEF3C7',
                      color: '#92400E',
                      border: '1px solid #FDE68A',
                      padding: '2px 8px',
                      borderRadius: '9999px',
                    }}
                  >
                    Area Location
                  </span>
                )
              )}
            </div>
            {(subtitle || (isAdminView && defaultSubtitle)) && (
              <p style={{ fontSize: '12.5px', color: '#64748B', margin: '3px 0 0 0' }}>
                {subtitle || defaultSubtitle}
              </p>
            )}
          </div>
        </div>

        {/* Direct Navigation Button */}
        <a
          href={directNavigationUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '8px 16px',
            borderRadius: '8px',
            backgroundColor: '#722F37',
            color: '#FFFFFF',
            fontSize: '13px',
            fontWeight: 700,
            textDecoration: 'none',
            boxShadow: '0 2px 6px rgba(114, 47, 55, 0.22)',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
        >
          <Navigation size={14} />
          <span>{isAdminView ? 'Navigate for Field Verification' : 'Get Directions (Google Maps)'}</span>
          <ExternalLink size={13} style={{ opacity: 0.8 }} />
        </a>
      </div>

      {/* Address & Coordinates Info Bar */}
      <div
        style={{
          padding: '12px 20px',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #F1EBE4',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          fontSize: '13px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', color: '#252C35' }}>
          <MapPin size={15} color="#722F37" style={{ flexShrink: 0 }} />
          <span style={{ fontWeight: 600 }}>
            {street ? `${street}, ` : ''}{area ? `${area}, ` : ''}{city}{pincode ? ` - ${pincode}` : ''}
          </span>
        </div>

        {lat && lng && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: '#64748B' }}>GPS:</span>
            <span style={{ fontFamily: 'monospace', fontSize: '12px', color: '#1E293B', fontWeight: 600 }}>
              {Number(lat).toFixed(6)}, {Number(lng).toFixed(6)}
            </span>
            <button
              type="button"
              onClick={copyCoords}
              title="Copy GPS coordinates"
              style={{
                background: 'none',
                border: '1px solid #E2E8F0',
                borderRadius: '4px',
                padding: '2px 6px',
                cursor: 'pointer',
                fontSize: '11px',
                color: '#64748B',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
              }}
            >
              {copied ? <Check size={11} color="#059669" /> : <Copy size={11} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Embedded Map */}
      <div style={{ height, position: 'relative', backgroundColor: '#E2E8F0' }}>
        <iframe
          title={`${vendorName} Google Maps Location`}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
          src={embedUrl}
        />
      </div>
    </div>
  );
}
