'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Settings as SettingsIcon,
  User,
  Mail,
  Phone,
  MapPin,
  Bell,
  Shield,
  Lock,
  Globe,
  CheckCircle2,
  Save,
  ChevronRight,
  Sparkles,
  Smartphone,
  Eye,
  EyeOff,
  DollarSign,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { City, UserProfile } from '@/lib/types';
import SearchableCitySelect from '@/components/SearchableCitySelect';

export default function SettingsPage() {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security'>('profile');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [dbCities, setDbCities] = useState<City[]>([]);
  const [address, setAddress] = useState('');
  const [budgetTier, setBudgetTier] = useState('Grand / Premium (₹5 - ₹15 Lakhs)');
  const [existingEventTypes, setExistingEventTypes] = useState<string[]>([]);
  const [existingPreferredCities, setExistingPreferredCities] = useState<string[]>([]);

  // Notification states
  const [emailNotifs, setEmailNotifs] = useState(true);
  const [waNotifs, setWaNotifs] = useState(true);
  const [smsNotifs, setSmsNotifs] = useState(false);
  const [promoNotifs, setPromoNotifs] = useState(true);

  // Security states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorAuth, setTwoFactorAuth] = useState(false);

  // App preferences
  const [language, setLanguage] = useState('English');
  const [currency, setCurrency] = useState('INR (₹)');
  const [theme, setTheme] = useState('Light');

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const [isVendorAccount, setIsVendorAccount] = useState(false);

  useEffect(() => {
    let vendorData: any = null;
    if (typeof window !== 'undefined') {
      const storedVendor = localStorage.getItem('planzoo_vendor_user');
      if (storedVendor) {
        try {
          vendorData = JSON.parse(storedVendor);
          if (vendorData?.id) {
            router.replace('/vendor-dashboard?tab=settings');
            return;
          }
        } catch {}
      }
    }

    api.getCitiesList().then((list) => {
      if (Array.isArray(list)) setDbCities(list);
    }).catch(() => {});

    if (vendorData) {
      setName(vendorData.name || '');
      setEmail(vendorData.email || '');
      setPhone(vendorData.phone || '');
      setAddress(vendorData.address || vendorData.preferences?.businessName || '');
      setCity(vendorData.city || '');
    } else if (user?.id) {
      api.getUserProfile(user.id).then((data) => {
        if (data) {
          setName(data.name || '');
          setEmail(data.email || '');
          setPhone(data.phone || '');
          setAddress(data.address || '');
          setCity(data.city || '');
          if (data.preferences) {
            setBudgetTier(data.preferences.budgetTier || 'Grand / Premium (₹5 - ₹15 Lakhs)');
            setExistingEventTypes(Array.isArray(data.preferences.eventTypes) ? data.preferences.eventTypes : []);
            setExistingPreferredCities(Array.isArray(data.preferences.preferredCities) ? data.preferences.preferredCities : []);
            setTwoFactorAuth(Boolean((data.preferences as any).twoFactorAuth));
            if (data.preferences.notifications) {
              setEmailNotifs(data.preferences.notifications.email);
              setWaNotifs(data.preferences.notifications.whatsapp);
              setSmsNotifs(data.preferences.notifications.sms);
            }
          }
        }
      });
    } else {
      setName('');
      setEmail('');
      setPhone('');
      setCity('');
      setAddress('');
    }
  }, [user]);

  const handleSaveSettings = async (e?: React.FormEvent, overrideTwoFactor?: boolean) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);
    const nextTwoFactor = overrideTwoFactor !== undefined ? overrideTwoFactor : twoFactorAuth;

    try {
      const updatedPreferredCities = city
        ? Array.from(new Set([city, ...existingPreferredCities.filter(Boolean)]))
        : existingPreferredCities;
      const mergedPrefs: any = {
        budgetTier,
        eventTypes: existingEventTypes,
        preferredCities: updatedPreferredCities,
        twoFactorAuth: nextTwoFactor,
        notifications: {
          email: emailNotifs,
          whatsapp: waNotifs,
          sms: smsNotifs,
        },
      };

      if (typeof window !== 'undefined') {
        const storedVendor = localStorage.getItem('planzoo_vendor_user');
        if (storedVendor) {
          try {
            const v = JSON.parse(storedVendor);
            const updated = { ...v, name, email, phone, address, city, preferences: mergedPrefs };
            localStorage.setItem('planzoo_vendor_user', JSON.stringify(updated));
          } catch {}
        }
      }

      if (user?.id) {
        await api.updateUserProfile(
          {
            name,
            email,
            phone,
            address,
            city,
            preferences: mergedPrefs,
          },
          user.id
        );
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3500);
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
    if (!user?.id) {
      setPasswordError('Please sign in to update your password.');
      return;
    }
    setSaving(true);
    try {
      await api.updateUserProfile({ currentPassword, password: newPassword }, user.id);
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
    <div style={{ backgroundColor: '#F8FAFC', minHeight: '90vh', padding: '36px 0 80px' }}>
      <div className="container" style={{ maxWidth: '1060px', margin: '0 auto', padding: '0 16px' }}>
        {/* Breadcrumb Navigation */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#64748B', marginBottom: '20px' }}>
          <Link href="/" style={{ color: '#64748B', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          {isVendorAccount ? (
            <Link href="/vendor-dashboard" style={{ color: '#64748B', textDecoration: 'none' }}>Vendor Dashboard</Link>
          ) : (
            <Link href="/profile" style={{ color: '#64748B', textDecoration: 'none' }}>Account</Link>
          )}
          <ChevronRight size={14} />
          <span style={{ color: '#1E293B', fontWeight: 600 }}>Settings</span>
        </div>

        {/* Page Title */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <SettingsIcon size={22} />
              </div>
              <div>
                <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#252C35', margin: 0 }}>Settings</h1>
                <p style={{ fontSize: '13px', color: '#6E7B8D', margin: '2px 0 0' }}>
                  Manage your account settings, communication preferences, and security
                </p>
              </div>
            </div>
          </div>

          {savedSuccess && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#ECFDF5', border: '1px solid #A7F3D0', color: '#065F46', padding: '8px 14px', borderRadius: '8px', fontSize: '13px', fontWeight: 600 }}>
              <CheckCircle2 size={16} color="#059669" />
              Settings saved successfully!
            </div>
          )}
        </div>

        {!isLoggedIn && (
          <div style={{ backgroundColor: '#FAF6F0', border: '1px solid #E8E0D5', padding: '14px 18px', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={20} color="#722F37" />
              <span style={{ fontSize: '13px', color: '#252C35', fontWeight: 500 }}>
                You are currently viewing settings as a guest. Log in to sync across all your devices.
              </span>
            </div>
            <Link
              href="/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#722F37',
                color: '#FFF',
                padding: '7px 14px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <LogIn size={14} /> Log In
            </Link>
          </div>
        )}

        {/* Settings Layout Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '24px', alignItems: 'start' }} className="settings-layout-grid">
          {/* Navigation Sidebar */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8E0D5', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }} className="settings-sidebar-nav">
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
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: isActive ? '#F8F4EE' : 'transparent',
                    color: isActive ? '#722F37' : '#252C35',
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.15s ease',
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
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', padding: '28px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }} className="settings-content-area">
            {/* Tab 1: Profile & Account */}
            {activeTab === 'profile' && (
              <div>
                <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#0F172A', margin: 0 }}>Account & Profile Details</h2>
                </div>

                <form onSubmit={handleSaveSettings} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="responsive-form-grid-2">
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          fontSize: '14px',
                          outline: 'none',
                        }}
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
                        placeholder="e.g. priya@gmail.com"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1px solid #CBD5E1',
                          fontSize: '14px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="responsive-form-grid-2">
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
                        }}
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
                      Default Billing & Delivery Address
                    </label>
                    <textarea
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="e.g. 402, Sea Breeze Apts, Bandra West, Mumbai 400050"
                      style={{
                        width: '100%',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '14px',
                        outline: 'none',
                        fontFamily: 'inherit',
                      }}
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
                        padding: '10px 20px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 700,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        opacity: saving ? 0.7 : 1,
                      }}
                    >
                      <Save size={16} />
                      {saving ? 'Saving Changes...' : 'Save Settings'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Tab 2: Notifications */}
            {activeTab === 'notifications' && (
              <div>
                <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#0F172A', margin: 0 }}>Notification Preferences</h2>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {[
                    {
                      title: 'Email Notifications',
                      desc: 'Receive order invoices, receipts, and booking confirmations via email.',
                      checked: emailNotifs,
                      toggle: () => setEmailNotifs(!emailNotifs),
                      icon: Mail,
                    },
                    {
                      title: 'WhatsApp Real-Time Alerts',
                      desc: 'Instant chat messages from assigned vendors, booking milestones, and payment reminders on WhatsApp.',
                      checked: waNotifs,
                      toggle: () => setWaNotifs(!waNotifs),
                      icon: Smartphone,
                    },
                    {
                      title: 'SMS Alerts',
                      desc: 'Critical security alerts, OTP logins, and day-of-event vendor arrival alerts.',
                      checked: smsNotifs,
                      toggle: () => setSmsNotifs(!smsNotifs),
                      icon: Bell,
                    },
                    {
                      title: 'Deals & Promotional Offers',
                      desc: 'Exclusive seasonal vendor discounts, wedding expo passes, and cashback rewards.',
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
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                          backgroundColor: item.checked ? '#F8FAFC' : '#FFF',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '8px', backgroundColor: '#F8F4EE', color: '#722F37', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <Icon size={18} />
                          </div>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35' }}>{item.title}</div>
                            <div style={{ fontSize: '13px', color: '#6E7B8D', marginTop: '2px', maxWidth: '480px' }}>{item.desc}</div>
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
                        padding: '10px 20px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 700,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        opacity: saving ? 0.7 : 1,
                      }}
                    >
                      <Save size={16} />
                      {saving ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Security & Login */}
            {activeTab === 'security' && (
              <div>
                <div style={{ borderBottom: '1px solid #F1F5F9', paddingBottom: '16px', marginBottom: '24px' }}>
                  <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#0F172A', margin: 0 }}>Security & Authentication</h2>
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
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }} className="responsive-form-grid-2">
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
                        }}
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
                        }}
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
                      {showPassword ? 'Hide Passwords' : 'Show Passwords'}
                    </button>

                    <button
                      type="submit"
                      disabled={saving}
                      style={{
                        backgroundColor: '#722F37',
                        color: '#FFF',
                        border: 'none',
                        padding: '10px 20px',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 700,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        opacity: saving ? 0.7 : 1,
                      }}
                    >
                      Update Password
                    </button>
                  </div>
                </form>

                <div style={{ borderTop: '1px solid #E8E0D5', paddingTop: '24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px', borderRadius: '8px', border: '1px solid #E8E0D5', backgroundColor: '#F8F4EE' }}>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35' }}>Two-Factor Authentication (2FA)</div>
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
    </div>
  );
}
