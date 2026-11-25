'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  MapPin,
  Navigation,
  Check,
  Search,
  Loader2,
  ArrowLeft,
  Crosshair,
} from 'lucide-react';
import { useLanguage } from '@/lib/language';
import { api } from '@/lib/api';
import {
  DeliveryLocation,
  lookupLocation,
  saveStoredLocation,
  extractLocalityFromGeocode,
  cleanAreaName,
  resolvePincodeQuick,
  reverseGeocode,
} from '@/lib/location';

interface LocationModalProps {
  currentPincode: string;
  currentCity?: string;
  currentArea?: string;
  onSelectLocation: (loc: DeliveryLocation) => void;
  onClose: () => void;
}

const DEFAULT_POPULAR_LOCATIONS = [
  { pincode: '490023', city: 'Bhilai', state: 'Chhattisgarh' },
  { pincode: '492001', city: 'Raipur', state: 'Chhattisgarh' },
  { pincode: '400001', city: 'Mumbai', state: 'Maharashtra' },
  { pincode: '110001', city: 'Delhi NCR', state: 'Delhi' },
  { pincode: '560001', city: 'Bengaluru', state: 'Karnataka' },
  { pincode: '302001', city: 'Jaipur', state: 'Rajasthan' },
  { pincode: '403001', city: 'Panaji', state: 'Goa' },
  { pincode: '313001', city: 'Udaipur', state: 'Rajasthan' },
];

export default function LocationModal({
  currentPincode,
  currentCity,
  currentArea,
  onSelectLocation,
  onClose,
}: LocationModalProps) {
  const { t } = useLanguage();
  const [searchInput, setSearchInput] = useState(currentPincode || currentCity || '');
  const [detecting, setDetecting] = useState(false);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [popularLocations, setPopularLocations] = useState(DEFAULT_POPULAR_LOCATIONS);

  // Map state
  const initialHub = resolvePincodeQuick(currentPincode);
  const [showMap, setShowMap] = useState(false);
  const [mapLat, setMapLat] = useState<number>(initialHub?.lat || 21.222);
  const [mapLng, setMapLng] = useState<number>(initialHub?.lng || 81.334);
  const [mapArea, setMapArea] = useState<string>(currentArea || initialHub?.area || 'Kohka');
  const [mapAddress, setMapAddress] = useState<string>('');
  const [mapCity, setMapCity] = useState<string>(currentCity || initialHub?.city || 'Bhilai');
  const [mapState, setMapState] = useState<string>(initialHub?.state || 'Chhattisgarh');
  const [mapPincode, setMapPincode] = useState<string>(currentPincode || '490020');
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [isMapSearching, setIsMapSearching] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [detectSuccess, setDetectSuccess] = useState(false);

  // References for Leaflet
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (currentPincode) setSearchInput(currentPincode);
  }, [currentPincode]);

  useEffect(() => {
    api.getPopularLocations()
      .then((locs) => {
        if (locs && locs.length > 0) {
          setPopularLocations(
            locs.map((l) => ({
              pincode: l.pincode,
              city: l.city.replace(/\s*\/\s*Raipur/i, ''),
              state: l.state,
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Detect physical GPS coordinates from device (requests browser permission: Image 2)
  const detectDeviceLocation = async (): Promise<{ lat: number; lng: number }> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      throw new Error('Geolocation is not supported by your browser.');
    }

    return new Promise<{ lat: number; lng: number }>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(7)),
            lng: Number(pos.coords.longitude.toFixed(7)),
          });
        },
        (err) => {
          let msg = 'Could not get device location.';
          if (err.code === 1) {
            msg = 'Location permission was denied. Please allow location in your browser or select on the map.';
          } else if (err.code === 2) {
            msg = 'Device location is currently unavailable.';
          } else if (err.code === 3) {
            msg = 'Location request timed out. Please try again or select on the map.';
          }
          reject(new Error(msg));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    });
  };

  // Reverse geocode lat/lng to get address, city, state, pincode
  const updatePositionAndGeocode = (lat: number, lng: number, pan = false) => {
    const fixedLat = Number(lat.toFixed(7));
    const fixedLng = Number(lng.toFixed(7));
    setMapLat(fixedLat);
    setMapLng(fixedLng);

    if (markerInstanceRef.current) {
      markerInstanceRef.current.setLatLng([fixedLat, fixedLng]);
    }
    if (pan && mapInstanceRef.current) {
      mapInstanceRef.current.setView([fixedLat, fixedLng], 16, { animate: true });
    }

    setIsReverseGeocoding(true);
    setErrorMsg('');

    fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${fixedLat}&lon=${fixedLng}&format=json&accept-language=en`,
      { headers: { 'User-Agent': 'PlanZoo-App/1.0' } }
    )
      .then((r) => r.json())
      .then((data) => {
        const res = extractLocalityFromGeocode(data, fixedLat, fixedLng, mapPincode);
        setMapArea(res.locality);
        setMapCity(res.city);
        setMapState(res.state);
        setMapPincode(res.pincode);
        setMapAddress(res.fullAddress);
      })
      .catch((err) => {
        console.warn('Reverse geocode error:', err);
        const fallback = extractLocalityFromGeocode(null, fixedLat, fixedLng, mapPincode);
        setMapArea(fallback.locality);
        setMapCity(fallback.city);
        setMapState(fallback.state);
        setMapPincode(fallback.pincode);
        setMapAddress(fallback.fullAddress);
      })
      .finally(() => {
        setIsReverseGeocoding(false);
      });
  };

  // Triggered when user clicks "Use Current Location" button:
  // Directly opens browser permission prompt ("Know your location"), takes device location, and saves it immediately!
  const handleDetectLocation = async () => {
    setErrorMsg('');
    setDetecting(true);
    setDetectSuccess(false);

    try {
      const coords = await detectDeviceLocation();
      const resolved = await reverseGeocode(coords.lat, coords.lng);

      // Save directly to localStorage & broadcast globally
      saveStoredLocation(resolved);
      onSelectLocation(resolved);

      setDetectSuccess(true);

      // Brief visual confirmation before closing
      setTimeout(() => {
        onClose();
      }, 550);
    } catch (err: any) {
      console.warn('Device location detection failed:', err.message);
      setErrorMsg(
        err.message || 'Unable to detect device location. You can select your location on the map.'
      );
    } finally {
      setDetecting(false);
    }
  };

  // Re-locate user via floating GPS button on the map
  const handleReLocateMe = async () => {
    setDetecting(true);
    setErrorMsg('');
    try {
      const coords = await detectDeviceLocation();
      updatePositionAndGeocode(coords.lat, coords.lng, true);
    } catch (err: any) {
      setErrorMsg(err.message || 'Unable to detect GPS. Please drag pin manually.');
    } finally {
      setDetecting(false);
    }
  };

  // Search area/landmark within map view
  const handleMapSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = mapSearchQuery.trim();
    if (!q) return;

    setIsMapSearching(true);
    setErrorMsg('');

    try {
      const searchVariations = [
        `${q} ${mapCity || 'Bhilai'}`,
        `${q} Chhattisgarh`,
        `${q}, India`,
        q,
      ];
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
            const lat = parseFloat(first.lat);
            const lng = parseFloat(first.lon);
            updatePositionAndGeocode(lat, lng, true);
            found = true;
            break;
          }
        }
      }
      if (!found) {
        setErrorMsg(`No locations found for "${q}". Try another landmark or drag the pin.`);
      }
    } catch (err) {
      console.error('Map search error:', err);
    } finally {
      setIsMapSearching(false);
    }
  };

  // Initialize Leaflet Map when `showMap` becomes true
  useEffect(() => {
    if (!showMap) {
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

    const initMap = () => {
      const L = (window as any).L;
      if (!L || !mapContainerRef.current) return;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
      }

      const centerLat = mapLat || 21.2298182;
      const centerLng = mapLng || 81.3455204;

      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 16,
        zoomControl: true,
        attributionControl: false,
      });
      mapInstanceRef.current = map;

      // Google Maps Roadmap tiles (Clean view without attribution sign)
      L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=en', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '',
      }).addTo(map);

      // Custom Red Pin with pulsing blue dot
      const customPin = L.divIcon({
        className: 'planzoo-map-pin',
        html: `
          <div style="position: relative; width: 44px; height: 52px; transform: translate(-50%, -100%); cursor: grab;">
            <div style="width: 34px; height: 34px; margin: 0 auto; background: #EA4335; border: 3px solid #FFFFFF; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); box-shadow: 0 4px 14px rgba(234,67,53,0.55); display: flex; align-items: center; justify-content: center;">
              <div style="width: 10px; height: 10px; background-color: #FFFFFF; border-radius: 50%;"></div>
            </div>
            <div style="position: absolute; bottom: 0; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center;">
              <div style="width: 3px; height: 10px; background-color: #D93025;"></div>
              <div style="width: 13px; height: 13px; background-color: #1A73E8; border: 2.5px solid #FFFFFF; border-radius: 50%; box-shadow: 0 0 0 5px rgba(26,115,232,0.3);"></div>
            </div>
          </div>
        `,
        iconSize: [44, 52],
        iconAnchor: [22, 52],
      });

      const marker = L.marker([centerLat, centerLng], {
        icon: customPin,
        draggable: true,
      }).addTo(map);
      markerInstanceRef.current = marker;

      marker.bindTooltip('Drag pin to your exact spot', { permanent: false, direction: 'top' });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        updatePositionAndGeocode(pos.lat, pos.lng, false);
      });

      map.on('click', (e: any) => {
        updatePositionAndGeocode(e.latlng.lat, e.latlng.lng, false);
      });

      setTimeout(() => {
        map.invalidateSize();
      }, 150);
      setTimeout(() => {
        map.invalidateSize();
      }, 350);
      setTimeout(() => {
        map.invalidateSize();
      }, 700);
    };

    if ((window as any).L) {
      initMap();
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.async = true;
      script.onload = () => initMap();
      document.body.appendChild(script);
    }
  }, [showMap]);

  // Apply location from manual input
  const handleApplyLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = searchInput.trim();
    if (!clean) {
      setErrorMsg(t('Please enter a 6-digit pincode or city name.', 'Please enter a 6-digit pincode or city name.'));
      return;
    }

    setSearching(true);
    setErrorMsg('');

    try {
      const resolved = await lookupLocation(clean);
      saveStoredLocation(resolved);
      onSelectLocation(resolved);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || 'Could not resolve location. Please try another pincode.');
    } finally {
      setSearching(false);
    }
  };

  // Confirm and save location selected on map
  const handleConfirmMapLocation = () => {
    setIsConfirmed(true);
    const pin = mapPincode || currentPincode || '490020';
    const cty = mapCity || currentCity || 'Bhilai';
    const st = mapState || 'Chhattisgarh';
    const ar = mapArea || cleanAreaName(mapAddress, cty) || (resolvePincodeQuick(pin)?.area || 'Kohka');

    const displayName = ar && ar.toLowerCase() !== cty.toLowerCase()
      ? `${ar}, ${cty}`
      : `${cty} (${pin})`;

    const resolved: DeliveryLocation = {
      pincode: pin,
      city: cty,
      state: st,
      area: ar,
      displayName,
      isDetected: true,
    };

    saveStoredLocation(resolved);
    onSelectLocation(resolved);

    setTimeout(() => {
      onClose();
    }, 280);
  };

  return (
    <div
      className="modal-overlay"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(5px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: showMap ? '880px' : '470px',
          maxHeight: '94vh',
          overflow: 'hidden',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          padding: showMap ? '16px 20px' : '24px 28px',
          position: 'relative',
          transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {showMap ? (
              <button
                type="button"
                onClick={() => setShowMap(false)}
                title="Back to search"
                style={{
                  background: 'none',
                  border: '1px solid #E2E8F0',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: '#722F37',
                  backgroundColor: '#FDF2F4',
                  transition: 'background-color 0.15s ease',
                }}
              >
                <ArrowLeft size={18} />
              </button>
            ) : (
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: '#FDF2F4',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#722F37',
                }}
              >
                <MapPin size={18} />
              </div>
            )}
            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#252C35', margin: 0, lineHeight: 1.2 }}>
                {showMap ? t('Select on Map', 'Select on Map') : t('Location', 'Location')}
              </h3>
              <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                {showMap
                  ? t('Drag pin or tap on map to pinpoint your location', 'Drag pin or tap on map to pinpoint your location')
                  : currentCity
                  ? `${currentCity} • ${currentPincode}`
                  : 'Hyper-local vendor availability'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#64748B',
              padding: '6px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <X size={20} />
          </button>
        </div>

        {/* Error notification if any */}
        {errorMsg && (
          <div
            style={{
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              borderRadius: '8px',
              padding: '10px 14px',
              fontSize: '12px',
              color: '#DC2626',
              fontWeight: 600,
              marginBottom: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <span>{errorMsg}</span>
            {!showMap && (
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setShowMap(true);
                  const initialCoords = resolvePincodeQuick(currentPincode);
                  updatePositionAndGeocode(initialCoords?.lat || 21.222, initialCoords?.lng || 81.334, true);
                }}
                style={{
                  alignSelf: 'flex-start',
                  background: 'none',
                  border: 'none',
                  color: '#722F37',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  cursor: 'pointer',
                  padding: 0,
                  fontSize: '12px',
                }}
              >
                Pinpoint on Map instead →
              </button>
            )}
          </div>
        )}

        {/* MAP VIEW */}
        {showMap ? (
          <div>
            {/* Search area inside map */}
            <form onSubmit={handleMapSearch} style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <div
                style={{
                  position: 'relative',
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  backgroundColor: '#F8FAFC',
                  border: '1.5px solid #CBD5E1',
                  borderRadius: '8px',
                  padding: '7px 12px 7px 34px',
                }}
              >
                <Search size={15} color="#722F37" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  placeholder="Search landmark, sector or locality (e.g. Supela, Kohka, Civic Center)..."
                  value={mapSearchQuery}
                  onChange={(e) => setMapSearchQuery(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    backgroundColor: 'transparent',
                    fontSize: '13px',
                    width: '100%',
                    color: '#252C35',
                    fontWeight: 500,
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={isMapSearching}
                style={{
                  backgroundColor: '#722F37',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isMapSearching ? 'wait' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 6px rgba(114, 47, 55, 0.2)',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#581C24')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
              >
                {isMapSearching ? <Loader2 size={13} className="animate-spin" /> : null}
                <span>Search</span>
              </button>
            </form>

            {/* Large Map Canvas with Floating Re-locate Button */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: 'clamp(260px, 46vh, 370px)',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1.5px solid #E2E8F0',
                backgroundColor: '#E5E3DF',
                marginBottom: '10px',
                boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.06)',
              }}
            >
              <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

              {/* Floating Re-center GPS button */}
              <button
                type="button"
                onClick={handleReLocateMe}
                disabled={detecting}
                title="Locate my current position"
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  zIndex: 500,
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #CBD5E1',
                  borderRadius: '50%',
                  width: '38px',
                  height: '38px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(0,0,0,0.18)',
                  cursor: detecting ? 'wait' : 'pointer',
                  color: '#722F37',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FDF2F4')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
              >
                {detecting ? (
                  <Loader2 size={18} className="animate-spin" color="#722F37" />
                ) : (
                  <Crosshair size={18} color="#722F37" />
                )}
              </button>

              {/* Status pill while detecting */}
              {detecting && (
                <div
                  style={{
                    position: 'absolute',
                    bottom: '12px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 500,
                    backgroundColor: 'rgba(37, 44, 53, 0.92)',
                    backdropFilter: 'blur(6px)',
                    color: '#FFFFFF',
                    padding: '6px 16px',
                    borderRadius: '24px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 6px 16px rgba(0,0,0,0.3)',
                  }}
                >
                  <Loader2 size={12} className="animate-spin" />
                  <span>Pinpointing GPS position...</span>
                </div>
              )}
            </div>

            {/* Modal Bottom Footer: Address Info on Left + Action Buttons on Right (Fits in 1 page, NO SCROLLING) */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                backgroundColor: '#FAF9FF',
                border: '1.5px solid #E8E0D5',
                borderRadius: '12px',
                padding: '9px 16px',
              }}
            >
              {/* Address details */}
              <div style={{ flex: '1 1 320px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <MapPin size={16} color="#722F37" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '14px', fontWeight: 800, color: '#252C35' }}>
                    {mapArea && mapArea.toLowerCase() !== mapCity.toLowerCase()
                      ? `${mapArea}, ${mapCity}`
                      : (mapCity || 'Selected Location')}
                  </span>
                  {mapPincode && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: '#FDF2F4',
                        color: '#722F37',
                        padding: '1px 8px',
                        borderRadius: '4px',
                        border: '1px solid #F5D0D6',
                      }}
                    >
                      {mapPincode}
                    </span>
                  )}
                  {mapState && (
                    <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 500 }}>
                      {mapState}
                    </span>
                  )}
                  {isReverseGeocoding && <Loader2 size={13} className="animate-spin" color="#722F37" />}
                </div>
                <p
                  style={{
                    margin: '2px 0 0 24px',
                    fontSize: '11.5px',
                    color: '#64748B',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {isReverseGeocoding
                    ? 'Resolving address details...'
                    : mapAddress ||
                      (mapArea && mapArea.toLowerCase() !== mapCity.toLowerCase()
                        ? `${mapArea}, ${mapCity}, ${mapState}`
                        : `${mapCity}, ${mapState}`)}
                </p>
              </div>

              {/* Action Buttons: Cancel and Confirm Location */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setShowMap(false)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #CBD5E1',
                    borderRadius: '8px',
                    color: '#475569',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmMapLocation}
                  disabled={isConfirmed}
                  style={{
                    padding: '8px 20px',
                    backgroundColor: isConfirmed ? '#059669' : '#722F37',
                    border: 'none',
                    borderRadius: '8px',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    cursor: isConfirmed ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: isConfirmed ? '0 3px 10px rgba(5, 150, 105, 0.35)' : '0 3px 10px rgba(114, 47, 55, 0.25)',
                    transition: 'all 0.15s ease',
                    whiteSpace: 'nowrap',
                  }}
                  onMouseEnter={(e) => {
                    if (!isConfirmed) e.currentTarget.style.backgroundColor = '#581C24';
                  }}
                  onMouseLeave={(e) => {
                    if (!isConfirmed) e.currentTarget.style.backgroundColor = '#722F37';
                  }}
                >
                  <Check size={16} />
                  <span>{isConfirmed ? 'Location Confirmed!' : 'Confirm Location'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* STANDARD / INITIAL VIEW */
          <div>
            {/* Pincode / City Search Input */}
            <form onSubmit={handleApplyLocation} style={{ marginBottom: '14px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1.5px solid #E8E0D5',
                  borderRadius: '10px',
                  padding: '6px 8px 6px 14px',
                  gap: '8px',
                  backgroundColor: '#FAF9FF',
                  transition: 'all 0.2s ease',
                }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                onBlur={(e) => (e.currentTarget.style.borderColor = '#E8E0D5')}
              >
                <Search size={16} color="#722F37" />
                <input
                  type="text"
                  placeholder={t('Enter 6-digit Pincode or City (e.g. 490023, Bhilai)', 'Enter 6-digit Pincode or City (e.g. 490023, Bhilai)')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  style={{
                    border: 'none',
                    outline: 'none',
                    width: '100%',
                    fontSize: '13.5px',
                    color: '#252C35',
                    fontWeight: 600,
                    backgroundColor: 'transparent',
                  }}
                />
                <button
                  type="submit"
                  disabled={searching}
                  style={{
                    backgroundColor: '#722F37',
                    color: '#FFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '8px 18px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: searching ? 'not-allowed' : 'pointer',
                    flexShrink: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!searching) e.currentTarget.style.backgroundColor = '#581C24';
                  }}
                  onMouseLeave={(e) => {
                    if (!searching) e.currentTarget.style.backgroundColor = '#722F37';
                  }}
                >
                  {searching ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Checking...</span>
                    </>
                  ) : (
                    <span>{t('Apply', 'Apply')}</span>
                  )}
                </button>
              </div>
            </form>

            {/* Detect Location Button: Directly triggers browser GPS prompt & saves location */}
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={detecting || detectSuccess}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: detectSuccess ? '#ECFDF5' : '#FDF2F4',
                border: `1.5px solid ${detectSuccess ? '#A7F3D0' : '#F5D0D6'}`,
                borderRadius: '10px',
                padding: '11px 16px',
                cursor: detecting ? 'wait' : detectSuccess ? 'default' : 'pointer',
                fontSize: '13.5px',
                fontWeight: 700,
                color: detectSuccess ? '#059669' : '#722F37',
                marginBottom: '8px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => {
                if (!detecting && !detectSuccess) e.currentTarget.style.backgroundColor = '#FCE7EB';
              }}
              onMouseLeave={(e) => {
                if (!detecting && !detectSuccess) e.currentTarget.style.backgroundColor = '#FDF2F4';
              }}
            >
              {detecting ? (
                <>
                  <Loader2 size={16} className="animate-spin" color="#722F37" />
                  <span>{t('Detecting device location...', 'Detecting device location...')}</span>
                </>
              ) : detectSuccess ? (
                <>
                  <Check size={16} color="#059669" />
                  <span>{t('Location saved successfully!', 'Location saved successfully!')}</span>
                </>
              ) : (
                <>
                  <Navigation size={15} color="#722F37" />
                  <span>{t('Use Current Location', 'Use Current Location')}</span>
                </>
              )}
            </button>

            {/* Select on Map Button */}
            <button
              type="button"
              onClick={() => {
                setShowMap(true);
                const initialCoords = resolvePincodeQuick(currentPincode);
                updatePositionAndGeocode(initialCoords?.lat || 21.222, initialCoords?.lng || 81.334, true);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                backgroundColor: '#F8FAFC',
                border: '1.5px solid #E2E8F0',
                borderRadius: '10px',
                padding: '9px 16px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
                color: '#475569',
                marginBottom: '18px',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
            >
              <MapPin size={15} color="#64748B" />
              <span>{t('Or Select / Pinpoint on Map', 'Or Select / Pinpoint on Map')}</span>
            </button>

            {/* Popular Locations */}
            <div>
              <span style={{ fontSize: '11px', fontWeight: 800, textTransform: 'uppercase', color: '#64748B', letterSpacing: '0.05em', display: 'block', marginBottom: '10px' }}>
                {t('Popular Celebration Hubs:', 'Popular Celebration Hubs:')}
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', maxHeight: '180px', overflowY: 'auto' }}>
                {popularLocations.map((loc) => {
                  const isSelected = currentPincode === loc.pincode || (currentCity && currentCity.toLowerCase().includes(loc.city.toLowerCase()));
                  return (
                    <button
                      key={loc.pincode}
                      type="button"
                      onClick={() => {
                        const selected: DeliveryLocation = {
                          pincode: loc.pincode,
                          city: loc.city,
                          state: loc.state,
                          area: loc.city,
                          displayName: `${loc.city} (${loc.pincode})`,
                        };
                        saveStoredLocation(selected);
                        onSelectLocation(selected);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1.5px solid',
                        borderColor: isSelected ? '#722F37' : '#E2E8F0',
                        backgroundColor: isSelected ? '#FDF2F4' : '#FFFFFF',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) e.currentTarget.style.borderColor = '#CBD5E1';
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) e.currentTarget.style.borderColor = '#E2E8F0';
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <MapPin size={13} color={isSelected ? '#722F37' : '#94A3B8'} style={{ flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <span style={{ display: 'block', fontSize: '12.5px', fontWeight: isSelected ? 800 : 600, color: '#252C35', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {loc.city}
                          </span>
                          <span style={{ display: 'block', fontSize: '10.5px', color: '#64748B' }}>
                            {loc.pincode}
                          </span>
                        </div>
                      </div>
                      {isSelected && <Check size={14} color="#722F37" style={{ flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
