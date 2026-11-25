'use client';

import React from 'react';

export interface PlanZooLogoProps {
  /**
   * 'theme': standard branding on light backgrounds
   * 'white': container styled with a white background card for dark backgrounds (e.g. Admin Login)
   * 'burgundy' | 'gold': compatibility variants
   */
  variant?: 'theme' | 'burgundy' | 'white' | 'gold';
  /**
   * Pre-configured sizing
   * 'sm': Height ~36px (Vendor dashboard top header, compact headers)
   * 'md': Height ~46px (Customer Navbar, Admin Dashboard header)
   * 'lg': Height ~66px (Login & Register cards)
   * 'xl': Height ~88px (Hero / splash)
   */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Whether to display tagline (the official logo image already includes 'Your Party Our Operation')
   */
  showTagline?: boolean;
  tagline?: string;
  /**
   * Optional badge pill (e.g. 'ADMIN', 'VENDOR STUDIO')
   */
  badge?: string;
  badgeVariant?: 'burgundy' | 'gold' | 'white';
  style?: React.CSSProperties;
  className?: string;
}

export default function PlanZooLogo({
  variant = 'theme',
  size = 'md',
  showTagline = true,
  tagline = 'Your Party Our Operation',
  badge,
  badgeVariant = 'burgundy',
  style,
  className,
}: PlanZooLogoProps) {
  // Dimensions based on size for aspect ratio 1024:437 (~2.343:1)
  const dimensions = {
    sm: { height: 36, width: 84 },
    md: { height: 46, width: 108 },
    lg: { height: 66, width: 155 },
    xl: { height: 88, width: 206 },
  }[size];

  // Badge styles
  const badgeStyles = {
    burgundy: {
      bg: '#F8F4EE',
      text: '#722F37',
      border: '1px solid #E8E0D5',
    },
    gold: {
      bg: 'rgba(216, 198, 162, 0.18)',
      text: '#C5A880',
      border: '1px solid rgba(216, 198, 162, 0.45)',
    },
    white: {
      bg: 'rgba(255, 255, 255, 0.16)',
      text: '#D8C6A2',
      border: '1px solid rgba(216, 198, 162, 0.4)',
    },
  }[badgeVariant];

  const isWhiteVariant = variant === 'white';

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        userSelect: 'none',
        ...(isWhiteVariant
          ? {
              backgroundColor: '#FFFFFF',
              padding: size === 'sm' ? '6px 14px' : size === 'lg' ? '10px 22px' : '8px 16px',
              borderRadius: '12px',
              boxShadow: '0 4px 18px rgba(0, 0, 0, 0.12)',
            }
          : {}),
        ...style,
      }}
    >
      <img
        src="/images/planzoo-brand-logo.png"
        alt={`PlanZoo — ${tagline}`}
        className="planzoo-logo-img"
        style={{
          height: `${dimensions.height}px`,
          width: 'auto',
          maxWidth: '100%',
          aspectRatio: '1024 / 437',
          objectFit: 'contain',
          display: 'block',
        }}
        loading="eager"
      />

      {/* Optional Badge (e.g. ADMIN, VENDOR STUDIO) */}
      {badge && (
        <span
          className="planzoo-logo-badge"
          style={{
            fontSize: size === 'sm' ? '9.5px' : '11px',
            fontWeight: 800,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            backgroundColor: badgeStyles.bg,
            color: badgeStyles.text,
            border: badgeStyles.border,
            padding: size === 'sm' ? '2px 7px' : '3px 9px',
            borderRadius: '20px',
            lineHeight: 1.2,
            whiteSpace: 'nowrap',
            alignSelf: 'center',
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}
