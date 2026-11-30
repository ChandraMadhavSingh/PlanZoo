'use client';

import { safeSetLocalStorage } from './safe-browser';

/**
 * Utility functions for mutual exclusion between Customer Portal and Vendor Portal.
 * A single user with the same contact (email or mobile) cannot be simultaneously logged in
 * to both Customer Portal and Vendor Portal. Logging into one automatically logs out the other.
 */

export function normalizePhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = String(phone).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function isSameContact(
  contactA?: { email?: string | null; phone?: string | null } | null,
  contactB?: { email?: string | null; phone?: string | null } | null
): boolean {
  if (!contactA || !contactB) return false;

  const emailA = (contactA.email || '').trim().toLowerCase();
  const emailB = (contactB.email || '').trim().toLowerCase();
  if (emailA && emailB && emailA === emailB) {
    return true;
  }

  const phoneA = normalizePhone(contactA.phone);
  const phoneB = normalizePhone(contactB.phone);
  if (phoneA && phoneB && phoneA.length >= 10 && phoneA === phoneB) {
    return true;
  }

  return false;
}

export function clearCustomerSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('planzoo_user');
  localStorage.removeItem('planzoo_token');
  localStorage.removeItem('planzoo_customer_login_time');
  safeSetLocalStorage('planzoo_logged_out', 'true');
  window.dispatchEvent(new Event('planzoo_auth_changed'));
}

export function clearVendorSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('planzoo_vendor_user');
  localStorage.removeItem('planzoo_vendor_token');
  localStorage.removeItem('planzoo_vendor_login_time');
  window.dispatchEvent(new Event('planzoo_vendor_auth_changed'));
}

/**
 * Called when a user logs in / registers at Vendor Portal.
 * If Customer Portal is currently logged in with the same contact, automatically log out from Customer Portal.
 */
export function handleVendorLoggedIn(vendorUser: { email?: string; phone?: string; id?: string }): void {
  if (typeof window === 'undefined' || !vendorUser) return;

  const now = Date.now();
  safeSetLocalStorage('planzoo_vendor_login_time', String(now));

  // Check if Customer Portal is logged in with same email or mobile
  const storedCustomer = localStorage.getItem('planzoo_user');
  if (storedCustomer) {
    try {
      const parsedCustomer = JSON.parse(storedCustomer);
      if (isSameContact(parsedCustomer, vendorUser)) {
        console.warn('[PlanZoo Auth] Detected login to Vendor Portal with same contact. Automatically logging out from Customer Portal.');
        clearCustomerSession();
      }
    } catch {}
  }

  // Broadcast cross-tab and cross-component switch event
  const switchPayload = JSON.stringify({
    portal: 'vendor',
    email: vendorUser.email || '',
    phone: vendorUser.phone || '',
    time: now,
  });
  safeSetLocalStorage('planzoo_portal_switch_event', switchPayload);
  window.dispatchEvent(new CustomEvent('planzoo_portal_switch', { detail: { portal: 'vendor', user: vendorUser } }));
}

/**
 * Called when a user logs in / registers at Customer Portal.
 * If Vendor Portal is currently logged in with the same contact, automatically log out from Vendor Portal.
 */
export function handleCustomerLoggedIn(customerUser: { email?: string; phone?: string; id?: string }): void {
  if (typeof window === 'undefined' || !customerUser) return;

  const now = Date.now();
  safeSetLocalStorage('planzoo_customer_login_time', String(now));

  // Check if Vendor Portal is logged in with same email or mobile
  const storedVendor = localStorage.getItem('planzoo_vendor_user');
  if (storedVendor) {
    try {
      const parsedVendor = JSON.parse(storedVendor);
      if (isSameContact(parsedVendor, customerUser)) {
        console.warn('[PlanZoo Auth] Detected login to Customer Portal with same contact. Automatically logging out from Vendor Portal.');
        clearVendorSession();
      }
    } catch {}
  }

  // Broadcast cross-tab and cross-component switch event
  const switchPayload = JSON.stringify({
    portal: 'customer',
    email: customerUser.email || '',
    phone: customerUser.phone || '',
    time: now,
  });
  safeSetLocalStorage('planzoo_portal_switch_event', switchPayload);
  window.dispatchEvent(new CustomEvent('planzoo_portal_switch', { detail: { portal: 'customer', user: customerUser } }));
}

/**
 * Checks whether a Customer session has been invalidated because the same contact logged into Vendor Portal.
 */
export function shouldCustomerLogoutDueToVendor(customerUser: { email?: string; phone?: string; activePortal?: string | null } | null): boolean {
  if (typeof window === 'undefined' || !customerUser) return false;

  // 1. Database-level active portal check
  if (customerUser.activePortal === 'vendor') {
    return true;
  }

  // 2. Local session check
  const storedVendor = localStorage.getItem('planzoo_vendor_user');
  if (storedVendor) {
    try {
      const parsedVendor = JSON.parse(storedVendor);
      if (isSameContact(customerUser, parsedVendor)) {
        const vendorTime = Number(localStorage.getItem('planzoo_vendor_login_time') || 0);
        const customerTime = Number(localStorage.getItem('planzoo_customer_login_time') || 0);
        // If vendor was logged into after customer, customer must logout
        if (vendorTime > customerTime && vendorTime > 0) {
          return true;
        }
      }
    } catch {}
  }

  return false;
}

/**
 * Checks whether a Vendor session has been invalidated because the same contact logged into Customer Portal.
 */
export function shouldVendorLogoutDueToCustomer(vendorUser: { email?: string; phone?: string; activePortal?: string | null } | null): boolean {
  if (typeof window === 'undefined' || !vendorUser) return false;

  // 1. Database-level active portal check
  if (vendorUser.activePortal === 'customer') {
    return true;
  }

  // 2. Local session check
  const storedCustomer = localStorage.getItem('planzoo_user');
  if (storedCustomer) {
    try {
      const parsedCustomer = JSON.parse(storedCustomer);
      if (isSameContact(vendorUser, parsedCustomer)) {
        const customerTime = Number(localStorage.getItem('planzoo_customer_login_time') || 0);
        const vendorTime = Number(localStorage.getItem('planzoo_vendor_login_time') || 0);
        // If customer was logged into after vendor, vendor must logout
        if (customerTime > vendorTime && customerTime > 0) {
          return true;
        }
      }
    } catch {}
  }

  return false;
}

