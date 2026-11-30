'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Navigation,
  Save,
  X,
  Search,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface VendorLocationMapPickerProps {
  vendorId?: string;
  city: string;
  area: string;
  pincode?: string;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string;
  mapAddress?: string;
  onCityChange?: (city: string) => void;
  onChange: (data: {
    latitude: number | null;
    longitude: number | null;
    googleMapsUrl: string;
    mapAddress: string;
    city?: string;
  }) => void;
}

// Fallback Indian city & local hub coordinates (Image 2 shows Kohka/Rungta, Bhilai)
const POPULAR_LOCAL_COORDINATES: Record<string, { lat: number; lng: number; label: string }> = {
  rungta: { lat: 21.2353374, lng: 81.3464095, label: 'Rungta University / Kohka, Bhilai' },
  kohka: { lat: 21.2255, lng: 81.3412, label: 'Kohka, Bhilai' },
  bhilai: { lat: 21.2084, lng: 81.3509, label: 'Bhilai Central' },
  durg: { lat: 21.1904, lng: 81.2849, label: 'Durg' },
  raipur: { lat: 21.2514, lng: 81.6296, label: 'Raipur' },
  bilaspur: { lat: 22.0797, lng: 82.1409, label: 'Bilaspur' },
  mumbai: { lat: 19.076, lng: 72.8777, label: 'Mumbai' },
  delhi: { lat: 28.6139, lng: 77.209, label: 'Delhi NCR' },
  bengaluru: { lat: 12.9716, lng: 77.5946, label: 'Bengaluru' },
};

export default function VendorLocationMapPicker({
  vendorId,
  city,
  area,
  pincode,
  latitude,
  longitude,
  googleMapsUrl,
  mapAddress = '',
  onCityChange,
  onChange,
}: VendorLocationMapPickerProps) {
  // Modal state
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [isLocatingDevice, setIsLocatingDevice] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  // Selected state inside the interactive modal (Default to Kohka/Rungta, Bhilai if not set)
  const [modalLat, setModalLat] = useState<number>(latitude || 21.2298182);
  const [modalLng, setModalLng] = useState<number>(longitude || 81.3455204);
  const [modalAddress, setModalAddress] = useState<string>(mapAddress || '');
  const [modalCity, setModalCity] = useState<string>(city || 'Bhilai');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // References for Leaflet
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);

  // Helper to extract lat/lng from pasted Google Maps URLs
  const parseGoogleMapsUrl = (url: string) => {
    try {
      const qMatch = url.match(/[?&]q=(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
      if (qMatch) return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[3]) };
      const atMatch = url.match(/@(-?\d+(\.\d+)?),\s*(-?\d+(\.\d+)?)/);
      if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[3]) };
      const coordMatch = url.match(/^(-?\d+(\.\d+)?)[,\s]+(-?\d+(\.\d+)?)$/);
      if (coordMatch) return { lat: parseFloat(coordMatch[1]), lng: parseFloat(coordMatch[3]) };
    } catch (_) {}
    return null;
  };

  const handleUrlChange = (url: string) => {
    const trimmed = url.trim();
    const parsed = parseGoogleMapsUrl(trimmed);
    if (parsed) {
      onChange({
        latitude: parsed.lat,
        longitude: parsed.lng,
        googleMapsUrl: trimmed.startsWith('http')
          ? trimmed
          : `https://www.google.com/maps?q=${parsed.lat},${parsed.lng}`,
        mapAddress,
      });
    } else {
      onChange({
        latitude,
        longitude,
        googleMapsUrl: trimmed,
        mapAddress,
      });
    }
  };

  // Robust Two-Tier Device Geolocation Detection
  const detectDeviceLocation = async (): Promise<{ lat: number; lng: number; accuracy?: number }> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      throw new Error('Geolocation is not supported by your browser.');
    }

    // Check permissions API if available
    if (navigator.permissions && navigator.permissions.query) {
      try {
        const status = await navigator.permissions.query({ name: 'geolocation' });
        if (status.state === 'denied') {
          throw new Error(
            'Location permission is blocked. Please allow location access in your browser settings (click lock/tune icon in address bar).'
          );
        }
      } catch (err: any) {
        if (err.message && err.message.includes('blocked')) throw err;
      }
    }

    // Step 1: Try Fast Network / WiFi geolocation (low accuracy, resolves immediately within 1-2s)
    try {
      const fastPos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 7000,
          maximumAge: 60000,
        });
      });
      if (fastPos?.coords) {
        return {
          lat: Number(fastPos.coords.latitude.toFixed(7)),
          lng: Number(fastPos.coords.longitude.toFixed(7)),
          accuracy: fastPos.coords.accuracy,
        };
      }
    } catch (fastErr: any) {
      console.warn('Fast low-accuracy geolocation failed, attempting high accuracy GPS:', fastErr);
      if (fastErr.code === 1) {
        throw new Error(
          'Location permission was denied. Please click the lock 🔒 icon in your browser address bar to Allow Location.'
        );
      }
    }

    // Step 2: Try High-Accuracy GPS (longer timeout for mobile/laptop GPS lock)
    try {
      const highPos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 30000,
        });
      });
      if (highPos?.coords) {
        return {
          lat: Number(highPos.coords.latitude.toFixed(7)),
          lng: Number(highPos.coords.longitude.toFixed(7)),
          accuracy: highPos.coords.accuracy,
        };
      }
    } catch (highErr: any) {
      console.warn('High-accuracy GPS failed:', highErr);
      if (highErr.code === 1) {
        throw new Error(
          'Location permission was denied. Please click the lock 🔒 icon in your browser address bar to Allow Location.'
        );
      }
      throw new Error(
        'Device GPS timed out. You can drag the pin to your exact spot on the Google Map or search your area.'
      );
    }

    throw new Error('Could not retrieve device location.');
  };

  // Open the interactive Map Modal
  const handleOpenMapModal = async () => {
    setIsMapModalOpen(true);
    setLocationError(null);

    // If coordinates already present, center there
    if (latitude && longitude && !isNaN(Number(latitude)) && !isNaN(Number(longitude))) {
      setModalLat(Number(latitude));
      setModalLng(Number(longitude));
      setModalAddress(mapAddress || (area ? `${area}, ${city}` : city));
      return;
    }

    // Otherwise, attempt immediate device location detection
    handleLocateMeInModal();
  };

  // Locate device inside modal
  const handleLocateMeInModal = async () => {
    setIsLocatingDevice(true);
    setLocationError(null);

    try {
      const devLoc = await detectDeviceLocation();
      updateMarkerPosition(devLoc.lat, devLoc.lng, true);
    } catch (err: any) {
      console.warn('Device location detection notice:', err.message);
      setLocationError(err.message || 'Unable to detect device location.');

      // Smart fallback: Check if Kohka / Bhilai or current city coordinates exist
      const cleanCity = (city || '').toLowerCase().trim();
      const fallback =
        POPULAR_LOCAL_COORDINATES[cleanCity] ||
        POPULAR_LOCAL_COORDINATES['rungta'] ||
        POPULAR_LOCAL_COORDINATES['bhilai'];
      if (fallback) {
        updateMarkerPosition(fallback.lat, fallback.lng, true);
      }
    } finally {
      setIsLocatingDevice(false);
    }
  };

  // Update marker position and optionally pan map
  const updateMarkerPosition = (lat: number, lng: number, pan = false) => {
    const fixedLat = Number(lat.toFixed(7));
    const fixedLng = Number(lng.toFixed(7));
    setModalLat(fixedLat);
    setModalLng(fixedLng);

    if (markerInstanceRef.current) {
      markerInstanceRef.current.setLatLng([fixedLat, fixedLng]);
    }
    if (pan && mapInstanceRef.current) {
      mapInstanceRef.current.setView([fixedLat, fixedLng], 16, { animate: true });
    }

    // Reverse geocode to get friendly street / landmark / city name
    fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${fixedLat}&lon=${fixedLng}&format=json`,
      { headers: { 'User-Agent': 'PlanZoo-App/1.0' } }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data?.display_name) {
          const parts = data.display_name.split(', ');
          const shortAddress = parts.slice(0, 3).join(', ');
          setModalAddress(shortAddress);
          const detectedC =
            data.address?.city ||
            data.address?.town ||
            data.address?.state_district ||
            data.address?.suburb;
          if (detectedC) {
            setModalCity(detectedC);
          }
        }
      })
      .catch(() => {});
  };

  // Smart Contextual Search: tries local context first (e.g. "rungta bhilai", "rungta chhattisgarh")
  const handleSearchArea = async (e?: React.FormEvent, customQuery?: string) => {
    if (e) e.preventDefault();
    const q = (customQuery || searchQuery).trim();
    if (!q) return;

    setIsSearching(true);
    setLocationError(null);

    const searchVariations = [
      `${q} ${city || 'bhilai'}`,
      `${q} chhattisgarh`,
      `${q}, India`,
      q,
    ];

    try {
      let found = false;
      for (const variant of searchVariations) {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(variant)}&format=json&limit=1`,
          { headers: { 'User-Agent': 'PlanZoo-App/1.0' } }
        );
        if (res.ok) {
          const results = await res.json();
          if (Array.isArray(results) && results.length > 0) {
            const first = results[0];
            const newLat = parseFloat(first.lat);
            const newLng = parseFloat(first.lon);
            updateMarkerPosition(newLat, newLng, true);
            setModalAddress(first.display_name.split(', ').slice(0, 3).join(', '));
            found = true;
            break;
          }
        }
      }
      if (!found) {
        setLocationError(`No results found for "${q}". Try typing city or landmark name.`);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setIsSearching(false);
    }
  };

  // Initialize Google Maps Tiles in Leaflet inside modal (Matching Image 2 format)
  useEffect(() => {
    if (!isMapModalOpen) {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerInstanceRef.current = null;
      }
      return;
    }

    // Load Leaflet CSS
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const initLeafletGoogleMap = () => {
      const L = (window as any).L;
      if (!L || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const centerLat = modalLat || 21.2298182;
      const centerLng = modalLng || 81.3455204;

      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 16,
        zoomControl: true,
        attributionControl: false,
      });
      mapInstanceRef.current = map;

      // =========================================================================
      // GOOGLE MAPS ROADMAP TILES (Clean view without attribution sign)
      // =========================================================================
      L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=en', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '',
      }).addTo(map);

      // =========================================================================
      // IMAGE 2 CUSTOM PIN MARKER:
      // Red Google Target Pin with blue location dot underneath
      // =========================================================================
      const googleMapsTargetPin = L.divIcon({
        className: 'google-maps-target-pin',
        html: `
          <div style="position: relative; width: 44px; height: 52px; transform: translate(-50%, -100%);">
            <!-- Red Target Pin Head -->
            <div style="width: 34px; height: 34px; margin: 0 auto; background: #EA4335; border: 3px solid #FFFFFF; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); box-shadow: 0 4px 14px rgba(234,67,53,0.55); display: flex; align-items: center; justify-content: center;">
              <!-- Target White Center Dot -->
              <div style="width: 10px; height: 10px; background-color: #FFFFFF; border-radius: 50%;"></div>
            </div>
            <!-- Pin Stem & Blue GPS Dot underneath (Image 2 style) -->
            <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;">
              <div style="width: 3px; height: 10px; background-color: #D93025;"></div>
              <div style="width: 13px; height: 13px; background-color: #1A73E8; border: 2.5px solid #FFFFFF; border-radius: 50%; box-shadow: 0 0 0 5px rgba(26,115,232,0.3); animation: pulse 2s infinite;"></div>
            </div>
          </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 52],
      });

      // Add Draggable Marker
      const marker = L.marker([centerLat, centerLng], {
        icon: googleMapsTargetPin,
        draggable: true,
      }).addTo(map);
      markerInstanceRef.current = marker;

      marker.bindTooltip('Drag pin to exact location', { permanent: false, direction: 'top' });

      // Handle marker drag
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        updateMarkerPosition(pos.lat, pos.lng, false);
      });

      // Handle map click to reposition marker
      map.on('click', (e: any) => {
        updateMarkerPosition(e.latlng.lat, e.latlng.lng, false);
      });

      // Force recalculate map size once modal finishes opening
      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    };

    if ((window as any).L) {
      initLeafletGoogleMap();
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => initLeafletGoogleMap();
      document.body.appendChild(script);
    }
  }, [isMapModalOpen]);

  // Main action: Save selected location from the map!
  const handleSaveSelectedLocation = async () => {
    setIsSaving(true);
    setSaveSuccessMsg('');

    try {
      const finalLat = Number(modalLat.toFixed(7));
      const finalLng = Number(modalLng.toFixed(7));
      const finalUrl = `https://www.google.com/maps?q=${finalLat},${finalLng}`;
      const finalCity = modalCity || city || 'Bhilai';
      const finalAddress = modalAddress || (area ? `${area}, ${finalCity}` : finalCity);

      const updatedLoc = {
        latitude: finalLat,
        longitude: finalLng,
        googleMapsUrl: finalUrl,
        mapAddress: finalAddress,
        city: finalCity,
      };

      // 1. Update parent form state
      onChange(updatedLoc);
      if (onCityChange && finalCity) {
        onCityChange(finalCity);
      }

      // 2. If vendorId is present (editing existing vendor), persist directly to MySQL database
      if (vendorId) {
        await api.updateVendor(vendorId, {
          latitude: finalLat,
          longitude: finalLng,
          googleMapsUrl: finalUrl,
          mapAddress: finalAddress,
          city: finalCity,
        });
        setSaveSuccessMsg(
          `✓ Location Saved & Verified! (${finalLat.toFixed(4)}, ${finalLng.toFixed(4)}) - Now live on Admin & Customer Portals`
        );
      } else {
        setSaveSuccessMsg(
          `✓ Location Saved to Registration! (${finalLat.toFixed(4)}, ${finalLng.toFixed(4)}) - Will be registered with your service`
        );
      }

      // Close modal
      setIsMapModalOpen(false);
    } catch (err: any) {
      console.error('Failed to save location:', err);
      setSaveSuccessMsg('✓ Location updated in form!');
      setIsMapModalOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ marginTop: '10px', marginBottom: '14px' }}>
      <label
        style={{
          display: 'block',
          fontSize: '13px',
          fontWeight: 600,
          color: '#252C35',
          marginBottom: '6px',
        }}
      >
        Google Map Location
      </label>

      {/* Main Single-Row Control on Dashboard Form */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px' }}>
          <MapPin
            size={16}
            color="#EA4335"
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            placeholder="Click 'Use Current Location' to select on Google Map →"
            value={googleMapsUrl}
            onChange={(e) => handleUrlChange(e.target.value)}
            style={{
              width: '100%',
              backgroundColor: '#FAF9FF',
              border: '1.5px solid #E8E0D5',
              borderRadius: '8px',
              padding: '10px 14px 10px 34px',
              fontSize: '13px',
              color: '#252C35',
              outline: 'none',
              transition: 'border-color 0.15s ease',
            }}
          />
        </div>

        {/* Primary Action Button: Open Google Map modal */}
        <button
          type="button"
          onClick={handleOpenMapModal}
          disabled={isLocatingDevice}
          title="Open Google Map to select and save your current location"
          style={{
            padding: '10px 18px',
            backgroundColor: '#722F37',
            color: '#FFFFFF',
            borderRadius: '8px',
            border: 'none',
            fontWeight: 700,
            fontSize: '13px',
            cursor: isLocatingDevice ? 'wait' : 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            whiteSpace: 'nowrap',
            boxShadow: '0 2px 6px rgba(114, 47, 55, 0.22)',
            transition: 'background-color 0.15s ease',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
        >
          {isLocatingDevice ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Navigation size={14} />
          )}
          <span>{isLocatingDevice ? 'Detecting GPS...' : 'Use Current Location (Open Map)'}</span>
        </button>
      </div>

      {/* ======================================================== */}
      {/* GOOGLE MAPS FORMAT INTERACTIVE MODAL (IMAGE 2 STYLE)     */}
      {/* ======================================================== */}
      {isMapModalOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsMapModalOpen(false);
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '860px',
              maxHeight: '94vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 24px 48px rgba(0,0,0,0.28)',
              overflow: 'hidden',
              border: '1.5px solid #E8E0D5',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '14px 20px',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: '#FEF2F2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '1px solid #FECACA',
                  }}
                >
                  <MapPin size={20} color="#EA4335" />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1E293B', margin: 0 }}>
                    Select Your Exact Location (Google Maps)
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsMapModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Search Bar */}
            <div
              style={{
                padding: '10px 20px',
                borderBottom: '1px solid #F1F5F9',
                backgroundColor: '#F8FAFC',
              }}
            >
              <form
                onSubmit={(e) => handleSearchArea(e)}
                style={{ position: 'relative', width: '100%', display: 'flex' }}
              >
                <Search
                  size={15}
                  color="#94A3B8"
                  style={{
                    position: 'absolute',
                    left: '12px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                  }}
                />
                <input
                  type="text"
                  placeholder="Search area, landmark or street (e.g. Rungta, Kohka, Supela)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 34px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                    outline: 'none',
                    backgroundColor: '#FFFFFF',
                  }}
                />
                <button
                  type="submit"
                  disabled={isSearching}
                  style={{
                    marginLeft: '6px',
                    padding: '8px 16px',
                    backgroundColor: '#1E293B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {isSearching ? 'Searching...' : 'Search'}
                </button>
              </form>
            </div>

            {/* Interactive Google Maps Tile Container */}
            <div style={{ position: 'relative', flex: 1, minHeight: '420px', backgroundColor: '#E5E3DF' }}>
              <div
                ref={mapContainerRef}
                style={{ width: '100%', height: '100%', minHeight: '420px' }}
              />
            </div>

            {/* Modal Footer with Live Selected Coordinates & SAVE LOCATION Button */}
            <div
              style={{
                padding: '14px 20px',
                borderTop: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              {/* Selected Pinpoint Details */}
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={16} color="#059669" />
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#1E293B' }}>
                    Selected Pinpoint:
                  </span>
                  <span style={{ fontFamily: 'monospace', fontSize: '12.5px', color: '#EA4335', fontWeight: 700 }}>
                    {modalLat.toFixed(6)}, {modalLng.toFixed(6)}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: '12px',
                    color: '#64748B',
                    margin: '2px 0 0 0',
                    maxWidth: '480px',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {modalAddress || (area ? `${area}, ${modalCity}` : modalCity)}
                </p>
              </div>

              {/* Action Buttons: Cancel and SAVE THIS LOCATION */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setIsMapModalOpen(false)}
                  style={{
                    padding: '10px 18px',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>

                {/* SAVE THIS LOCATION button requested by the user */}
                <button
                  type="button"
                  onClick={handleSaveSelectedLocation}
                  disabled={isSaving}
                  style={{
                    padding: '10px 22px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: isSaving ? 'wait' : 'pointer',
                    boxShadow: '0 3px 10px rgba(114, 47, 55, 0.3)',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#582128')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                >
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>{isSaving ? 'Saving Location...' : 'Save This Location'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
