'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  LogOut,
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Camera,
  Trash2,
  Check,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { UserProfile } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { useLanguage } from '@/lib/language';
import ImageCropModal from '@/components/ImageCropModal';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoading: authLoading, logout, refreshUser } = useAuth();
  const { t } = useLanguage();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<boolean>(false);
  const [showCropModal, setShowCropModal] = useState<boolean>(false);
  const [cropImageSrc, setCropImageSrc] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const handleSignOut = () => {
    logout();
    setProfile(null);
    router.push('/');
  };

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/profile');
      return;
    }

    if (user?.id) {
      setProfile(user);

      api.getUserProfile(user.id).then((data) => {
        if (data) {
          setProfile(data);
        }
      }).catch((err) => {
        console.warn('Could not load profile:', err);
      });
    }
  }, [user, authLoading, router]);

  // Save new avatar to backend & update local session immediately
  const saveAvatar = async (newAvatarUrl: string) => {
    if (!profile?.id) return;
    try {
      setIsUploading(true);
      const updated = await api.updateUserProfile({ avatar: newAvatarUrl }, profile.id);
      setProfile(updated);

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            parsed.avatar = updated.avatar;
            localStorage.setItem('planzoo_user', JSON.stringify(parsed));
            window.dispatchEvent(new Event('planzoo_auth_changed'));
          } catch {}
        }
      }
      await refreshUser();
      showToast('success', t('Profile photo updated successfully!', 'Profile photo updated successfully!'));
    } catch (err: any) {
      console.error('Failed to update avatar:', err);
      showToast('error', err?.message || t('Failed to update profile photo.', 'Failed to update profile photo.'));
    } finally {
      setIsUploading(false);
    }
  };

  // Handle local image file selection and open framing/crop modal
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('error', t('Please choose an image file (PNG, JPG, WEBP, etc.)', 'Please choose an image file (PNG, JPG, WEBP, etc.)'));
      e.target.value = '';
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      showToast('error', t('Image file is too large (max 20MB)', 'Image file is too large (max 20MB)'));
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const rawDataUrl = event.target?.result as string;
      if (!rawDataUrl) return;
      setCropImageSrc(rawDataUrl);
      setShowCropModal(true);
    };
    reader.onerror = () => {
      showToast('error', t('Failed to read image file.', 'Failed to read image file.'));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Delete profile photo
  const handleDeleteAvatar = async () => {
    if (!profile?.id) return;
    try {
      setIsUploading(true);
      const updated = await api.deleteUserAvatar(profile.id);
      setProfile(updated);

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('planzoo_user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            parsed.avatar = '';
            localStorage.setItem('planzoo_user', JSON.stringify(parsed));
            window.dispatchEvent(new Event('planzoo_auth_changed'));
          } catch {}
        }
      }
      await refreshUser();
      setShowDeleteModal(false);
      showToast('success', t('Profile photo removed successfully.', 'Profile photo removed successfully.'));
    } catch (err: any) {
      console.error('Failed to remove avatar:', err);
      showToast('error', err?.message || t('Failed to delete profile photo.', 'Failed to delete profile photo.'));
    } finally {
      setIsUploading(false);
    }
  };

  if (authLoading || !profile) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <div style={{ height: '380px', borderRadius: 'var(--radius-xl)' }} className="skeleton" />
      </div>
    );
  }

  const hasPhoto = Boolean(profile.avatar && profile.avatar.trim().length > 0);
  const userInitial = (profile.name || 'U').charAt(0).toUpperCase();

  return (
    <div style={{ paddingTop: '36px', paddingBottom: '96px', backgroundColor: '#F8FAFC', minHeight: '80vh' }}>
      <div className="container" style={{ maxWidth: '960px' }}>

        {/* Hidden file input for uploading profile photo */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />

        {/* Toast Notification Alert */}
        {toast && (
          <div
            style={{
              marginBottom: '20px',
              padding: '12px 18px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              backgroundColor: toast.type === 'success' ? '#ECFDF5' : '#FEF2F2',
              border: toast.type === 'success' ? '1px solid #10B981' : '1px solid #EF4444',
              color: toast.type === 'success' ? '#065F46' : '#991B1B',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {toast.type === 'success' ? <Check size={18} color="#059669" /> : <AlertCircle size={18} color="#DC2626" />}
              <span style={{ fontSize: '14px', fontWeight: 600 }}>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '2px' }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Profile Header Card */}
        <div
          style={{
            background: 'linear-gradient(135deg, #252C35 0%, #1A1F26 100%)',
            color: '#FFF',
            borderRadius: '20px',
            padding: '36px',
            boxShadow: '0 10px 25px -5px rgba(37, 44, 53, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '24px',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '22px', flexWrap: 'wrap' }}>
            {/* Profile Photo with interactive Camera badge */}
            <div style={{ position: 'relative', width: '92px', height: '92px', flexShrink: 0 }}>
              {hasPhoto ? (
                <img
                  src={profile.avatar}
                  alt={profile.name}
                  style={{
                    width: '92px',
                    height: '92px',
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '3px solid #D8C6A2',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                    cursor: 'pointer',
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  title={t('Click to change photo', 'Click to change photo')}
                />
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  title={t('Click to upload photo', 'Click to upload photo')}
                  style={{
                    width: '92px',
                    height: '92px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #722F37 0%, #4A1A20 100%)',
                    border: '3px solid #D8C6A2',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#D8C6A2',
                    fontSize: '34px',
                    fontWeight: 600,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  {userInitial}
                </div>
              )}

              {/* Floating Camera Icon Badge */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                title={t('Update profile photo', 'Update profile photo')}
                style={{
                  position: 'absolute',
                  bottom: '0px',
                  right: '0px',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#D8C6A2',
                  color: '#252C35',
                  border: '2.5px solid #1A1F26',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.4)',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isUploading) {
                    e.currentTarget.style.transform = 'scale(1.1)';
                    e.currentTarget.style.backgroundColor = '#FFF';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.backgroundColor = '#D8C6A2';
                }}
              >
                {isUploading ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />}
              </button>
            </div>

            {/* User identity & Photo Controls */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h1 style={{ fontSize: '26px', fontWeight: 600, color: '#FFF', margin: 0 }}>{profile.name}</h1>
                <span
                  style={{
                    backgroundColor: 'rgba(216, 198, 162, 0.2)',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#D8C6A2',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                  }}
                >
                  {profile.role || 'Customer'}
                </span>
                <span
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#D8C6A2',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <ShieldCheck size={12} />
                  <span>{t('Verified Member', 'Verified Member')}</span>
                </span>
              </div>
              <p style={{ fontSize: '13px', color: '#94A3B8', marginTop: '6px', marginBottom: '12px' }}>
                {profile.email}{profile.city ? ` • ${profile.city}` : ''}
              </p>

              {/* Photo Options: Update Photo, URL, Delete Photo */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {/* 1. Update Photo Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 13px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(216, 198, 162, 0.18)',
                    border: '1px solid rgba(216, 198, 162, 0.4)',
                    color: '#F4E7D0',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: isUploading ? 'not-allowed' : 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isUploading) {
                      e.currentTarget.style.backgroundColor = 'rgba(216, 198, 162, 0.32)';
                      e.currentTarget.style.color = '#FFF';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'rgba(216, 198, 162, 0.18)';
                    e.currentTarget.style.color = '#F4E7D0';
                  }}
                >
                  {isUploading ? <Loader2 size={13} className="animate-spin" /> : <Camera size={13} />}
                  <span>{isUploading ? t('Uploading...', 'Uploading...') : t('Update Photo', 'Update Photo')}</span>
                </button>

                {/* 2. Delete Photo Button (only visible/enabled when photo exists) */}
                {hasPhoto && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(true)}
                    disabled={isUploading}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(239, 68, 68, 0.15)',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      color: '#FCA5A5',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: isUploading ? 'not-allowed' : 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      if (!isUploading) {
                        e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)';
                        e.currentTarget.style.color = '#FFF';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                      e.currentTarget.style.color = '#FCA5A5';
                    }}
                  >
                    <Trash2 size={13} />
                    <span>{t('Delete Photo', 'Delete Photo')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Header: Sign Out */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <button
              type="button"
              onClick={handleSignOut}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 18px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.35)',
                color: '#FCA5A5',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.3)';
                e.currentTarget.style.color = '#FFF';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.15)';
                e.currentTarget.style.color = '#FCA5A5';
              }}
            >
              <LogOut size={15} />
              <span>{t('Sign Out', 'Sign Out')}</span>
            </button>
          </div>
        </div>

        {/* Personal Details Card */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: '1px solid #E8E0D5',
            padding: '32px',
            boxShadow: '0 4px 14px rgba(37, 44, 53, 0.04)',
          }}
        >
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#252C35', marginBottom: '24px', letterSpacing: '-0.01em' }}>
            {t('Personal Information', 'Personal Information')}
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '24px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#F8F4EE',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <User size={18} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: '#6E7B8D', display: 'block', marginBottom: '2px' }}>
                  {t('Full Name', 'Full Name')}
                </span>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                  {profile.name}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#F8F4EE',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Mail size={18} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: '#6E7B8D', display: 'block', marginBottom: '2px' }}>
                  {t('Email Address', 'Email Address')}
                </span>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                  {profile.email}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#F8F4EE',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Phone size={18} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: '#6E7B8D', display: 'block', marginBottom: '2px' }}>
                  {t('Phone Number', 'Phone Number')}
                </span>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                  {profile.phone || 'Not provided'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '10px',
                  backgroundColor: '#F8F4EE',
                  color: '#722F37',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <MapPin size={18} />
              </div>
              <div>
                <span style={{ fontSize: '12px', color: '#6E7B8D', display: 'block', marginBottom: '2px' }}>
                  {t('City / Location', 'City / Location')}
                </span>
                <span style={{ fontSize: '15px', fontWeight: 600, color: '#252C35' }}>
                  {profile.city || 'Not specified'}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Confirmation Modal for Delete Photo */}
      {showDeleteModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setShowDeleteModal(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '420px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEE2E2',
                color: '#EF4444',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <Trash2 size={26} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 600, color: '#1F2937', marginBottom: '8px' }}>
              {t('Delete Profile Photo?', 'Delete Profile Photo?')}
            </h3>
            <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '24px', lineHeight: 1.5 }}>
              {t('Are you sure you want to remove your profile photo? Your profile will display your initials instead.', 'Are you sure you want to remove your profile photo? Your profile will display your initials instead.')}
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isUploading}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: '10px',
                  backgroundColor: '#F3F4F6',
                  color: '#4B5563',
                  fontWeight: 600,
                  fontSize: '14px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                {t('Cancel', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleDeleteAvatar}
                disabled={isUploading}
                style={{
                  flex: 1,
                  padding: '11px',
                  borderRadius: '10px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontWeight: 700,
                  fontSize: '14px',
                  border: 'none',
                  cursor: isUploading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                <span>{isUploading ? t('Removing...', 'Removing...') : t('Yes, Delete', 'Yes, Delete')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Frame & Zoom Profile Photo Modal */}
      <ImageCropModal
        isOpen={showCropModal}
        imageSrc={cropImageSrc}
        onClose={() => {
          setShowCropModal(false);
          setCropImageSrc('');
        }}
        onCropComplete={async (cropped) => {
          await saveAvatar(cropped);
        }}
        title={t('Frame & Crop Profile Photo', 'Frame & Crop Profile Photo')}
        subtitle={t('Drag to position and zoom to keep the important part of your photo', 'Drag to position and zoom to keep the important part of your photo')}
      />
    </div>
  );
}
