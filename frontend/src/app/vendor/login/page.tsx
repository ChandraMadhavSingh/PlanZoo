'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sparkles,
  Lock,
  Mail,
  Phone,
  User,
  Building2,
  MapPin,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { UserProfile } from '@/lib/types';
import {
  handleVendorLoggedIn,
  shouldVendorLogoutDueToCustomer,
} from '@/lib/auth-sync';
import PlanZooLogo from '@/components/PlanZooLogo';

function VendorLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Steps: 'initial' -> 'signin' (Image 1) or 'new_user' (Image 2) -> 'register_form'
  const initialStep = searchParams.get('mode') === 'register' ? 'register_form' : 'initial';
  const [step, setStep] = useState<'initial' | 'signin' | 'new_user' | 'register_form'>(initialStep);

  // Common UI State
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);

  // Login Form Fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  // Registration Form Fields
  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);

  // Auto-switch mode if query param changes and check existing session
  useEffect(() => {
    const queryMode = searchParams.get('mode');
    if (queryMode === 'register') {
      setStep('register_form');
    }

    if (typeof window !== 'undefined') {
      const isLogout = searchParams.get('logout') === 'true';
      if (isLogout) {
        localStorage.removeItem('planzoo_vendor_user');
        localStorage.removeItem('planzoo_vendor_token');
        return;
      }

      if (searchParams.get('error') === 'account_deleted') {
        setErrorMessage('Your account was not found in the database. Please sign in or register your business.');
        localStorage.removeItem('planzoo_vendor_user');
        localStorage.removeItem('planzoo_vendor_token');
        return;
      }

      if (searchParams.get('error') === 'switched_to_customer') {
        setInfoMessage('You logged in to Customer Portal with this contact. Automatically logged out from Vendor Studio.');
        localStorage.removeItem('planzoo_vendor_user');
        localStorage.removeItem('planzoo_vendor_token');
        return;
      }

      const existing = localStorage.getItem('planzoo_vendor_user') || localStorage.getItem('planzo_vendor_user');
      const existingToken = localStorage.getItem('planzoo_vendor_token') || localStorage.getItem('planzo_vendor_token');
      const switchMode = searchParams.get('switch') === 'true';
      if (existing && existingToken && existingToken.includes('.') && !switchMode) {
        try {
          const parsed = JSON.parse(existing);
          if (parsed?.id) {
            // Check mutual exclusion against Customer session
            if (shouldVendorLogoutDueToCustomer(parsed)) {
              localStorage.removeItem('planzoo_vendor_user');
              localStorage.removeItem('planzoo_vendor_token');
              setInfoMessage('You logged in to Customer Portal with this contact. Automatically logged out from Vendor Studio.');
              return;
            }

            api.getUserProfile(parsed.id, existingToken).then((liveUser) => {
              if (liveUser && liveUser.id) {
                if (shouldVendorLogoutDueToCustomer(liveUser)) {
                  localStorage.removeItem('planzoo_vendor_user');
                  localStorage.removeItem('planzoo_vendor_token');
                  setInfoMessage('You logged in to Customer Portal with this contact. Automatically logged out from Vendor Studio.');
                  return;
                }
                router.push('/vendor-dashboard');
              } else {
                localStorage.removeItem('planzoo_vendor_user');
                localStorage.removeItem('planzoo_vendor_token');
              }
            }).catch((err: any) => {
              if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
                localStorage.removeItem('planzoo_vendor_user');
                localStorage.removeItem('planzoo_vendor_token');
                return;
              }
              // Network error: preserve existing session and continue to dashboard
              router.push('/vendor-dashboard');
            });
          } else {
            localStorage.removeItem('planzoo_vendor_user');
            localStorage.removeItem('planzoo_vendor_token');
          }
        } catch {
          localStorage.removeItem('planzoo_vendor_user');
          localStorage.removeItem('planzoo_vendor_token');
        }
      }
    }
  }, [searchParams, router]);

  // Step 0: Check identifier in database
  const handleCheckIdentifier = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = loginIdentifier.trim();
    if (!val || isLoading) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const checkRes = await api.checkUser(val);
      if (checkRes.exists) {
        // Matches in database -> 1st image option (Sign in with password)
        setStep('signin');
      } else {
        // Does not match in database -> 2nd image option (It looks like you are new to Planzoo)
        setStep('new_user');
        if (val.includes('@')) {
          setRegEmail(val);
        } else {
          setRegPhone(val);
        }
      }
    } catch (err: any) {
      console.error('Error checking vendor identifier:', err);
      const isNetwork = err?.message === 'Failed to fetch' || err?.message?.toLowerCase().includes('network');
      if (isNetwork) {
        setErrorMessage('Unable to connect to backend server. Please verify your connection or ensure the backend service is running on port 4000.');
      } else {
        setStep('new_user');
        if (val.includes('@')) {
          setRegEmail(val);
        } else {
          setRegPhone(val);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Step 1: Handle Login Submit (Image 1)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const val = loginIdentifier.trim();
    if (!val) {
      setErrorMessage('Please enter your business email or registered phone number.');
      return;
    }
    if (!loginPassword) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.login({
        identifier: val,
        password: loginPassword,
        portal: 'vendor',
      });

      if (res && res.user) {
        // Save vendor session to localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('planzoo_vendor_user', JSON.stringify(res.user));
          localStorage.setItem('planzoo_vendor_token', res.token);
          // Automatically log out Customer Portal if same contact is active there
          handleVendorLoggedIn(res.user);
        }

        setSuccessMessage(`Welcome back, ${res.user.name}! Redirecting to Vendor Studio...`);
        setTimeout(() => {
          router.push('/vendor-dashboard');
        }, 800);
      }
    } catch (err: any) {
      console.error('Vendor login error:', err);
      const friendlyMsg = err?.message === 'Failed to fetch'
        ? 'Unable to connect to backend server. Please ensure the PlanZoo backend service is running on port 4000.'
        : (err?.message || 'Incorrect password. Please verify your credentials or click Forgot password.');
      setErrorMessage(friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2 -> 3: Proceed to Registration Form (Image 2)
  const handleProceedToRegister = () => {
    const val = loginIdentifier.trim();
    if (val.includes('@')) {
      setRegEmail(val);
    } else {
      setRegPhone(val);
    }
    setStep('register_form');
  };

  // Step 3: Handle Registration Submit
  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!businessName.trim() || !contactName.trim() || !regEmail.trim() || !regCity.trim()) {
      setErrorMessage('Please fill in all required fields (marked with *).');
      return;
    }
    if (!regPassword || regPassword.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match. Please ensure both passwords are identical.');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('Please accept the PlanZoo Partner Terms & Conditions to proceed.');
      return;
    }

    setIsLoading(true);

    try {
      const res = await api.register({
        name: contactName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim(),
        city: regCity.trim(),
        role: 'vendor',
        businessName: businessName.trim(),
      });

      if (res && res.user) {
        // Save vendor session to localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('planzoo_vendor_user', JSON.stringify(res.user));
          localStorage.setItem('planzoo_vendor_token', res.token);
          // Automatically log out Customer Portal if same contact is active there
          handleVendorLoggedIn(res.user);
        }

        setSuccessMessage(`Congratulations! ${businessName} has been registered successfully. Launching Vendor Studio...`);
        setTimeout(() => {
          router.push('/vendor-dashboard');
        }, 900);
      }
    } catch (err: any) {
      console.error('Vendor registration error:', err);
      const friendlyMsg = err?.message === 'Failed to fetch'
        ? 'Unable to connect to backend server. Please ensure the PlanZoo backend service is running on port 4000.'
        : (err?.message || 'Registration failed. An account with this email may already exist.');
      setErrorMessage(friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const isEmailIdentifier = loginIdentifier.trim().includes('@');

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#F8F7FF',
        color: '#252C35',
        fontFamily: 'var(--font-sans, system-ui, -apple-system, sans-serif)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '12px 16px',
        overflow: 'hidden',
      }}
    >
      {/* Background ambient lighting */}
      <div
        style={{
          position: 'fixed',
          top: '-10%',
          left: '25%',
          width: '650px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(167, 139, 250, 0.22) 0%, rgba(248, 247, 255, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'fixed',
          bottom: '-10%',
          right: '20%',
          width: '550px',
          height: '450px',
          background: 'radial-gradient(circle, rgba(196, 181, 253, 0.18) 0%, rgba(248, 247, 255, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Main Card Container */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: step === 'register_form' ? '680px' : '440px',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          border: '1px solid #F8F4EE',
          boxShadow: '0 20px 50px -10px rgba(114, 47, 55, 0.12), 0 2px 6px rgba(0, 0, 0, 0.04)',
          padding: step === 'register_form' ? '20px 28px' : '26px 30px',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Top Header / Brand Logo */}
        <div style={{ textAlign: 'center', marginBottom: step === 'register_form' ? '14px' : '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <Link
              href="/"
              style={{ textDecoration: 'none', display: 'inline-flex', justifyContent: 'center', alignItems: 'center' }}
              title="PlanZoo — Your Party Our Operation"
            >
              <PlanZooLogo size="lg" variant="theme" showTagline={true} />
            </Link>

            <span
              style={{
                display: 'inline-block',
                fontSize: '11px',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                backgroundColor: '#F8F4EE',
                color: '#722F37',
                padding: '3px 14px',
                borderRadius: '20px',
                border: '1px solid #E8E0D5',
                marginTop: '10px',
                marginBottom: '10px',
              }}
            >
              Vendor Hub
            </span>
          </div>
          {step !== 'register_form' && (
            <p style={{ fontSize: '12px', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
              Sign in to manage your services, bookings, and customer inquiries
            </p>
          )}
        </div>

        {/* Alerts: Error, Success, Info */}
        {errorMessage && (
          <div
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FCA5A5',
              color: '#DC2626',
              fontSize: '12.5px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#059669',
              fontSize: '12.5px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <CheckCircle2 size={15} style={{ flexShrink: 0 }} />
            <span>{successMessage}</span>
          </div>
        )}

        {infoMessage && (
          <div
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              backgroundColor: '#EFF6FF',
              border: '1px solid #BFDBFE',
              color: '#1D4ED8',
              fontSize: '12.5px',
              marginBottom: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0 }} />
            <span>{infoMessage}</span>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 0: INITIAL ENTRY (Enter Business Email or Mobile)       */}
        {/* ============================================================ */}
        {step === 'initial' && (
          <div>
            <h1
              style={{
                fontSize: '24px',
                fontWeight: 600,
                color: '#252C35',
                lineHeight: 1.25,
                margin: '0 0 14px 0',
                letterSpacing: '-0.01em',
              }}
            >
              Sign in or register<br />business
            </h1>

            <form onSubmit={handleCheckIdentifier}>
              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="vendor-identifier"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#252C35',
                    marginBottom: '5px',
                  }}
                >
                  Enter business email or mobile number
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={16}
                    color="#64748B"
                    style={{ position: 'absolute', left: '12px', top: '11px', pointerEvents: 'none' }}
                  />
                  <input
                    id="vendor-identifier"
                    type="text"
                    autoComplete="username"
                    autoFocus
                    required
                    placeholder="partner@planzoo.in or 9876543210"
                    value={loginIdentifier}
                    onChange={(e) => {
                      setLoginIdentifier(e.target.value);
                      if (errorMessage) setErrorMessage(null);
                    }}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    style={{
                      width: '100%',
                      height: '38px',
                      padding: '7px 12px 7px 36px',
                      fontSize: '13.5px',
                      color: '#252C35',
                      backgroundColor: '#FAF9FF',
                      border: isFocused ? '1.5px solid #722F37' : '1.5px solid #E8E0D5',
                      borderRadius: '8px',
                      outline: 'none',
                      boxShadow: isFocused ? '0 0 0 3px rgba(114, 47, 55, 0.2)' : 'none',
                      transition: 'border-color 0.15s, box-shadow 0.15s',
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !loginIdentifier.trim()}
                style={{
                  width: '100%',
                  height: '38px',
                  background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 50%, #5A232A 100%)',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  cursor: !loginIdentifier.trim() ? 'not-allowed' : isLoading ? 'wait' : 'pointer',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(114, 47, 55, 0.28)',
                  transition: 'opacity 0.15s ease',
                  opacity: !loginIdentifier.trim() ? 0.8 : 1,
                }}
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            <div style={{ textAlign: 'center', borderTop: '1px solid #F8F4EE', paddingTop: '12px' }}>
              <button
                type="button"
                onClick={() => setStep('register_form')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#722F37',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
              >
                Register a new business directly →
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 1: MATCH IN DATABASE -> 1ST IMAGE FORMAT ("Sign in")     */}
        {/* ============================================================ */}
        {step === 'signin' && (
          <div>
            <h1
              style={{
                fontSize: '26px',
                fontWeight: 600,
                color: '#252C35',
                lineHeight: 1.25,
                margin: '0 0 14px 0',
                letterSpacing: '-0.01em',
              }}
            >
              Sign in
            </h1>

            {/* Identifier Display with Change Link */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '13.5px',
                color: '#252C35',
                marginBottom: '18px',
              }}
            >
              <span style={{ fontWeight: 600 }}>{loginIdentifier}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('initial');
                  setLoginPassword('');
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#722F37',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
              >
                Change
              </button>
            </div>

            <form onSubmit={handleLoginSubmit}>
              {/* Password Row: Label & Forgot Password Link */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '5px',
                }}
              >
                <label
                  htmlFor="vendor-signin-password"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#252C35',
                  }}
                >
                  Password
                </label>
                <a
                  href="#forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    setInfoMessage('Password reset instructions have been dispatched if this partner account is registered.');
                  }}
                  style={{
                    fontSize: '12.5px',
                    color: '#722F37',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                  onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                >
                  Forgot password?
                </a>
              </div>

              {/* Password Input Box */}
              <div style={{ position: 'relative', marginBottom: '14px' }}>
                <Lock
                  size={16}
                  color="#64748B"
                  style={{ position: 'absolute', left: '12px', top: '11px', pointerEvents: 'none' }}
                />
                <input
                  id="vendor-signin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  required
                  placeholder="Enter password"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  style={{
                    width: '100%',
                    height: '38px',
                    padding: '7px 36px 7px 36px',
                    fontSize: '13.5px',
                    color: '#252C35',
                    backgroundColor: '#FAF9FF',
                    border: isPasswordFocused ? '1.5px solid #722F37' : '1.5px solid #E8E0D5',
                    borderRadius: '8px',
                    outline: 'none',
                    boxShadow: isPasswordFocused ? '0 0 0 3px rgba(114, 47, 55, 0.2)' : 'none',
                    transition: 'border-color 0.15s, box-shadow 0.15s',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '10px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    padding: '4px',
                    cursor: 'pointer',
                    color: '#64748B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Remember Session */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', color: '#64748B', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ accentColor: '#722F37' }}
                  />
                  <span>Keep me signed in</span>
                </label>
              </div>

              {/* Sign in Button */}
              <button
                type="submit"
                disabled={isLoading || !loginPassword.trim()}
                style={{
                  width: '100%',
                  height: '40px',
                  backgroundColor: '#3D2214',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  cursor: !loginPassword.trim() ? 'not-allowed' : isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'background-color 0.15s ease, opacity 0.15s ease',
                  opacity: !loginPassword.trim() ? 0.8 : 1,
                }}
                onMouseEnter={(e) => {
                  if (loginPassword.trim()) e.currentTarget.style.backgroundColor = '#2E190E';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#3D2214';
                }}
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 2: NO MATCH IN DATABASE -> 2ND IMAGE FORMAT             */}
        {/* ("It looks like you are new to Planzoo")                      */}
        {/* ============================================================ */}
        {step === 'new_user' && (
          <div>
            <h1
              style={{
                fontSize: '25px',
                fontWeight: 600,
                color: '#252C35',
                lineHeight: 1.25,
                margin: '0 0 16px 0',
                letterSpacing: '-0.01em',
              }}
            >
              It looks like you are new to Planzoo
            </h1>

            {/* Identifier Display with Change Link Matching Image 2 */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                color: '#252C35',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontWeight: 600, wordBreak: 'break-all' }}>{loginIdentifier}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('initial');
                  setErrorMessage(null);
                  setInfoMessage(null);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#722F37',
                  fontSize: '14px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'none',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
              >
                Change
              </button>
            </div>

            {/* Dynamic message based on email or mobile */}
            <p
              style={{
                fontSize: '14px',
                color: '#252C35',
                lineHeight: 1.45,
                margin: '0 0 20px 0',
              }}
            >
              {isEmailIdentifier
                ? "Let's register your business using your email"
                : "Let's register your business using your mobile number"}
            </p>

            {/* Proceed Button Matching Image 2 Warm Tone Pill Style */}
            <button
              type="button"
              onClick={handleProceedToRegister}
              style={{
                width: '100%',
                height: '40px',
                backgroundColor: '#9A6945',
                border: 'none',
                borderRadius: '9999px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#0F1111',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#8B5A38';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#9A6945';
              }}
            >
              <span>Proceed to register business</span>
              <ArrowRight size={15} />
            </button>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 3: COMPACT 1-FRAME BUSINESS REGISTRATION FORM           */}
        {/* ============================================================ */}
        {step === 'register_form' && (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h2
                style={{
                  fontSize: '18px',
                  fontWeight: 800,
                  color: '#252C35',
                  margin: 0,
                }}
              >
                Register Business
              </h2>
              <button
                type="button"
                onClick={() => setStep('initial')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#722F37',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: 0,
                }}
              >
                <ArrowLeft size={13} />
                <span>Back to sign in</span>
              </button>
            </div>

            <form onSubmit={handleRegisterSubmit}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
                {/* Row 1: Business Name & Owner Name (2 Cols) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Company / Business Name *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Building2 size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Grand Heritage Banquets"
                        value={businessName}
                        onChange={(e) => setBusinessName(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 12px 8px 32px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Lead Partner / Owner Name *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <User size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Vikramaditya Singhania"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 12px 8px 32px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Row 2: Business Email & Phone (2 Cols) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Business Email *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                      <input
                        type="email"
                        required
                        placeholder="partner@heritage.in"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 12px 8px 32px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Phone / WhatsApp *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        required
                        placeholder="+91 98765 43210"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 12px 8px 32px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Row 3: Base City, Password & Confirm Password (3 Cols) */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1fr', gap: '10px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Base City *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <MapPin size={15} color="#64748B" style={{ position: 'absolute', left: '10px', top: '10px', pointerEvents: 'none' }} />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Mumbai, Delhi"
                        value={regCity}
                        onChange={(e) => setRegCity(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 10px 8px 30px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Create Password *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        placeholder="Min 6 chars"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 28px 8px 10px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '9px',
                          background: 'none',
                          border: 'none',
                          color: '#64748B',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {showRegPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#252C35', marginBottom: '3px' }}>
                      Confirm Password *
                    </label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showRegConfirmPassword ? 'text' : 'password'}
                        required
                        placeholder="Confirm"
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: regConfirmPassword && regPassword !== regConfirmPassword ? '1.5px solid #EF4444' : '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '8px 28px 8px 10px',
                          color: '#252C35',
                          fontSize: '12.5px',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '9px',
                          background: 'none',
                          border: 'none',
                          color: '#64748B',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {showRegConfirmPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>
                </div>

                {regConfirmPassword && regPassword !== regConfirmPassword && (
                  <span style={{ fontSize: '11px', color: '#EF4444', marginTop: '-4px', display: 'block' }}>
                    ⚠️ Passwords do not match
                  </span>
                )}

                {/* Terms Checkbox */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '11.5px', color: '#64748B', cursor: 'pointer', marginTop: '1px' }}>
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => setTermsAccepted(e.target.checked)}
                    style={{ accentColor: '#722F37', width: '13px', height: '13px' }}
                  />
                  <span>
                    I agree to PlanZoo Partner Terms with <strong>0% upfront onboarding fees</strong>.
                  </span>
                </label>

                {/* Submit Registration */}
                <button
                  type="submit"
                  disabled={isLoading}
                  style={{
                    width: '100%',
                    marginTop: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 50%, #5A232A 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: '9px',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: isLoading ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 18px rgba(114, 47, 55, 0.28)',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {isLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Registering Business...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      <span>Create Vendor Account & Launch</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VendorLoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#F8F7FF', color: '#252C35', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Vendor Studio...</div>}>
      <VendorLoginContent />
    </Suspense>
  );
}
