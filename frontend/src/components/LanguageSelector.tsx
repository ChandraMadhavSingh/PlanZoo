'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useLanguage, SUPPORTED_LANGUAGES, LanguageCode } from '@/lib/language';

export default function LanguageSelector() {
  const { currentLanguage, setLanguage, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const selectLanguage = (code: LanguageCode) => {
    setLanguage(code);
    setIsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ position: 'relative' }}
      className="language-selector-wrapper"
    >
      {/* Trigger Button: 🇮🇳 EN ▾ */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Change Language"
        className="customer-lang-btn"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          padding: '6px 6px',
          borderRadius: '4px',
          color: '#212121',
          outline: 'none',
        }}
      >
        {/* Precise SVG Flag of India */}
        <svg
          width="21"
          height="14"
          viewBox="0 0 900 600"
          className="customer-lang-flag"
          style={{
            borderRadius: '2px',
            boxShadow: '0 0.5px 2px rgba(0,0,0,0.25)',
            flexShrink: 0,
            display: 'block',
          }}
        >
          {/* Saffron */}
          <rect width="900" height="200" fill="#FF9933" />
          {/* White */}
          <rect y="200" width="900" height="200" fill="#FFFFFF" />
          {/* Green */}
          <rect y="400" width="900" height="200" fill="#138808" />
          {/* Ashoka Chakra */}
          <circle cx="450" cy="300" r="80" fill="none" stroke="#000080" strokeWidth="12" />
          <circle cx="450" cy="300" r="16" fill="#000080" />
          {Array.from({ length: 24 }).map((_, i) => (
            <line
              key={i}
              x1="450"
              y1="300"
              x2={450 + 80 * Math.cos((i * 15 * Math.PI) / 180)}
              y2={300 + 80 * Math.sin((i * 15 * Math.PI) / 180)}
              stroke="#000080"
              strokeWidth="5"
            />
          ))}
        </svg>

        <span
          className="customer-lang-text"
          style={{
            fontSize: '14px',
            fontWeight: 700,
            color: '#212121',
            letterSpacing: '0.02em',
          }}
        >
          {currentLanguage}
        </span>

        {/* Downward triangle caret */}
        <span
          style={{
            fontSize: '11px',
            color: '#6B7280',
            marginTop: '1px',
            lineHeight: 1,
            userSelect: 'none',
          }}
        >
          ▾
        </span>
      </button>

      {/* Popover Dropdown matching reference image format */}
      {isOpen && (
        <div
          className="language-selector-dropdown"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: '-8px',
            minWidth: '220px',
            backgroundColor: '#FFFFFF',
            borderRadius: '4px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.16), 0 1px 4px rgba(0,0,0,0.08)',
            border: '1px solid #D5D9D9',
            padding: '14px 16px 12px 16px',
            zIndex: 1050,
            animation: 'fadeIn 0.15s ease-out',
          }}
        >
          {/* Top Pointer Beak / Speech Bubble Arrow */}
          <div
            style={{
              position: 'absolute',
              top: '-6px',
              left: '24px',
              width: '10px',
              height: '10px',
              backgroundColor: '#FFFFFF',
              transform: 'rotate(45deg)',
              borderLeft: '1px solid #D5D9D9',
              borderTop: '1px solid #D5D9D9',
            }}
          />

          {/* Heading */}
          <div
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: '#111827',
              marginBottom: '10px',
            }}
          >
            {t('Change Language', 'Change Language')}
          </div>

          {/* Languages Radio List */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {SUPPORTED_LANGUAGES.map((lang, index) => {
              const isSelected = currentLanguage === lang.code;
              return (
                <React.Fragment key={lang.code}>
                  <div
                    onClick={() => selectLanguage(lang.code)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '6px 8px',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      transition: 'background-color 0.15s ease',
                      backgroundColor: isSelected ? '#FFF8EE' : 'transparent',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = '#F7F7F7';
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                    }}
                  >
                    {/* Radio Button Circle (Orange center dot for selected, matching reference screenshot) */}
                    <div
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        border: isSelected ? '2px solid #555555' : '2px solid #888888',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && (
                        <div
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: '#E47911',
                          }}
                        />
                      )}
                    </div>

                    <span
                      style={{
                        fontSize: '13px',
                        color: isSelected ? '#111827' : '#374151',
                        fontWeight: isSelected ? 600 : 400,
                        lineHeight: 1.4,
                      }}
                    >
                      {lang.nativeName}
                    </span>
                  </div>

                  {/* Horizontal line after English */}
                  {index === 0 && (
                    <div
                      style={{
                        height: '1px',
                        backgroundColor: '#E5E7EB',
                        margin: '6px 4px 8px 4px',
                      }}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
