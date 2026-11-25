'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapPin, Search, ChevronDown, X, Check, Plus, Sparkles } from 'lucide-react';
import { City } from '@/lib/types';
import { api } from '@/lib/api';

export interface SearchableCitySelectProps {
  value: string;
  onChange: (city: string) => void;
  dbCities?: City[];
  placeholder?: string;
  required?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const FALLBACK_POPULAR_CITIES = [
  'Mumbai',
  'Delhi NCR',
  'Bengaluru',
  'Hyderabad',
  'Jaipur',
  'Pune',
  'Kolkata',
  'Chennai',
  'Bhilai',
  'Raipur',
  'Goa',
  'Udaipur',
  'Ahmedabad',
  'Chandigarh',
  'Surat',
  'Lucknow',
];

export default function SearchableCitySelect({
  value,
  onChange,
  dbCities = [],
  placeholder = 'Type to search city or enter manually (e.g. Mumbai, Bhilai)...',
  required = false,
  style,
}: SearchableCitySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState(value || '');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Sync external value with local query state
  useEffect(() => {
    setQuery(value || '');
  }, [value]);

  // Clean deduplicated cities list
  const cleanCities = useMemo(() => {
    if (!dbCities || dbCities.length === 0) return [];
    const seen = new Set<string>();
    const list: City[] = [];
    for (const c of dbCities) {
      if (!c.name) continue;
      const key = `${c.name.trim().toLowerCase()}_${(c.state_name || '').trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(c);
      }
    }
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [dbCities]);

  // Top popular cities
  const popularCities = useMemo(() => {
    const list = cleanCities.filter((c) => c.is_popular);
    if (list.length > 0) {
      const seen = new Set<string>();
      return list
        .filter((c) => {
          if (seen.has(c.name.toLowerCase())) return false;
          seen.add(c.name.toLowerCase());
          return true;
        })
        .slice(0, 16);
    }
    return FALLBACK_POPULAR_CITIES.map((name, idx) => ({
      id: `fallback-${idx}`,
      name,
      state_name: '',
      state_id: '',
      slug: name.toLowerCase().replace(/\s+/g, '-'),
      tier: 'tier-1',
      is_popular: true,
    }));
  }, [cleanCities]);

  // Filtered cities based on search query
  const filteredCities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return cleanCities;
    return cleanCities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.state_name && c.state_name.toLowerCase().includes(q))
    );
  }, [cleanCities, query]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (isOpen) {
          setIsOpen(false);
          // If query was typed and differs from value, apply it as custom city
          const trimmed = query.trim();
          if (trimmed && trimmed !== value) {
            onChange(trimmed);
            try {
              api.ensureCity(trimmed);
            } catch (_) {}
          } else if (!trimmed && value) {
            setQuery(value);
          }
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, query, value, onChange]);

  const handleSelectCity = (cityName: string) => {
    const trimmed = cityName.trim();
    if (!trimmed) return;
    onChange(trimmed);
    setQuery(trimmed);
    setIsOpen(false);
    setHighlightedIndex(-1);
    try {
      api.ensureCity(trimmed);
    } catch (_) {}
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setQuery('');
    setHighlightedIndex(-1);
    inputRef.current?.focus();
    if (!isOpen) setIsOpen(true);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      setHighlightedIndex((prev) => (prev < filteredCities.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > -1 ? prev - 1 : prev));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && filteredCities[highlightedIndex]) {
        handleSelectCity(filteredCities[highlightedIndex].name);
      } else if (query.trim()) {
        handleSelectCity(query.trim());
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setQuery(value || '');
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll<HTMLDivElement>('[data-city-item="true"]');
      if (items[highlightedIndex]) {
        items[highlightedIndex].scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  const isExactMatch = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return false;
    return cleanCities.some((c) => c.name.toLowerCase() === q);
  }, [cleanCities, query]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        ...style,
      }}
    >
      {/* Search Input Box */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          backgroundColor: '#FAF9FF',
          border: isOpen ? '1.5px solid #722F37' : '1.5px solid #E8E0D5',
          borderRadius: '8px',
          padding: '8px 12px',
          boxShadow: isOpen ? '0 0 0 3px rgba(114, 47, 55, 0.12)' : 'none',
          transition: 'all 0.18s ease',
        }}
      >
        <MapPin
          size={16}
          color="#722F37"
          style={{ flexShrink: 0, marginRight: '8px', opacity: 0.85 }}
        />

        <input
          ref={inputRef}
          type="text"
          required={required}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setHighlightedIndex(-1);
            if (!isOpen) setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          style={{
            flex: 1,
            backgroundColor: 'transparent',
            border: 'none',
            outline: 'none',
            fontSize: '14px',
            color: '#252C35',
            fontWeight: query ? 500 : 400,
            width: '100%',
          }}
        />

        {/* Clear Button */}
        {query && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear city"
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#94A3B8',
              marginRight: '6px',
              borderRadius: '50%',
            }}
          >
            <X size={15} />
          </button>
        )}

        {/* Dropdown Toggle Chevron */}
        <button
          type="button"
          onClick={() => {
            setIsOpen(!isOpen);
            if (!isOpen) {
              inputRef.current?.focus();
            }
          }}
          title={isOpen ? 'Close city list' : 'Browse cities'}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#64748B',
            transform: isOpen ? 'rotate(180deg)' : 'none',
            transition: 'transform 0.18s ease',
          }}
        >
          <ChevronDown size={16} />
        </button>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          ref={listRef}
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            right: 0,
            backgroundColor: '#FFFFFF',
            border: '1.5px solid #E8E0D5',
            borderRadius: '10px',
            boxShadow: '0 12px 30px -4px rgba(114, 47, 55, 0.18), 0 4px 12px -2px rgba(0, 0, 0, 0.08)',
            maxHeight: '340px',
            overflowY: 'auto',
            zIndex: 1000,
          }}
        >
          {/* Custom manual city option if user typed something not already an exact match */}
          {query.trim().length > 0 && !isExactMatch && (
            <div
              onClick={() => handleSelectCity(query.trim())}
              style={{
                padding: '10px 14px',
                backgroundColor: '#FDF8F6',
                borderBottom: '1px solid #F1E5E1',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                color: '#722F37',
                fontSize: '13px',
                fontWeight: 600,
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#F8ECE7';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FDF8F6';
              }}
            >
              <Plus size={16} color="#722F37" style={{ flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <span>Use custom city: </span>
                <span style={{ color: '#5A232A', textDecoration: 'underline' }}>
                  &ldquo;{query.trim()}&rdquo;
                </span>
                <span style={{ fontSize: '11px', color: '#8C6B71', marginLeft: '6px', fontWeight: 400 }}>
                  (Click or press Enter to add)
                </span>
              </div>
            </div>
          )}

          {/* Quick Popular Cities chips when search query is empty */}
          {!query.trim() && popularCities.length > 0 && (
            <div
              style={{
                padding: '10px 12px',
                backgroundColor: '#FAF9FF',
                borderBottom: '1px solid #EAE6DF',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  color: '#722F37',
                  marginBottom: '8px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                <Sparkles size={13} color="#D4AF37" />
                <span>Top Metro & Popular Cities</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '6px',
                }}
              >
                {popularCities.map((pc) => (
                  <button
                    key={pc.id || pc.name}
                    type="button"
                    onClick={() => handleSelectCity(pc.name)}
                    style={{
                      padding: '4px 9px',
                      fontSize: '12px',
                      fontWeight: value === pc.name ? 600 : 500,
                      backgroundColor: value === pc.name ? '#722F37' : '#FFFFFF',
                      color: value === pc.name ? '#FFFFFF' : '#334155',
                      border: value === pc.name ? '1px solid #722F37' : '1px solid #E2E8F0',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (value !== pc.name) {
                        e.currentTarget.style.backgroundColor = '#F1F5F9';
                        e.currentTarget.style.borderColor = '#CBD5E1';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (value !== pc.name) {
                        e.currentTarget.style.backgroundColor = '#FFFFFF';
                        e.currentTarget.style.borderColor = '#E2E8F0';
                      }
                    }}
                  >
                    {pc.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cities List */}
          <div style={{ padding: '4px 0' }}>
            {filteredCities.length > 0 ? (
              filteredCities.map((c, index) => {
                const isSelected = value?.toLowerCase() === c.name.toLowerCase();
                const isHighlighted = highlightedIndex === index;

                return (
                  <div
                    key={c.id || `${c.name}-${index}`}
                    data-city-item="true"
                    onClick={() => handleSelectCity(c.name)}
                    style={{
                      padding: '8px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: isHighlighted
                        ? '#F5EBE6'
                        : isSelected
                        ? '#FAF2F0'
                        : 'transparent',
                      transition: 'background-color 0.12s ease',
                    }}
                    onMouseEnter={() => setHighlightedIndex(index)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: isSelected ? 600 : 500,
                          color: isSelected ? '#722F37' : '#1E293B',
                        }}
                      >
                        {c.name}
                      </span>
                      {c.state_name && (
                        <span
                          style={{
                            fontSize: '11.5px',
                            color: '#64748B',
                            backgroundColor: '#F1F5F9',
                            padding: '2px 7px',
                            borderRadius: '4px',
                          }}
                        >
                          {c.state_name}
                        </span>
                      )}
                      {c.is_popular && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            color: '#B45309',
                            backgroundColor: '#FEF3C7',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            fontWeight: 600,
                          }}
                        >
                          Popular
                        </span>
                      )}
                    </div>

                    {isSelected && (
                      <Check size={16} color="#722F37" style={{ flexShrink: 0 }} />
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '20px 16px', textAlign: 'center', color: '#64748B' }}>
                <p style={{ fontSize: '13px', margin: 0 }}>
                  No listed city matches &ldquo;<strong>{query}</strong>&rdquo;
                </p>
                <button
                  type="button"
                  onClick={() => handleSelectCity(query.trim())}
                  style={{
                    marginTop: '10px',
                    padding: '6px 14px',
                    backgroundColor: '#722F37',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                  }}
                >
                  <Plus size={14} />
                  <span>Use &ldquo;{query.trim()}&rdquo; as custom city</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
