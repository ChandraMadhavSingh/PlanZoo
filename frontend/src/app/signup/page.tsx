'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Sparkles,
  Lock,
  Mail,
  User,
  Phone,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import PlanZooLogo from '@/components/PlanZooLogo';

function SignupContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/';
  const redirectUrl = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/';
  const { register } = useAuth();

  const paramIdentifier = searchParams.get('identifier') || '';
  const isParamEmail = paramIdentifier.includes('@');
  const initialEmail = searchParams.get('email') || (isParamEmail ? paramIdentifier : '') || '';
  const initialPhone = searchParams.get('phone') || (!isParamEmail ? paramIdentifier : '') || '';

  // 2-Step Registration Flow
  // Step 1: Personal Details (Name, Email, Phone) -> Proceed
  // Step 2: Set Password & Confirm Password -> Create account
  const [step, setStep] = useState<1 | 2>(1);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility toggles
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & Validation
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1 Validation checks
  const isNameValid = name.trim().length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const cleanPhone = phone.trim().replace(/[^0-9]/g, '');
  const isPhoneValid = cleanPhone.length >= 10;
  const isStep1Valid = isNameValid && isEmailValid && isPhoneValid;

  // Step 2 Validation checks
  const isPasswordValid = password.length >= 6;
  const isConfirmPasswordValid = confirmPassword.length > 0 && password === confirmPassword;
  const isStep2Valid = isPasswordValid && isConfirmPasswordValid;

  // Step 1: Handle Proceed
  const handleProceedToStep2 = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isNameValid) {
      setError('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (!isEmailValid) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isPhoneValid) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setStep(2);
  };

  // Step 2: Handle Final Account Creation
  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStep2Valid || loading) return;

    setError('');
    setLoading(true);

    try {
      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim(),
      });
      router.push(redirectUrl);
    } catch (err: any) {
      setError(err?.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: 'calc(100vh - 76px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '40px 20px',
        background: 'radial-gradient(90% 70% at 50% 20%, rgba(216, 198, 162, 0.15) 0%, #FFFFFF 100%)',
      }}
    >
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '520px',
          padding: 'clamp(24px, 5vw, 36px)',
          borderRadius: '16px',
          backgroundColor: '#FFF',
          boxShadow: '0 8px 30px rgba(0, 0, 0, 0.08)',
          border: '1px solid #E5E7EB',
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ marginBottom: '12px' }}>
            <Link href="/" style={{ textDecoration: 'none', display: 'inline-block' }} title="PlanZoo — Your Party Our Operation">
              <PlanZooLogo size="lg" variant="theme" showTagline={true} />
            </Link>
          </div>
          <h1 style={{ fontSize: '24px', fontWeight: 600, letterSpacing: '-0.02em', margin: 0, color: '#111827' }}>
            {step === 1 ? 'Create Customer Account' : 'Set Account Password'}
          </h1>
          <p style={{ fontSize: '13px', color: '#6B7280', marginTop: '6px' }}>
            {step === 1
              ? 'Enter your personal details to get started'
              : 'Set your password to create your verified host account'}
          </p>
        </div>

        {error && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 14px',
              borderRadius: '8px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FECACA',
              color: '#DC2626',
              fontSize: '13px',
              marginBottom: '20px',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {/* ============================================================ */}
        {/* STEP 1: Full Name, Email Address, Phone Number -> Proceed   */}
        {/* ============================================================ */}
        {step === 1 && (
          <form onSubmit={handleProceedToStep2} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Full Name */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1F2937', marginBottom: '6px' }}>
                Full Name <span style={{ color: '#EF4444' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <User
                  size={18}
                  color="#9CA3AF"
                  style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="e.g. Siddharth Malhotra"
                  style={{
                    width: '100%',
                    padding: '12px 16px 12px 46px',
                    borderRadius: '9999px',
                    border: isNameValid || name.length === 0 ? '1px solid #E5E7EB' : '1.5px solid #EF4444',
                    fontSize: '14px',
                    color: '#111827',
                    outline: 'none',
                    backgroundColor: '#FFFFFF',
                    transition: 'border-color 0.15s ease',
                  }}
                />
              </div>
              {name.length > 0 && !isNameValid && (
                <span style={{ fontSize: '11px', color: '#EF4444', marginTop: '4px', display: 'block' }}>
                  Please enter your full name (minimum 2 characters)
                </span>
              )}
            </div>

            {/* Email Address & Phone Number Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
              
              {/* Email Address */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1F2937', marginBottom: '6px' }}>
                  Email Address <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail
                    size={18}
                    color="#9CA3AF"
                    style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="name@example.com"
                    style={{
                      width: '100%',
                      padding: '12px 16px 12px 46px',
                      borderRadius: '9999px',
                      border: isEmailValid || email.length === 0 ? '1px solid #E5E7EB' : '1.5px solid #EF4444',
                      fontSize: '14px',
                      color: '#111827',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      transition: 'border-color 0.15s ease',
                    }}
                  />
                </div>
                {email.length > 0 && !isEmailValid && (
                  <span style={{ fontSize: '11px', color: '#EF4444', marginTop: '4px', display: 'block' }}>
                    Please enter a valid email address
                  </span>
                )}
              </div>

              {/* Phone Number */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1F2937', marginBottom: '6px' }}>
                  Phone Number <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone
                    size={18}
                    color="#9CA3AF"
                    style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="+91 98765 43210"
                    style={{
                      width: '100%',
                      padding: '12px 16px 12px 46px',
                      borderRadius: '9999px',
                      border: isPhoneValid || phone.length === 0 ? '1px solid #E5E7EB' : '1.5px solid #EF4444',
                      fontSize: '14px',
                      color: '#111827',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      transition: 'border-color 0.15s ease',
                    }}
                  />
                </div>
                {phone.length > 0 && !isPhoneValid && (
                  <span style={{ fontSize: '11px', color: '#EF4444', marginTop: '4px', display: 'block' }}>
                    Enter at least 10 digit phone number
                  </span>
                )}
              </div>
            </div>

            {/* Proceed Button */}
            <div style={{ marginTop: '8px' }}>
              <button
                type="submit"
                disabled={!isStep1Valid}
                style={{
                  width: '100%',
                  padding: '13px 18px',
                  backgroundColor: isStep1Valid ? '#7A4422' : '#C4A48A',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '14.5px',
                  fontWeight: 600,
                  cursor: isStep1Valid ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                  boxShadow: isStep1Valid ? '0 4px 12px rgba(122, 68, 34, 0.25)' : 'none',
                }}
              >
                <span>Proceed</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </form>
        )}

        {/* ============================================================ */}
        {/* STEP 2: Password & Confirm Password -> Create account       */}
        {/* ============================================================ */}
        {step === 2 && (
          <form onSubmit={handleCreateAccount} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Info chip showing personal details with Change button */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 16px',
                backgroundColor: '#FDF8F5',
                border: '1px solid #F3E5DC',
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontSize: '13px' }}>
                <span style={{ fontWeight: 700, color: '#111827' }}>{name}</span>
                <span style={{ color: '#6B7280', fontSize: '12px' }}>
                  {email} {phone ? `• ${phone}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0066c0',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  padding: '4px 8px',
                }}
              >
                Change
              </button>
            </div>

            {/* Password & Confirm Password */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
              
              {/* Password */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1F2937', marginBottom: '6px' }}>
                  Password <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={18}
                    color="#9CA3AF"
                    style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="At least 6 characters"
                    style={{
                      width: '100%',
                      padding: '12px 44px 12px 46px',
                      borderRadius: '9999px',
                      border: isPasswordValid || password.length === 0 ? '1px solid #E5E7EB' : '1.5px solid #EF4444',
                      fontSize: '14px',
                      color: '#111827',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      transition: 'border-color 0.15s ease',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#9CA3AF',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {password.length > 0 && !isPasswordValid && (
                  <span style={{ fontSize: '11px', color: '#EF4444', marginTop: '4px', display: 'block' }}>
                    Password must be at least 6 characters
                  </span>
                )}
              </div>

              {/* Confirm Password / Current Password */}
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#1F2937', marginBottom: '6px' }}>
                  Confirm Password <span style={{ color: '#EF4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock
                    size={18}
                    color="#9CA3AF"
                    style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)' }}
                  />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="Re-enter password"
                    style={{
                      width: '100%',
                      padding: '12px 44px 12px 46px',
                      borderRadius: '9999px',
                      border:
                        confirmPassword.length === 0
                          ? '1px solid #E5E7EB'
                          : isConfirmPasswordValid
                          ? '1.5px solid #10B981'
                          : '1.5px solid #EF4444',
                      fontSize: '14px',
                      color: '#111827',
                      outline: 'none',
                      backgroundColor: '#FFFFFF',
                      transition: 'border-color 0.15s ease',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={{
                      position: 'absolute',
                      right: '14px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#9CA3AF',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {confirmPassword.length > 0 && (
                  <div style={{ marginTop: '4px' }}>
                    {isConfirmPasswordValid ? (
                      <span style={{ fontSize: '11px', color: '#059669', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <CheckCircle2 size={12} /> Passwords match
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', color: '#DC2626', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                        <XCircle size={12} /> Passwords do not match
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Create Account Submit Button */}
            <div style={{ marginTop: '8px' }}>
              <button
                type="submit"
                disabled={!isStep2Valid || loading}
                style={{
                  width: '100%',
                  padding: '13px 18px',
                  backgroundColor: isStep2Valid && !loading ? '#7A4422' : '#C4A48A',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9999px',
                  fontSize: '14.5px',
                  fontWeight: 600,
                  cursor: isStep2Valid && !loading ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  transition: 'all 0.2s ease',
                  boxShadow: isStep2Valid && !loading ? '0 4px 12px rgba(122, 68, 34, 0.25)' : 'none',
                }}
              >
                {loading ? (
                  'Creating Account...'
                ) : (
                  <>
                    <Sparkles size={16} />
                    <span>Create account</span>
                  </>
                )}
              </button>
            </div>

            {/* Back to Step 1 Button */}
            <div style={{ textAlign: 'center', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep(1);
                }}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6B7280',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <ArrowLeft size={14} /> Back to personal details
              </button>
            </div>
          </form>
        )}

        {/* Footer Link to Login */}
        <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '18px', borderTop: '1px solid #E5E7EB' }}>
          <p style={{ fontSize: '13px', color: '#6B7280', margin: 0 }}>
            Already have an account?{' '}
            <Link
              href={`/login${redirectUrl !== '/' ? `?redirect=${encodeURIComponent(redirectUrl)}` : ''}`}
              style={{ color: '#7A4422', fontWeight: 700 }}
            >
              Sign In Instead →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <React.Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#FFFFFF' }} />}>
      <SignupContent />
    </React.Suspense>
  );
}
