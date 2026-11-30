'use client';

import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  User,
  Mail,
  Phone,
  MapPin,
  Bell,
  Shield,
  Lock,
  CheckCircle2,
  Save,
  Sparkles,
  Smartphone,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { City } from '@/lib/types';
import { useLanguage } from '@/lib/language';
import SearchableCitySelect from '@/components/SearchableCitySelect';

interface VendorSettingsSectionProps {
  vendorUser: any;
  onVendorUserUpdate?: (updatedUser: any) => void;
}

export default function VendorSettingsSection({
  vendorUser,
  onVendorUserUpdate,
}: VendorSettingsSectionProps) {
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security'>('profile');

  // Form states
  const [name, setName] = useState(vendorUser?.name || '');
  const [email, setEmail] = useState(vendorUser?.email || '');
  const [phone, setPhone] = useState(vendorUser?.phone || '');
  const [city, setCity] = useState(vendorUser?.city || '');
  const [dbCities, setDbCities] = useState<City[]>([]);
  const [address, setAddress] = useState(vendorUser?.address || '');

  // Notification states
  const [emailNotifs, setEmailNotifs] = useState(vendorUser?.preferences?.notifications?.email ?? true);
  const [waNotifs, setWaNotifs] = useState(vendorUser?.preferences?.notifications?.whatsapp ?? true);
  const [smsNotifs, setSmsNotifs] = useState(vendorUser?.preferences?.notifications?.sms ?? false);
  const [promoNotifs, setPromoNotifs] = useState(vendorUser?.preferences?.notifications?.promo ?? true);

  // Security states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(Boolean(vendorUser?.preferences?.twoFactorAuth));

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [successMessage, setSuccessMessage] = useState('Settings saved successfully!');

  // Load live cities & sync with live vendorUser
  useEffect(() => {
    api.getCitiesList().then((list) => {
      if (Array.isArray(list)) setDbCities(list);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (vendorUser) {
      setName(vendorUser.name || '');
      setEmail(vendorUser.email || '');
      setPhone(vendorUser.phone || '');
      setCity(vendorUser.city || '');
      setAddress(vendorUser.address || '');
      setTwoFactorAuth(Boolean(vendorUser.preferences?.twoFactorAuth));
      if (vendorUser.preferences?.notifications) {
        setEmailNotifs(vendorUser.preferences.notifications.email ?? true);
        setWaNotifs(vendorUser.preferences.notifications.whatsapp ?? true);
        setSmsNotifs(vendorUser.preferences.notifications.sms ?? false);
        setPromoNotifs(vendorUser.preferences.notifications.promo ?? true);
      }
    }
  }, [vendorUser]);

  const handleSaveSettings = async (e?: React.FormEvent, overrideTwoFactor?: boolean) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const nextTwoFactor = overrideTwoFactor !== undefined ? overrideTwoFactor : twoFactorAuth;
      const mergedPrefs = {
        ...(vendorUser?.preferences || {}),
        twoFactorAuth: nextTwoFactor,
        notifications: {
          email: emailNotifs,
          whatsapp: waNotifs,
          sms: smsNotifs,
          promo: promoNotifs,
        },
      };

      let updatedData: any = null;
      if (vendorUser?.id) {
        updatedData = await api.updateUserProfile(
          {
            name,
            email,
            phone,
            city,
            address,
            preferences: mergedPrefs,
          },
          vendorUser.id
        );
      }

      if (typeof window !== 'undefined') {
        const storedVendor = localStorage.getItem('planzoo_vendor_user');
        if (storedVendor) {
          try {
            const v = JSON.parse(storedVendor);
            const updated = {
              ...v,
              name,
              email,
              phone,
              address,
              city,
              preferences: mergedPrefs,
            };
            localStorage.setItem('planzoo_vendor_user', JSON.stringify(updated));
          } catch {}
        }

        const storedUser = localStorage.getItem('planzoo_user');
        if (storedUser) {
          try {
            const u = JSON.parse(storedUser);
            if (u.id === vendorUser?.id) {
              const updated = {
                ...u,
                name,
                email,
                phone,
                address,
                city,
                preferences: mergedPrefs,
              };
              localStorage.setItem('planzoo_user', JSON.stringify(updated));
            }
          } catch {}
        }
        window.dispatchEvent(new Event('planzoo_auth_changed'));
      }

      if (onVendorUserUpdate && updatedData) {
        onVendorUserUpdate(updatedData);
      }

      setSuccessMessage('Settings saved successfully!');
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      console.error('Error saving vendor settings:', err);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!currentPassword.trim()) {
      setPasswordError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      if (vendorUser?.id) {
        await api.updateUserProfile({ currentPassword, password: newPassword }, vendorUser.id);
      }
      setSuccessMessage('Password updated successfully!');
      setSavedSuccess(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSavedSuccess(false), 3500);
    } catch (err: any) {
      setPasswordError(err?.message || 'Failed to update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: '1060px', margin: '0 auto', paddingBottom: '80px' }}>
      {/* Page Title & Status */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '28px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#F8F4EE',
              color: '#722F37',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SettingsIcon size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#252C35', margin: 0 }}>
              {t('Settings', 'Settings')}
            </h1>
            <p style={{ fontSize: '13px', color: '#64748B', margin: '2px 0 0' }}>
              {t('Manage your account settings, communication preferences, and security', 'Manage your account settings, communication preferences, and security')}
            </p>
          </div>
        </div>

        {savedSuccess && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              padding: '8px 16px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 600,
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.1)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <CheckCircle2 size={16} color="#059669" />
            <span>{successMessage}</span>
          </div>
        )}
      </div>

      {/* Settings Layout Grid: Sidebar Tabs + Content Area */}
      <div
        className="settings-layout-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '260px 1fr',
          gap: '24px',
          alignItems: 'start',
        }}
      >
        {/* Navigation Sidebar */}
        <div
          className="settings-sidebar-nav"
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E8E0D5',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
            boxShadow: '0 2px 8px rgba(37, 44, 53, 0.03)',
          }}
        >
          {[
            { id: 'profile', label: 'Account & Profile', icon: User, desc: 'Name, email, contact & address' },
            { id: 'notifications', label: 'Notifications', icon: Bell, desc: 'Email, WhatsApp & SMS alerts' },
            { id: 'security', label: 'Security & Login', icon: Shield, desc: 'Password & two-factor auth' },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: isActive ? '#F8F4EE' : 'transparent',
                  color: isActive ? '#722F37' : '#252C35',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = '#F8FAFC';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <Icon size={18} color={isActive ? '#722F37' : '#6E7B8D'} />
                <div>
                  <div style={{ fontSize: '14px', fontWeight: isActive ? 700 : 600 }}>{tab.label}</div>
                  <div style={{ fontSize: '11px', color: '#6E7B8D' }}>{tab.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Settings Content Area */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: '1px solid #E8E0D5',
            padding: '28px',
            boxShadow: '0 4px 14px rgba(37, 44, 53, 0.04)',
          }}
        >
          {/* Tab 1: Profile & Account */}
          {activeTab === 'profile' && (
            <div>
              <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                  Account & Profile Details
                </h2>
              </div>

              <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Chandra Singh"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        color: '#1E293B',
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. vendor@planzoo.in"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        color: '#1E293B',
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Mobile Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        color: '#1E293B',
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Primary City
                    </label>
                    <SearchableCitySelect
                      value={city}
                      onChange={(val) => setCity(val)}
                      dbCities={dbCities}
                      placeholder="Select or type city..."
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Default Business & Billing Address
                  </label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 101 Business Hub, Bandra West, Mumbai 400050"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '14px',
                      outline: 'none',
                      fontFamily: 'inherit',
                      color: '#1E293B',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#722F37',
                      color: '#FFF',
                      border: 'none',
                      padding: '10px 22px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.7 : 1,
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#59242B')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                  >
                    <Save size={16} />
                    <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Tab 2: Notifications */}
          {activeTab === 'notifications' && (
            <div>
              <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                  Notification Preferences
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {[
                  {
                    title: 'Email Notifications',
                    desc: 'Receive booking requests, payment settlements, and inquiry alerts via email.',
                    checked: emailNotifs,
                    toggle: () => setEmailNotifs(!emailNotifs),
                    icon: Mail,
                  },
                  {
                    title: 'WhatsApp Real-Time Alerts',
                    desc: 'Instant direct chat messages from customers and appointment notifications on WhatsApp.',
                    checked: waNotifs,
                    toggle: () => setWaNotifs(!waNotifs),
                    icon: Smartphone,
                  },
                  {
                    title: 'SMS Alerts',
                    desc: 'Critical security alerts, OTP logins, and urgent event booking alerts.',
                    checked: smsNotifs,
                    toggle: () => setSmsNotifs(!smsNotifs),
                    icon: Bell,
                  },
                  {
                    title: 'Deals & Promotional Offers',
                    desc: 'Exclusive vendor spotlight opportunities, platform updates, and partner rewards.',
                    checked: promoNotifs,
                    toggle: () => setPromoNotifs(!promoNotifs),
                    icon: Sparkles,
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        padding: '16px',
                        borderRadius: '10px',
                        border: '1px solid #E8E0D5',
                        backgroundColor: item.checked ? '#FDFBF9' : '#FFF',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            backgroundColor: '#F8F4EE',
                            color: '#722F37',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <Icon size={18} />
                        </div>
                        <div>
                          <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35' }}>{item.title}</div>
                          <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '2px', maxWidth: '480px' }}>
                            {item.desc}
                          </div>
                        </div>
                      </div>

                      <label style={{ position: 'relative', display: 'inline-block', width: '46px', height: '24px', cursor: 'pointer', flexShrink: 0 }}>
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={item.toggle}
                          style={{ opacity: 0, width: 0, height: 0 }}
                        />
                        <span
                          style={{
                            position: 'absolute',
                            cursor: 'pointer',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            backgroundColor: item.checked ? '#722F37' : '#E8E0D5',
                            transition: '0.2s',
                            borderRadius: '24px',
                          }}
                        >
                          <span
                            style={{
                              position: 'absolute',
                              content: '""',
                              height: '18px',
                              width: '18px',
                              left: item.checked ? '24px' : '3px',
                              bottom: '3px',
                              backgroundColor: 'white',
                              transition: '0.2s',
                              borderRadius: '50%',
                            }}
                          />
                        </span>
                      </label>
                    </div>
                  );
                })}

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handleSaveSettings()}
                    disabled={saving}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      backgroundColor: '#722F37',
                      color: '#FFF',
                      border: 'none',
                      padding: '10px 22px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.7 : 1,
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#59242B')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                  >
                    <Save size={16} />
                    <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Security & Login */}
          {activeTab === 'security' && (
            <div>
              <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                  Security & Authentication
                </h2>
              </div>

              <form onSubmit={handlePasswordChange} style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '32px' }}>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1E293B', margin: 0 }}>Change Password</h3>

                {passwordError && (
                  <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '13px' }}>
                    {passwordError}
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Current Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '14px',
                      outline: 'none',
                      color: '#1E293B',
                    }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                    onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      New Password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        color: '#1E293B',
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                      Confirm New Password
                    </label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        color: '#1E293B',
                      }}
                      onFocus={(e) => (e.currentTarget.style.borderColor = '#722F37')}
                      onBlur={(e) => (e.currentTarget.style.borderColor = '#CBD5E1')}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'none',
                      border: 'none',
                      color: '#64748B',
                      fontSize: '13px',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    <span>{showPassword ? 'Hide Passwords' : 'Show Passwords'}</span>
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    style={{
                      backgroundColor: '#722F37',
                      color: '#FFF',
                      border: 'none',
                      padding: '10px 22px',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: saving ? 'not-allowed' : 'pointer',
                      opacity: saving ? 0.7 : 1,
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#59242B')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#722F37')}
                  >
                    <span>Update Password</span>
                  </button>
                </div>
              </form>

              <div style={{ borderTop: '1px solid #E8E0D5', paddingTop: '24px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '16px',
                    borderRadius: '10px',
                    border: '1px solid #E8E0D5',
                    backgroundColor: '#F8F4EE',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35' }}>
                      Two-Factor Authentication (2FA)
                    </div>
                    <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '2px' }}>
                      Require an OTP sent to your registered mobile number for every login.
                    </div>
                  </div>
                  <label style={{ position: 'relative', display: 'inline-block', width: '46px', height: '24px', cursor: 'pointer', flexShrink: 0 }}>
                    <input
                      type="checkbox"
                      checked={twoFactorAuth}
                      onChange={() => {
                        const next = !twoFactorAuth;
                        setTwoFactorAuth(next);
                        handleSaveSettings(undefined, next);
                      }}
                      style={{ opacity: 0, width: 0, height: 0 }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        cursor: 'pointer',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: twoFactorAuth ? '#722F37' : '#E8E0D5',
                        transition: '0.2s',
                        borderRadius: '24px',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          content: '""',
                          height: '18px',
                          width: '18px',
                          left: twoFactorAuth ? '24px' : '3px',
                          bottom: '3px',
                          backgroundColor: 'white',
                          transition: '0.2s',
                          borderRadius: '50%',
                        }}
                      />
                    </span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

