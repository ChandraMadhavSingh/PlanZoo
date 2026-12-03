'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import PlanZooLogo from '@/components/PlanZooLogo';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/';
  const redirectUrl = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/';
  const { login } = useAuth();

  // Steps: 'initial' -> 'signin' (Image 1) or 'new_user' (Image 2)
  const [step, setStep] = useState<'initial' | 'signin' | 'new_user'>('initial');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordFocused, setIsPasswordFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    document.title = 'Sign in or create account | planzoo';
    if (searchParams.get('error') === 'switched_to_vendor') {
      setInfoMessage('You logged in to Vendor Studio with this contact. Automatically logged out from Customer Portal.');
    }
  }, [searchParams]);

  // Step 0: Check identifier in database
  const handleCheckIdentifier = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = identifier.trim();
    if (!val || loading) return;

    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const checkRes = await api.checkUser(val);
      if (checkRes.exists) {
        // Matches in database -> proceed with 1st image option (Sign in with password)
        setStep('signin');
      } else {
        // Does not match in database -> proceed with 2nd image option (New to Planzoo)
        setStep('new_user');
      }
    } catch (err: any) {
      console.error('Error checking identifier:', err);
      const isNetwork = err?.message === 'Failed to fetch' || err?.message?.toLowerCase().includes('network');
      if (isNetwork) {
        setError('Unable to connect to backend server. Please verify your connection or ensure the backend service is running on port 4000.');
      } else if (err?.status === 429 || (err?.status && err.status >= 400)) {
        setError(err.message || 'Unable to verify your account right now. Please try again shortly.');
      } else {
        setStep('new_user');
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Submit password for existing account (Image 1)
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = identifier.trim();
    if (!val || !password.trim() || loading) return;

    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      await login(val, password.trim());
      router.push(redirectUrl);
    } catch (err: any) {
      console.error('Login error:', err);
      setError(err?.message || 'Incorrect password. Please try again or click Forgot password.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Navigate to registration (Image 2)
  const handleProceedToCreateAccount = () => {
    const val = identifier.trim();
    const isEmail = val.includes('@');
    const param = isEmail
      ? `email=${encodeURIComponent(val)}`
      : `phone=${encodeURIComponent(val)}`;
    const redirectParam = redirectUrl !== '/' ? `&redirect=${encodeURIComponent(redirectUrl)}` : '';
    router.push(`/signup?${param}&identifier=${encodeURIComponent(val)}${redirectParam}`);
  };

  const isEmailIdentifier = identifier.trim().includes('@');

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 120px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
        backgroundColor: '#FFFFFF',
      }}
    >
      {/* Top Logo */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'inline-block' }} title="PlanZoo — Your Party Our Operation">
          <PlanZooLogo size="lg" variant="theme" showTagline={true} />
        </Link>
      </div>

      {/* Main Authentication Card */}
      <div
        style={{
          width: '100%',
          maxWidth: '350px',
          backgroundColor: '#FFFFFF',
          borderRadius: '8px',
          border: '1px solid #D5D9D9',
          padding: '24px 26px 24px 26px',
          boxShadow: 'none',
        }}
      >
        {/* Alerts: Error or Info */}
        {error && (
          <div
            style={{
              padding: '8px 12px',
              marginBottom: '14px',
              borderRadius: '4px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#DC2626',
              fontSize: '12.5px',
              lineHeight: 1.4,
            }}
          >
            {error}
          </div>
        )}

        {infoMessage && (
          <div
            style={{
              padding: '8px 12px',
              marginBottom: '14px',
              borderRadius: '4px',
              backgroundColor: '#EFF6FF',
              border: '1px solid #BFDBFE',
              color: '#1D4ED8',
              fontSize: '12.5px',
              lineHeight: 1.4,
            }}
          >
            {infoMessage}
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 0: INITIAL ENTRY (Enter Mobile Number or Email)        */}
        {/* ============================================================ */}
        {step === 'initial' && (
          <div>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: 500,
                color: '#0F1111',
                lineHeight: 1.25,
                margin: '0 0 16px 0',
                fontFamily: 'inherit',
                letterSpacing: '-0.01em',
              }}
            >
              Sign in or create<br />account
            </h1>

            <form onSubmit={handleCheckIdentifier}>
              <div style={{ marginBottom: '16px' }}>
                <label
                  htmlFor="planzoo-identifier"
                  style={{
                    display: 'block',
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#0F1111',
                    marginBottom: '5px',
                  }}
                >
                  Enter mobile number or email
                </label>
                <input
                  id="planzoo-identifier"
                  type="text"
                  autoComplete="username"
                  autoFocus
                  required
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError('');
                  }}
                  onFocus={() => setIsFocused(true)}
                  onBlur={() => setIsFocused(false)}
                  style={{
                    width: '100%',
                    height: '34px',
                    padding: '6px 10px',
                    fontSize: '13.5px',
                    color: '#0F1111',
                    backgroundColor: '#FFFFFF',
                    border: isFocused ? '1px solid #4A7A9A' : '1px solid #888C8C',
                    borderRadius: '4px',
                    outline: 'none',
                    boxShadow: isFocused ? '0 0 0 3px rgba(112, 160, 192, 0.35)' : 'none',
                    transition: 'border-color 0.15s, box-shadow 0.15s',
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={loading || !identifier.trim()}
                style={{
                  width: '100%',
                  height: '36px',
                  backgroundColor: '#7A4422',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                  cursor: !identifier.trim() ? 'not-allowed' : loading ? 'wait' : 'pointer',
                  marginBottom: '16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.15s ease, opacity 0.15s ease',
                  opacity: !identifier.trim() ? 0.8 : 1,
                }}
                onMouseEnter={(e) => {
                  if (identifier.trim()) e.currentTarget.style.backgroundColor = '#6E3A1A';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#7A4422';
                }}
              >
                {loading ? 'Please wait...' : 'Continue'}
              </button>
            </form>

            <p
              style={{
                fontSize: '12px',
                color: '#0F1111',
                lineHeight: 1.5,
                margin: 0,
              }}
            >
              By continuing, you agree to Planzoo&apos;s{' '}
              <Link
                href="/terms"
                style={{
                  color: '#0066C0',
                  textDecoration: 'underline',
                }}
              >
                Conditions of Use
              </Link>{' '}
              and{' '}
              <Link
                href="/privacy"
                style={{
                  color: '#0066C0',
                  textDecoration: 'underline',
                }}
              >
                Privacy Notice
              </Link>
              .
            </p>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 1: MATCH IN DATABASE -> 1ST IMAGE OPTION ("Sign in")     */}
        {/* ============================================================ */}
        {step === 'signin' && (
          <div>
            <h1
              style={{
                fontSize: '28px',
                fontWeight: 500,
                color: '#0F1111',
                lineHeight: 1.25,
                margin: '0 0 14px 0',
                fontFamily: 'inherit',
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
                color: '#0F1111',
                marginBottom: '18px',
              }}
            >
              <span style={{ fontWeight: 500 }}>{identifier}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('initial');
                  setPassword('');
                  setError('');
                  setInfoMessage('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0066C0',
                  fontSize: '13.5px',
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

            <form onSubmit={handlePasswordSubmit}>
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
                  htmlFor="planzoo-signin-password"
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    color: '#0F1111',
                  }}
                >
                  Password
                </label>
                <a
                  href="#forgot-password"
                  onClick={(e) => {
                    e.preventDefault();
                    setInfoMessage('Self-service password reset is not available yet. Please contact PlanZoo support to reset your password.');
                  }}
                  style={{
                    fontSize: '13px',
                    color: '#0066C0',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.textDecoration = 'underline')}
                  onMouseLeave={(e) => (e.currentTarget.style.textDecoration = 'none')}
                >
                  Forgot password?
                </a>
              </div>

              {/* Password Input Box */}
              <div style={{ position: 'relative', marginBottom: '18px' }}>
                <input
                  id="planzoo-signin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoFocus
                  required
                  placeholder=""
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  onFocus={() => setIsPasswordFocused(true)}
                  onBlur={() => setIsPasswordFocused(false)}
                  style={{
                    width: '100%',
                    height: '36px',
                    padding: '6px 36px 6px 10px',
                    fontSize: '14px',
                    color: '#0F1111',
                    backgroundColor: '#FFFFFF',
                    border: isPasswordFocused ? '1px solid #4A7A9A' : '1px solid #888C8C',
                    borderRadius: '4px',
                    outline: 'none',
                    boxShadow: isPasswordFocused ? '0 0 0 3px rgba(112, 160, 192, 0.35)' : 'none',
                    transition: 'border-color 0.15s, box-shadow 0.15s',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  style={{
                    position: 'absolute',
                    right: '8px',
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

              {/* Sign in Button Matching Image 1 Dark Brown Pill Style */}
              <button
                type="submit"
                disabled={loading || !password.trim()}
                style={{
                  width: '100%',
                  height: '38px',
                  backgroundColor: '#3D2214',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#FFFFFF',
                  cursor: !password.trim() ? 'not-allowed' : loading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.15s ease, opacity 0.15s ease',
                  opacity: !password.trim() ? 0.8 : 1,
                }}
                onMouseEnter={(e) => {
                  if (password.trim()) e.currentTarget.style.backgroundColor = '#2E190E';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#3D2214';
                }}
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          </div>
        )}

        {/* ============================================================ */}
        {/* CASE 2: NO MATCH IN DATABASE -> 2ND IMAGE OPTION             */}
        {/* ("It looks like you are new to Planzoo")                      */}
        {/* ============================================================ */}
        {step === 'new_user' && (
          <div>
            <h1
              style={{
                fontSize: '25px',
                fontWeight: 600,
                color: '#0F1111',
                lineHeight: 1.25,
                margin: '0 0 16px 0',
                fontFamily: 'inherit',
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
                color: '#0F1111',
                marginBottom: '16px',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontWeight: 500, wordBreak: 'break-all' }}>{identifier}</span>
              <button
                type="button"
                onClick={() => {
                  setStep('initial');
                  setError('');
                  setInfoMessage('');
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0066C0',
                  fontSize: '14px',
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
                color: '#0F1111',
                lineHeight: 1.45,
                margin: '0 0 20px 0',
              }}
            >
              {isEmailIdentifier
                ? "Let's create an account using your email"
                : "Let's create an account using your mobile number"}
            </p>

            {/* Proceed Button Matching Image 2 Warm Tone Pill Style */}
            <button
              type="button"
              onClick={handleProceedToCreateAccount}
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
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#8B5A38';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#9A6945';
              }}
            >
              Proceed to create an account
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#FFFFFF' }} />}>
      <LoginContent />
    </React.Suspense>
  );
}
