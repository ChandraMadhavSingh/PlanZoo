'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { X, Plus, Check } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';

interface WhoIsShoppingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function WhoIsShoppingModal({ isOpen, onClose }: WhoIsShoppingModalProps) {
  const router = useRouter();
  const { user, availableCustomers, loginAsCustomerId, register } = useAuth();
  const { t } = useLanguage();
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const currentName = user?.name || 'Guest User';

  // Other available profiles excluding current user
  const otherProfiles = (availableCustomers || []).filter(
    (c) => c.id !== user?.id && c.name.toLowerCase() !== currentName.toLowerCase()
  );

  const handleSelectProfile = async (customerId: string) => {
    try {
      await loginAsCustomerId(customerId);
      onClose();
    } catch (e) {
      console.warn('Could not switch profile:', e);
      onClose();
      router.push('/login');
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const sanitized = newName.trim().toLowerCase().replace(/\s+/g, '.');
      const uniqueEmail = `${sanitized}.${Date.now().toString(36).slice(-4)}@example.com`;
      await register({
        name: newName.trim(),
        email: uniqueEmail,
        password: `usr_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
        city: user?.city || 'Mumbai',
      });
      setIsAdding(false);
      setNewName('');
      onClose();
    } catch (e) {
      console.warn('Could not create profile:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.45)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '380px',
          backgroundColor: '#FFFFFF',
          borderRadius: '8px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.28)',
          overflow: 'hidden',
          border: '1px solid #D5D9D9',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            backgroundColor: '#F0F2F2',
            borderBottom: '1px solid #D5D9D9',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: '16px',
              fontWeight: 700,
              color: '#0F1111',
              fontFamily: 'inherit',
            }}
          >
            {t('Account Center', 'Account Center')}
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '6px',
              border: '2px solid #005A60',
              backgroundColor: 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#0F1111',
              padding: 0,
              transition: 'background-color 0.15s ease',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(0, 90, 96, 0.08)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        {/* Modal Body */}
        <div style={{ padding: '18px 20px' }}>
          {/* Active Profile */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 0',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: '#1E6F93',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="26" height="26" viewBox="0 0 24 24" fill="#FFFFFF">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </div>
              <div>
                <span
                  style={{
                    display: 'block',
                    fontSize: '15px',
                    fontWeight: 600,
                    color: '#0F1111',
                    lineHeight: 1.25,
                  }}
                >
                  {currentName} {user?.city && <span style={{ fontSize: '12px', color: '#722F37', fontWeight: 700 }}>({user.city})</span>}
                </span>
                <span
                  style={{
                    display: 'block',
                    fontSize: '12px',
                    color: '#565959',
                    marginTop: '2px',
                  }}
                >
                  {user?.city ? `Customer in ${user.city}` : t('Account holder', 'Account holder')}
                </span>
              </div>
            </div>

            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#007185',
                backgroundColor: '#F0F8FF',
                padding: '3px 8px',
                borderRadius: '12px',
                border: '1px solid #D0E8F8',
              }}
            >
              {t('Active', 'Active')}
            </span>
          </div>

          {/* Switch to other available profiles if any */}
          {otherProfiles.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              {otherProfiles.map((prof) => (
                <div
                  key={prof.id}
                  onClick={() => handleSelectProfile(prof.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    padding: '8px 0',
                    cursor: 'pointer',
                    transition: 'opacity 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.75')}
                  onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
                >
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: '#64748B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="#FFFFFF">
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    </svg>
                  </div>
                  <div>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '15px',
                        fontWeight: 500,
                        color: '#0F1111',
                      }}
                    >
                      {prof.name} {prof.city && <span style={{ fontSize: '12px', color: '#722F37', fontWeight: 600 }}>({prof.city})</span>}
                    </span>
                    <span
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        color: '#007185',
                      }}
                    >
                      {prof.city ? `${prof.city} • ` : ''}{t('Switch to profile', 'Switch to profile')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Divider line */}
          <div
            style={{
              borderBottom: '1px solid #E7E7E7',
              margin: '14px 0',
            }}
          />

          {/* Add Profile Section */}
          {!isAdding ? (
            <div
              onClick={() => setIsAdding(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '6px 0',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                const label = e.currentTarget.querySelector('.add-profile-label') as HTMLElement;
                if (label) label.style.textDecoration = 'underline';
              }}
              onMouseLeave={(e) => {
                const label = e.currentTarget.querySelector('.add-profile-label') as HTMLElement;
                if (label) label.style.textDecoration = 'none';
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: '#D5D9D9',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Plus size={22} color="#FFFFFF" strokeWidth={3} />
              </div>
              <span
                className="add-profile-label"
                style={{
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#007185',
                  textDecoration: 'none',
                }}
              >
                {t('Add profile', 'Add profile')}
              </span>
            </div>
          ) : (
            <form onSubmit={handleCreateProfile} style={{ paddingTop: '4px' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#0F1111',
                  marginBottom: '6px',
                }}
              >
                {t('Profile Name', 'Profile Name')}
              </label>
              <input
                type="text"
                autoFocus
                placeholder="e.g. Family, Priya, Wedding Guest"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  fontSize: '13px',
                  border: '1px solid #888C8C',
                  borderRadius: '4px',
                  outline: 'none',
                  boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.1)',
                  marginBottom: '10px',
                }}
              />
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAdding(false);
                    setNewName('');
                  }}
                  style={{
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: '1px solid #D5D9D9',
                    backgroundColor: '#FFF',
                    color: '#0F1111',
                    cursor: 'pointer',
                  }}
                >
                  {t('Cancel', 'Cancel')}
                </button>
                <button
                  type="submit"
                  disabled={!newName.trim() || isSubmitting}
                  style={{
                    padding: '6px 14px',
                    fontSize: '12px',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: '1px solid #FCD200',
                    backgroundColor: newName.trim() ? '#FFD814' : '#F7F7F7',
                    color: '#0F1111',
                    cursor: newName.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  {isSubmitting ? t('Creating...', 'Creating...') : t('Add Profile', 'Add Profile')}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
