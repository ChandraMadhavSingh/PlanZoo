'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Sparkles,
  Calendar,
  MapPin,
  Users,
  IndianRupee,
  ArrowRight,
  Navigation,
  CheckCircle2,
  Loader2,
  Search,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';
import { INDIAN_CITY_GROUPS, ALL_INDIAN_CITIES } from '@/lib/indianCities';

interface PlanEventModalProps {
  onClose: () => void;
}

const DEFAULT_EVENT_TYPES = [
  { name: 'Wedding', guestCount: 250, budget: 1500000 },
  { name: 'Sangeet / Cocktail', guestCount: 200, budget: 800000 },
  { name: 'Reception', guestCount: 300, budget: 1200000 },
  { name: 'Birthday Party', guestCount: 80, budget: 150000 },
  { name: 'Anniversary', guestCount: 100, budget: 250000 },
  { name: 'Corporate Gala', guestCount: 300, budget: 1000000 },
  { name: 'Baby Shower', guestCount: 60, budget: 120000 },
  { name: 'Engagement', guestCount: 150, budget: 500000 },
];

export default function PlanEventModal({ onClose }: PlanEventModalProps) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Wedding');
  const [date, setDate] = useState('2026-12-20');
  const [location, setLocation] = useState('Mumbai');
  const [guestCount, setGuestCount] = useState(250);
  const [budget, setBudget] = useState(1500000);
  const [submitting, setSubmitting] = useState(false);
  const [eventTypesList, setEventTypesList] = useState(DEFAULT_EVENT_TYPES);

  // Current Location State
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedCity, setDetectedCity] = useState('');
  const [locationStatus, setLocationStatus] = useState<string>('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customCityInput, setCustomCityInput] = useState('');

  useEffect(() => {
    api.getEventTypes().then((types) => {
      if (types && types.length > 0) {
        setEventTypesList(
          types.map((t) => ({
            name: t.name,
            guestCount: t.default_guest_count || 100,
            budget: t.default_budget || 500000,
          }))
        );
      }
    }).catch(() => {});
  }, []);

  // Geolocation detector to find user's current location
  const handleDetectCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported by your browser.');
      return;
    }

    setIsDetecting(true);
    setLocationStatus('Detecting GPS location...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          // Reverse-geocoding via OpenStreetMap Nominatim
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
          );
          if (res.ok) {
            const data = await res.json();
            const city =
              data.address?.city ||
              data.address?.town ||
              data.address?.state_district ||
              data.address?.suburb ||
              data.address?.state ||
              'Current Location';
            
            const fullLoc = data.address?.state ? `${city}, ${data.address.state}` : city;
            setLocation(fullLoc);
            setDetectedCity(fullLoc);
            setLocationStatus(`📍 Detected: ${fullLoc}`);
            setIsCustomMode(false);
          } else {
            const fallbackLoc = `Current Location (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E)`;
            setLocation(fallbackLoc);
            setDetectedCity(fallbackLoc);
            setLocationStatus(`📍 Detected: ${fallbackLoc}`);
          }
        } catch {
          const fallbackLoc = `Current Location (${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E)`;
          setLocation(fallbackLoc);
          setDetectedCity(fallbackLoc);
          setLocationStatus(`📍 Detected: ${fallbackLoc}`);
        } finally {
          setIsDetecting(false);
        }
      },
      (err) => {
        setIsDetecting(false);
        setLocationStatus('Could not access GPS. Please choose or type your city.');
        setTimeout(() => setLocationStatus(''), 4000);
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (val === 'CURRENT_LOCATION') {
      handleDetectCurrentLocation();
    } else if (val === 'CUSTOM_LOCATION') {
      setIsCustomMode(true);
      setLocation(customCityInput || 'Custom Location');
    } else {
      setIsCustomMode(false);
      setLocation(val);
      setDetectedCity('');
      setLocationStatus('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const finalLocation = isCustomMode && customCityInput.trim() ? customCityInput.trim() : location;
    try {
      await api.createEvent({
        title: title || `${eventType} Celebration`,
        eventType,
        date,
        location: finalLocation,
        guestCount: Number(guestCount),
        budget: Number(budget),
      });
      onClose();
      router.push(`/events`);
    } catch {
      onClose();
      router.push('/explore');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: '620px', padding: '32px', maxHeight: '90vh', overflowY: 'auto' }}
      >
        {/* Modal Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                background: 'var(--brand-gradient)',
                color: '#FFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)',
              }}
            >
              <Sparkles size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Plan Your Event</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Tell us about your celebration to customize your vendors & budget
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--bg-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Event Name */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
              Celebration Name / Headline
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Riya & Arjun's Grand Sangeet"
              style={{ width: '100%' }}
            />
          </div>

          {/* Event Type Grid */}
          <div>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
              What type of celebration is it?
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {eventTypesList.map((item) => (
                <button
                  type="button"
                  key={item.name}
                  onClick={() => {
                    setEventType(item.name);
                    if (item.guestCount) setGuestCount(item.guestCount);
                    if (item.budget) setBudget(item.budget);
                  }}
                  style={{
                    padding: '10px 8px',
                    borderRadius: 'var(--radius-md)',
                    border: eventType === item.name ? '1.5px solid var(--brand-primary)' : '1px solid var(--border-light)',
                    backgroundColor: eventType === item.name ? 'var(--rose-50)' : '#FFF',
                    color: eventType === item.name ? 'var(--brand-primary)' : 'var(--text-secondary)',
                    fontWeight: eventType === item.name ? 600 : 500,
                    fontSize: '12px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>

          {/* Location & Date Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }} className="responsive-form-grid-2">
            
            {/* City / Destination Column */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600 }}>
                  <MapPin size={14} color="#6B7280" /> City / Destination
                </label>

                {/* Option to Add / Use Current Location */}
                <button
                  type="button"
                  onClick={handleDetectCurrentLocation}
                  disabled={isDetecting}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    color: 'var(--brand-primary)',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    padding: '2px 4px',
                  }}
                  title="Detect and use your current GPS location"
                >
                  {isDetecting ? (
                    <>
                      <Loader2 size={12} className="spin-animation" /> Detecting...
                    </>
                  ) : (
                    <>
                      <Navigation size={12} /> Use Current Location
                    </>
                  )}
                </button>
              </div>

              {/* City Selection Dropdown with ALL Cities of India */}
              {!isCustomMode ? (
                <select
                  value={detectedCity || location}
                  onChange={handleSelectChange}
                  style={{ width: '100%', fontSize: '13px' }}
                >
                  {detectedCity && (
                    <option value={detectedCity}>📍 {detectedCity} (Current Location)</option>
                  )}
                  
                  <option value="CURRENT_LOCATION">📍 Detect Current Location (GPS / Network)</option>
                  <option value="CUSTOM_LOCATION">✏️ Type Specific City / Locality / Banquet Area...</option>

                  {/* All Cities of India Grouped by Region & Destinations */}
                  {INDIAN_CITY_GROUPS.map((group) => (
                    <optgroup key={group.groupName} label={group.groupName}>
                      {group.cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              ) : (
                /* Custom Locality / Specific Area Input Mode */
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    required
                    value={customCityInput}
                    onChange={(e) => {
                      setCustomCityInput(e.target.value);
                      setLocation(e.target.value);
                    }}
                    placeholder="Type city or area (e.g. Bandra, Mumbai)"
                    style={{ width: '100%', paddingRight: '60px' }}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomMode(false);
                      setLocation('Mumbai');
                    }}
                    style={{
                      position: 'absolute',
                      right: '8px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: 'var(--brand-primary)',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    List ▾
                  </button>
                </div>
              )}

              {/* Location Status / Feedback Banner */}
              {locationStatus && (
                <div
                  style={{
                    fontSize: '11px',
                    color: locationStatus.includes('Detected') ? '#059669' : '#D97706',
                    marginTop: '4px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  {locationStatus.includes('Detected') && <CheckCircle2 size={12} />}
                  <span>{locationStatus}</span>
                </div>
              )}
            </div>

            {/* Target Date Column */}
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                <Calendar size={14} color="#6B7280" /> Target Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* Guests & Budget Row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }} className="responsive-form-grid-2">
            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                <Users size={14} color="#6B7280" /> Expected Guests
              </label>
              <input
                type="number"
                min={10}
                max={5000}
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 600, marginBottom: '6px' }}>
                <IndianRupee size={14} color="#6B7280" /> Target Budget (₹)
              </label>
              <input
                type="number"
                step={25000}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                style={{ width: '100%' }}
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary"
            style={{ width: '100%', padding: '14px', fontSize: '15px', marginTop: '10px' }}
          >
            {submitting ? 'Setting Up Your Event...' : (
              <>
                <Sparkles size={18} /> Create Event & Match Curated Vendors <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </div>

      <style jsx global>{`
        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        .spin-animation {
          animation: spin 1s linear infinite;
        }
      `}</style>
    </div>
  );
}
