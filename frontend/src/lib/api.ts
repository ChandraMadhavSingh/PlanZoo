import {
  Category,
  Subcategory,
  State,
  City,
  Vendor,
  VendorPackage,
  EventItem,
  PaymentTransaction,
  Review,
  ChatThread,
  ChatMessage,
  NotificationItem,
  UserProfile,
  SiteSectionItem,
  CategoryTabItem,
  EventTypeItem,
  PopularLocationItem,
  VendorVisitAnalytics,
  VendorLeadAnalytics,
  VendorLeadItem,
  SubscriptionPlan,
  VendorQuery,
} from './types';

function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) return process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:4000/api`;
  }
  // SSR fallback — set NEXT_PUBLIC_API_URL in .env.local to override
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
}

function resolvePortal(endpoint = '', preferredPortal?: 'customer' | 'vendor' | 'admin'): 'customer' | 'vendor' | 'admin' {
  if (preferredPortal) return preferredPortal;
  if (typeof window === 'undefined') return 'customer';

  const pathname = window.location.pathname || '';
  if (pathname.startsWith('/admin') || endpoint.includes('admin=true') || endpoint.includes('/vendors/admin')) {
    return 'admin';
  }
  if (pathname.startsWith('/vendor-dashboard') || pathname === '/vendor' || pathname.startsWith('/vendor/')) {
    return 'vendor';
  }
  return 'customer';
}

function getAuthToken(endpoint = '', preferredPortal?: 'customer' | 'vendor' | 'admin'): string | null {
  if (typeof window === 'undefined') return null;

  const portal = resolvePortal(endpoint, preferredPortal);
  if (portal === 'admin') {
    return localStorage.getItem('planzoo_admin_token');
  }
  if (portal === 'vendor') {
    return localStorage.getItem('planzoo_vendor_token') || localStorage.getItem('planzo_vendor_token');
  }

  if (preferredPortal === 'customer') {
    return localStorage.getItem('planzoo_token') || localStorage.getItem('planzo_token');
  }

  const pathname = window.location.pathname || '';
  if (pathname.startsWith('/admin') || endpoint.includes('admin=true') || endpoint.includes('/vendors/admin')) {
    return localStorage.getItem('planzoo_admin_token');
  }
  if (pathname.startsWith('/vendor-dashboard') || pathname === '/vendor' || pathname.startsWith('/vendor/')) {
    return localStorage.getItem('planzoo_vendor_token');
  }


  return localStorage.getItem('planzoo_token') || localStorage.getItem('planzo_token');
}

function clearPortalSessionOn401(endpoint = '', preferredPortal?: 'customer' | 'vendor' | 'admin'): void {
  if (typeof window === 'undefined') return;
  if (endpoint.startsWith('/users/login') || endpoint.startsWith('/users/register')) return;

  const portal = resolvePortal(endpoint, preferredPortal);
  if (portal === 'admin') {
    localStorage.removeItem('planzoo_admin_token');
  } else if (portal === 'vendor') {
    localStorage.removeItem('planzoo_vendor_token');
    localStorage.removeItem('planzo_vendor_token');
    localStorage.removeItem('planzoo_vendor_user');
    window.dispatchEvent(new Event('planzoo_vendor_auth_changed'));
  } else {
    localStorage.removeItem('planzoo_token');
    localStorage.removeItem('planzo_token');
    localStorage.removeItem('planzoo_user');
    localStorage.removeItem('planzo_user');
  }
  window.dispatchEvent(new Event('planzoo_auth_changed'));
}

function getAuthHeaders(endpoint = '', preferredPortal?: 'customer' | 'vendor' | 'admin'): Record<string, string> {
  const token = getAuthToken(endpoint, preferredPortal);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const authHeaders = getAuthHeaders(endpoint);
  const res = await fetch(`${getApiBase()}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options?.headers || {}),
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    if (res.status === 401 && authHeaders.Authorization) {
      clearPortalSessionOn401(endpoint);
    }
    let serverMsg = res.statusText;
    try {
      const errBody = await res.json();
      if (errBody?.message) {
        serverMsg = Array.isArray(errBody.message) ? errBody.message.join(', ') : String(errBody.message);
      }
    } catch {}
    const err: any = new Error(serverMsg || `API error ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const json = await res.json();
  return json.data !== undefined ? json.data : json;
}

export const api = {
  // Categories
  async getCategories(): Promise<Category[]> {
    try {
      return await fetchJson<Category[]>('/categories');
    } catch (e) {
      console.warn('API fallback for categories:', e);
      return [];
    }
  },

  async getCategoryBySlug(slug: string): Promise<Category | null> {
    try {
      return await fetchJson<Category>(`/categories/${slug}`);
    } catch {
      return null;
    }
  },

  async getSubcategories(categoryId?: string): Promise<Subcategory[]> {
    try {
      const url = categoryId
        ? `/categories/subcategories/all?categoryId=${encodeURIComponent(categoryId)}`
        : '/categories/subcategories/all';
      return await fetchJson<Subcategory[]>(url);
    } catch (e) {
      console.warn('API fallback for subcategories:', e);
      return [];
    }
  },

  async getSubcategoryBySlug(slug: string): Promise<Subcategory | null> {
    try {
      return await fetchJson<Subcategory>(`/categories/subcategories/${slug}`);
    } catch {
      return null;
    }
  },

  // Vendors
  async getVendors(params: {
    query?: string;
    category?: string;
    subcategory?: string;
    city?: string;
    pincode?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    verifiedOnly?: boolean;
    liveOnly?: boolean;
    date?: string;
    sort?: string;
  } = {}): Promise<Vendor[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params.query) searchParams.set('query', params.query);
      if (params.category) searchParams.set('category', params.category);
      if (params.subcategory) searchParams.set('subcategory', params.subcategory);
      if (params.city) searchParams.set('city', params.city);
      if (params.pincode) searchParams.set('pincode', params.pincode);
      if (params.minPrice) searchParams.set('minPrice', params.minPrice.toString());
      if (params.maxPrice) searchParams.set('maxPrice', params.maxPrice.toString());
      if (params.minRating) searchParams.set('minRating', params.minRating.toString());
      if (params.verifiedOnly !== undefined) searchParams.set('verifiedOnly', params.verifiedOnly ? 'true' : 'false');
      if (params.liveOnly !== undefined) searchParams.set('liveOnly', params.liveOnly ? 'true' : 'false');
      if (params.date) searchParams.set('date', params.date);
      if (params.sort) searchParams.set('sort', params.sort);

      const qs = searchParams.toString();
      return await fetchJson<Vendor[]>(`/vendors${qs ? `?${qs}` : ''}`);
    } catch (e) {
      console.warn('API fallback for vendors:', e);
      return [];
    }
  },

  async getFeaturedVendors(): Promise<Vendor[]> {
    try {
      return await fetchJson<Vendor[]>('/vendors/featured');
    } catch (e) {
      return [];
    }
  },

  async getCities(): Promise<string[]> {
    try {
      return await fetchJson<string[]>('/vendors/cities');
    } catch (e) {
      return ['Mumbai', 'Delhi NCR', 'Bangalore', 'Goa', 'Udaipur', 'Jaipur'];
    }
  },

  // Locations (States & Cities of India)
  async getStates(): Promise<State[]> {
    try {
      return await fetchJson<State[]>('/locations/states');
    } catch (e) {
      console.warn('API fallback for states:', e);
      return [];
    }
  },

  async getCitiesList(params: {
    stateId?: string;
    stateCode?: string;
    query?: string;
    popular?: boolean;
    tier?: string;
    limit?: number;
  } = {}): Promise<City[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params.stateId) searchParams.set('stateId', params.stateId);
      if (params.stateCode) searchParams.set('stateCode', params.stateCode);
      if (params.query) searchParams.set('query', params.query);
      if (params.popular !== undefined) searchParams.set('popular', String(params.popular));
      if (params.tier) searchParams.set('tier', params.tier);
      if (params.limit) searchParams.set('limit', String(params.limit));

      const qs = searchParams.toString();
      return await fetchJson<City[]>(`/locations/cities${qs ? `?${qs}` : ''}`);
    } catch (e) {
      console.warn('API fallback for cities:', e);
      return [];
    }
  },

  async getCitiesByState(stateId: string): Promise<City[]> {
    try {
      return await fetchJson<City[]>(`/locations/states/${encodeURIComponent(stateId)}/cities`);
    } catch (e) {
      return [];
    }
  },

  async getPopularCities(): Promise<City[]> {
    try {
      return await fetchJson<City[]>('/locations/popular');
    } catch (e) {
      return [];
    }
  },

  async ensureCity(name: string, stateName?: string): Promise<City | null> {
    try {
      return await fetchJson<City>('/locations/cities', {
        method: 'POST',
        body: JSON.stringify({ name: name.trim(), stateName }),
      });
    } catch (e) {
      console.warn('Could not save city:', e);
      return null;
    }
  },

  async getVendorById(id: string): Promise<Vendor | null> {
    try {
      const res = await fetchJson<any>(`/vendors/${id}`);
      if (!res || typeof res !== 'object' || !res.id) return null;
      return res as Vendor;
    } catch {
      return null;
    }
  },

  async getSimilarVendors(id: string): Promise<Vendor[]> {
    try {
      return await fetchJson<Vendor[]>(`/vendors/${id}/similar`);
    } catch {
      return [];
    }
  },

  async getVendorPackages(vendorId: string): Promise<VendorPackage[]> {
    try {
      return await fetchJson<VendorPackage[]>(`/vendors/${vendorId}/packages`);
    } catch {
      return [];
    }
  },

  async createVendorPackage(vendorId: string, data: Partial<VendorPackage>): Promise<VendorPackage> {
    return await fetchJson<VendorPackage>(`/vendors/${vendorId}/packages`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateVendorPackage(vendorId: string, pkgId: string, data: Partial<VendorPackage>): Promise<VendorPackage> {
    return await fetchJson<VendorPackage>(`/vendors/${vendorId}/packages/${pkgId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteVendorPackage(vendorId: string, pkgId: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/vendors/${vendorId}/packages/${pkgId}`, {
      method: 'DELETE',
    });
  },

  async createVendor(data: Partial<Vendor>): Promise<Vendor> {
    return await fetchJson<Vendor>('/vendors', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateVendor(id: string, data: Partial<Vendor> & { city?: string; area?: string; [key: string]: any }): Promise<Vendor> {
    return await fetchJson<Vendor>(`/vendors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async subscribeVendor(
    vendorId: string,
    data: {
      planDuration: 'monthly' | '6months' | 'yearly';
      amount: number;
      paymentMethod?: string;
      tier?: string;
    }
  ): Promise<{ vendor: Vendor; subscription: any }> {
    return await fetchJson<{ vendor: Vendor; subscription: any }>(`/vendors/${vendorId}/subscribe`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getVendorSubscriptions(vendorId: string): Promise<any[]> {
    try {
      const res = await fetchJson<any>(`/vendors/${vendorId}/subscriptions`);
      return Array.isArray(res) ? res : (res?.data || []);
    } catch {
      return [];
    }
  },

  async getAdminSubscriptions(): Promise<import('./types').AdminSubscriptionsData> {
    try {
      const res = await fetchJson<any>('/vendors/admin/subscriptions');
      const payload = res?.vendors ? res : (res?.data || res);
      return {
        vendors: Array.isArray(payload?.vendors) ? payload.vendors : [],
        subscriptions: Array.isArray(payload?.subscriptions) ? payload.subscriptions : [],
        summary: payload?.summary || {
          totalSubscribedVendors: 0,
          activeSubscriptions: 0,
          expiringSoon: 0,
          expiredSubscriptions: 0,
          totalRevenue: 0,
        },
      };
    } catch (err) {
      console.error('Failed to fetch admin subscriptions:', err);
      return {
        vendors: [],
        subscriptions: [],
        summary: {
          totalSubscribedVendors: 0,
          activeSubscriptions: 0,
          expiringSoon: 0,
          expiredSubscriptions: 0,
          totalRevenue: 0,
        },
      };
    }
  },

  async extendVendorSubscription(
    vendorId: string,
    data: {
      days?: number;
      months?: number;
      years?: number;
      newExpiresAt?: string;
      planTier?: string;
      note?: string;
    }
  ): Promise<{ vendor: any; newExpiresAt: string; message: string }> {
    return await fetchJson<any>(`/vendors/${vendorId}/extend-subscription`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async getSubscriptionPlans(includeInactive = false): Promise<SubscriptionPlan[]> {
    try {
      const res = await fetchJson<any>(`/subscription-plans${includeInactive ? '?all=true' : ''}`);
      return Array.isArray(res) ? res : (res?.data || []);
    } catch (err) {
      console.error('Failed to fetch subscription plans:', err);
      return [];
    }
  },

  async updateSubscriptionPlan(id: string, data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await fetchJson<any>(`/subscription-plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return res.data || res;
  },

  async createSubscriptionPlan(data: Partial<SubscriptionPlan>): Promise<SubscriptionPlan> {
    const res = await fetchJson<any>('/subscription-plans', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return res.data || res;
  },

  async deleteSubscriptionPlan(id: string): Promise<boolean> {
    try {
      await fetchJson(`/subscription-plans/${id}`, { method: 'DELETE' });
      return true;
    } catch {
      return false;
    }
  },

  async deleteVendor(id: string): Promise<boolean> {
    try {
      await fetchJson(`/vendors/${id}`, { method: 'DELETE' });
      return true;
    } catch {
      return false;
    }
  },

  async suspendVendorService(id: string, suspend: boolean, reason?: string): Promise<Vendor | null> {
    try {
      return await fetchJson<Vendor>(`/vendors/${id}/suspend`, {
        method: 'PUT',
        body: JSON.stringify({ suspend, reason }),
      });
    } catch (e) {
      console.error('Failed to suspend/reactivate vendor service:', e);
      throw e;
    }
  },

  async updateVendorOwner(id: string, businessOwner: string): Promise<Vendor | null> {
    try {
      return await fetchJson<Vendor>(`/vendors/${id}/owner`, {
        method: 'PUT',
        body: JSON.stringify({ businessOwner }),
      });
    } catch (e) {
      console.error('Failed to update vendor owner:', e);
      throw e;
    }
  },

  // Record a vendor visit (public visitor viewing vendor portfolio or subservice)
  async recordVendorVisit(vendorId: string, data?: any): Promise<boolean> {
    try {
      await fetchJson(`/vendors/${vendorId}/visit`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      });
      return true;
    } catch {
      return false;
    }
  },

  // Vendor Visit Count & Visitor Analytics (Day, Month, Overall)
  async getVendorVisitAnalytics(vendorIds?: string[] | string): Promise<VendorVisitAnalytics | null> {
    try {
      let qs = '';
      if (Array.isArray(vendorIds) && vendorIds.length > 0) {
        qs = `?vendorIds=${encodeURIComponent(vendorIds.join(','))}`;
      } else if (typeof vendorIds === 'string' && vendorIds.trim()) {
        qs = `?vendorIds=${encodeURIComponent(vendorIds.trim())}`;
      }
      return await fetchJson<VendorVisitAnalytics>(`/vendors/analytics/visits${qs}`);
    } catch (e) {
      console.error('Error fetching vendor visit analytics:', e);
      return null;
    }
  },

  // Record a vendor lead (customer contact via portal chat, whatsapp, or call)
  async recordVendorLead(
    vendorId: string,
    data: {
      type: 'chat' | 'whatsapp' | 'call' | string;
      vendorName?: string;
      customerId?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      subserviceId?: string;
      subserviceName?: string;
      notes?: string;
    }
  ): Promise<boolean> {
    try {
      await fetchJson(`/vendors/${vendorId}/lead`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      });
      return true;
    } catch {
      return false;
    }
  },

  // Vendor Lead Count & Leads List
  async getVendorLeadAnalytics(vendorIds?: string[] | string): Promise<VendorLeadAnalytics | null> {
    try {
      let qs = '';
      if (Array.isArray(vendorIds) && vendorIds.length > 0) {
        qs = `?vendorIds=${encodeURIComponent(vendorIds.join(','))}`;
      } else if (typeof vendorIds === 'string' && vendorIds.trim()) {
        qs = `?vendorIds=${encodeURIComponent(vendorIds.trim())}`;
      }
      return await fetchJson<VendorLeadAnalytics>(`/vendors/analytics/leads${qs}`);
    } catch (e) {
      console.error('Error fetching vendor lead analytics:', e);
      return null;
    }
  },


  // Events
  async getEvents(userId?: string): Promise<EventItem[]> {
    try {
      const url = userId ? `/events?userId=${encodeURIComponent(userId)}` : '/events';
      return await fetchJson<EventItem[]>(url);
    } catch {
      return [];
    }
  },

  async getEventById(id: string): Promise<EventItem | null> {
    try {
      return await fetchJson<EventItem>(`/events/${id}`);
    } catch {
      return null;
    }
  },

  async createEvent(data: Partial<EventItem>): Promise<EventItem> {
    return await fetchJson<EventItem>('/events', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async toggleEventTask(eventId: string, taskId: string): Promise<EventItem> {
    return await fetchJson<EventItem>(`/events/${eventId}/tasks/${taskId}/toggle`, {
      method: 'PUT',
    });
  },

  async addEventTask(
    eventId: string,
    task: { title: string; category: string; dueDate: string; cost?: number }
  ): Promise<EventItem> {
    return await fetchJson<EventItem>(`/events/${eventId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(task),
    });
  },

  // Payments
  async getPayments(): Promise<PaymentTransaction[]> {
    try {
      return await fetchJson<PaymentTransaction[]>('/payments');
    } catch {
      return [];
    }
  },

  async getPaymentSummary(userId?: string): Promise<{
    walletBalance?: number;
    loyaltyPoints?: number;
    completedTotal: number;
    transactionsCount: number;
    savedCoupons: any[];
  }> {
    try {
      const q = userId ? `?userId=${encodeURIComponent(userId)}` : '';
      return await fetchJson(`/payments/summary${q}`);
    } catch {
      return {
        walletBalance: 0,
        loyaltyPoints: 0,
        completedTotal: 0,
        transactionsCount: 0,
        savedCoupons: [],
      };
    }
  },

  async processPayment(data: {
    vendorName: string;
    amount: number;
    method: 'card' | 'upi' | 'netbanking' | 'wallet';
    type?: 'subscription' | 'settlement' | string;
  }): Promise<PaymentTransaction> {
    return await fetchJson<PaymentTransaction>('/payments/process', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async validateCoupon(code: string, amount: number, userId?: string): Promise<{
    valid: boolean;
    code?: string;
    title?: string;
    discountAmount?: number;
    finalAmount?: number;
    message?: string;
  }> {
    return await fetchJson('/payments/validate-coupon', {
      method: 'POST',
      body: JSON.stringify({ code, amount, userId }),
    });
  },

  // Reviews
  async getReviews(vendorId?: string): Promise<Review[]> {
    try {
      const url = vendorId ? `/reviews?vendorId=${vendorId}` : '/reviews';
      return await fetchJson<Review[]>(url);
    } catch {
      return [];
    }
  },

  async createReview(data: Partial<Review>): Promise<Review> {
    return await fetchJson<Review>('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // Chat
  async getChatThreads(params?: { vendorId?: string; customerId?: string }): Promise<ChatThread[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.vendorId) searchParams.set('vendorId', params.vendorId);
      if (params?.customerId) searchParams.set('customerId', params.customerId);
      const qs = searchParams.toString();
      return await fetchJson<ChatThread[]>(`/chat/threads${qs ? `?${qs}` : ''}`);
    } catch {
      return [];
    }
  },

  async getVendorChatThreads(vendorIds: string[]): Promise<ChatThread[]> {
    try {
      if (!vendorIds || vendorIds.length === 0) return [];
      const qs = new URLSearchParams({ vendorIds: vendorIds.join(',') }).toString();
      return await fetchJson<ChatThread[]>(`/chat/vendor-threads?${qs}`);
    } catch {
      return [];
    }
  },

  async getChatMessages(threadId: string): Promise<ChatMessage[]> {
    try {
      return await fetchJson<ChatMessage[]>(`/chat/threads/${threadId}/messages`);
    } catch {
      return [];
    }
  },

  async sendChatMessage(
    threadId: string,
    text: string,
    sender: 'customer' | 'vendor' | 'system' = 'customer',
    extras?: {
      senderName?: string;
      attachments?: any[];
      packageCard?: any;
      paymentCard?: any;
    }
  ): Promise<ChatMessage> {
    return await fetchJson<ChatMessage>(`/chat/threads/${threadId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, sender, ...extras }),
    });
  },

  async markChatThreadAsRead(threadId: string, reader: 'vendor' | 'customer' = 'vendor'): Promise<void> {
    try {
      await fetchJson(`/chat/threads/${threadId}/read`, {
        method: 'POST',
        body: JSON.stringify({ reader }),
      });
    } catch {}
  },

  async connectWithVendor(
    vendorId: string,
    customerData?: {
      customerId?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      customerAvatar?: string;
    }
  ): Promise<ChatThread> {
    return await fetchJson<ChatThread>(`/chat/connect/${vendorId}`, {
      method: 'POST',
      body: JSON.stringify(customerData || {}),
    });
  },

  // Notifications
  async getNotifications(userId?: string): Promise<{
    unreadCount: number;
    data: NotificationItem[];
  }> {
    try {
      const qs = userId ? `?userId=${encodeURIComponent(userId)}&role=customer` : '?role=customer';
      const res = await fetch(`${getApiBase()}/notifications${qs}`, {
        headers: getAuthHeaders(`/notifications${qs}`, 'customer'),
        cache: 'no-store',
      });
      if (!res.ok) return { unreadCount: 0, data: [] };
      return await res.json();
    } catch {
      return { unreadCount: 0, data: [] };
    }
  },

  async getCustomerNotifications(identifiers?: string[] | string): Promise<{
    unreadCount: number;
    data: NotificationItem[];
  }> {
    try {
      const ids = Array.isArray(identifiers) ? identifiers.filter(Boolean).join(',') : identifiers;
      const qs = ids ? `?identifiers=${encodeURIComponent(ids)}&role=customer` : '?role=customer';
      const res = await fetch(`${getApiBase()}/notifications${qs}`, {
        headers: getAuthHeaders(`/notifications${qs}`, 'customer'),
        cache: 'no-store',
      });
      if (!res.ok) return { unreadCount: 0, data: [] };
      return await res.json();
    } catch {
      return { unreadCount: 0, data: [] };
    }
  },

  async getVendorNotifications(identifiers: string[] | string): Promise<{
    unreadCount: number;
    data: NotificationItem[];
  }> {
    try {
      const ids = Array.isArray(identifiers) ? identifiers.filter(Boolean).join(',') : identifiers;
      const endpoint = `/notifications?identifiers=${encodeURIComponent(ids)}&role=vendor`;
      const res = await fetch(`${getApiBase()}${endpoint}`, {
        headers: getAuthHeaders(endpoint, 'vendor'),
        cache: 'no-store',
      });
      if (!res.ok) return { unreadCount: 0, data: [] };
      return await res.json();
    } catch {
      return { unreadCount: 0, data: [] };
    }
  },

  async getAdminNotifications(): Promise<{
    unreadCount: number;
    data: NotificationItem[];
  }> {
    try {
      const res = await fetch(`${getApiBase()}/notifications?admin=true`, {
        headers: getAuthHeaders('/notifications?admin=true', 'admin'),
        cache: 'no-store',
      });
      if (!res.ok) return { unreadCount: 0, data: [] };
      return await res.json();
    } catch {
      return { unreadCount: 0, data: [] };
    }
  },

  async markNotificationRead(id: string): Promise<any> {
    return await fetchJson(`/notifications/${id}/read`, { method: 'PUT' });
  },

  async markAllNotificationsRead(params?: {
    userId?: string;
    identifiers?: string[];
    role?: string;
    admin?: boolean;
  }): Promise<any> {
    const q = new URLSearchParams();
    if (params?.admin) q.set('admin', 'true');
    if (params?.userId) q.set('userId', params.userId);
    if (params?.role) q.set('role', params.role);
    if (params?.identifiers && params.identifiers.length > 0) {
      q.set('identifiers', params.identifiers.join(','));
    }
    const qs = q.toString();
    return await fetchJson(`/notifications/read-all${qs ? `?${qs}` : ''}`, { method: 'PUT' });
  },

  // User Authentication & Profiles
  async getCustomers(): Promise<UserProfile[]> {
    try {
      return await fetchJson<UserProfile[]>('/users/customers');
    } catch {
      return [];
    }
  },

  async checkUser(identifier: string): Promise<{ success: boolean; exists: boolean; identifier: string; isEmail: boolean; name?: string; role?: string }> {
    const res = await fetch(`${getApiBase()}/users/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(json?.message)
        ? json.message.join(', ')
        : json?.message ||
          (res.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : `Unable to verify account (${res.status})`);
      const err: any = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return json;
  },

  async login(payload: { email?: string; phone?: string; identifier?: string; password?: string; customerId?: string; portal?: 'customer' | 'vendor' | 'admin' }): Promise<{ user: UserProfile; token: string }> {
    const res = await fetch(`${getApiBase()}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Login failed');
    }
    return { user: json.data, token: json.token };
  },

  async logoutUser(id?: string, portal?: 'customer' | 'vendor'): Promise<void> {
    try {
      const authHeaders = getAuthHeaders('/users/logout', portal);
      if (id || authHeaders.Authorization) {
        await fetch(`${getApiBase()}/users/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ id, portal }),
        });
      }
    } catch {}
  },

  async register(payload: { name: string; email: string; password?: string; phone?: string; city?: string; role?: string; businessName?: string; category?: string }): Promise<{ user: UserProfile; token: string }> {
    const res = await fetch(`${getApiBase()}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Registration failed');
    }
    return { user: json.data, token: json.token };
  },

  async getVendorUsers(): Promise<UserProfile[]> {
    try {
      return await fetchJson<UserProfile[]>('/users/vendors');
    } catch {
      return [];
    }
  },


  async getUserProfile(id?: string, explicitToken?: string): Promise<UserProfile | null> {
    try {
      const endpoint = id ? `/users/profile/${id}` : '/users/profile';
      const headers = explicitToken ? { Authorization: `Bearer ${explicitToken}` } : undefined;
      const data = await fetchJson<UserProfile>(endpoint, headers ? { headers } : undefined);
      return data || null;
    } catch {
      return null;
    }
  },

  async updateUserProfile(data: Partial<UserProfile> & { currentPassword?: string }, id?: string): Promise<UserProfile> {
    const endpoint = id ? `/users/profile/${id}` : '/users/profile';
    return await fetchJson<UserProfile>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteUserAvatar(id?: string): Promise<UserProfile> {
    const endpoint = id ? `/users/profile/${id}/avatar` : '/users/profile/avatar';
    return await fetchJson<UserProfile>(endpoint, {
      method: 'DELETE',
    });
  },

  // Site Content & Database Sections
  async getSiteSections(): Promise<Record<string, SiteSectionItem>> {
    try {
      return await fetchJson<Record<string, SiteSectionItem>>('/content/sections');
    } catch (e) {
      console.warn('API fallback for site sections:', e);
      return {};
    }
  },

  async getCategoryTabs(): Promise<CategoryTabItem[]> {
    try {
      return await fetchJson<CategoryTabItem[]>('/content/category-tabs');
    } catch (e) {
      console.warn('API fallback for category tabs:', e);
      return [];
    }
  },

  async getEventTypes(): Promise<EventTypeItem[]> {
    try {
      return await fetchJson<EventTypeItem[]>('/content/event-types');
    } catch (e) {
      console.warn('API fallback for event types:', e);
      return [];
    }
  },

  async getPopularLocations(): Promise<PopularLocationItem[]> {
    try {
      return await fetchJson<PopularLocationItem[]>('/content/popular-locations');
    } catch (e) {
      console.warn('API fallback for popular locations:', e);
      return [];
    }
  },

  async updateSiteSection(key: string, data: Partial<SiteSectionItem>): Promise<SiteSectionItem> {
    return await fetchJson<SiteSectionItem>(`/content/sections/${key}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  // Admin CRUD Extensions
  async getAllUsers(): Promise<UserProfile[]> {
    try {
      return await fetchJson<UserProfile[]>('/users');
    } catch {
      return [];
    }
  },

  async createUser(data: Partial<UserProfile>): Promise<UserProfile> {
    return await fetchJson<UserProfile>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateUser(id: string, data: Partial<UserProfile>): Promise<UserProfile> {
    return await fetchJson<UserProfile>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async suspendUser(id: string, suspend: boolean, reason?: string): Promise<UserProfile> {
    return await fetchJson<UserProfile>(`/users/${id}/suspend`, {
      method: 'PUT',
      body: JSON.stringify({ suspend, reason }),
    });
  },

  async deleteUser(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/users/${id}`, {
      method: 'DELETE',
    });
  },

  async createPayment(data: any): Promise<PaymentTransaction> {
    return await fetchJson<PaymentTransaction>('/payments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updatePayment(id: string, data: any): Promise<PaymentTransaction> {
    return await fetchJson<PaymentTransaction>(`/payments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deletePayment(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/payments/${id}`, {
      method: 'DELETE',
    });
  },

  async updateReview(id: string, data: Partial<Review>): Promise<Review> {
    return await fetchJson<Review>(`/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteReview(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/reviews/${id}`, {
      method: 'DELETE',
    });
  },

  async updateEvent(id: string, data: Partial<EventItem>): Promise<EventItem> {
    return await fetchJson<EventItem>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteEvent(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/events/${id}`, {
      method: 'DELETE',
    });
  },

  async deleteEventTask(eventId: string, taskId: string): Promise<EventItem> {
    return await fetchJson<EventItem>(`/events/${eventId}/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },

  async updateCity(id: string, data: any): Promise<any> {
    return await fetchJson<any>(`/locations/cities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCity(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/locations/cities/${id}`, {
      method: 'DELETE',
    });
  },

  async createCategory(data: Partial<Category>): Promise<Category> {
    return await fetchJson<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCategory(id: string, data: Partial<Category>): Promise<Category> {
    return await fetchJson<Category>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCategory(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/categories/${id}`, {
      method: 'DELETE',
    });
  },

  async createSubcategory(data: Partial<Subcategory>): Promise<Subcategory> {
    return await fetchJson<Subcategory>('/categories/subcategories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateSubcategory(id: string, data: Partial<Subcategory>): Promise<Subcategory> {
    return await fetchJson<Subcategory>(`/categories/subcategories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteSubcategory(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/categories/subcategories/${id}`, {
      method: 'DELETE',
    });
  },

  async createCategoryTab(data: any): Promise<any> {
    return await fetchJson<any>('/content/category-tabs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateCategoryTab(id: string, data: any): Promise<any> {
    return await fetchJson<any>(`/content/category-tabs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteCategoryTab(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/content/category-tabs/${id}`, {
      method: 'DELETE',
    });
  },

  async createEventType(data: any): Promise<any> {
    return await fetchJson<any>('/content/event-types', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateEventType(id: string, data: any): Promise<any> {
    return await fetchJson<any>(`/content/event-types/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteEventType(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/content/event-types/${id}`, {
      method: 'DELETE',
    });
  },

  async createPopularLocation(data: any): Promise<any> {
    return await fetchJson<any>('/content/popular-locations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updatePopularLocation(id: string, data: any): Promise<any> {
    return await fetchJson<any>(`/content/popular-locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deletePopularLocation(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/content/popular-locations/${id}`, {
      method: 'DELETE',
    });
  },

  async getAllNotificationsAdmin(): Promise<NotificationItem[]> {
    try {
      const res = await fetchJson<any>('/notifications?admin=true');
      if (res && Array.isArray(res.data)) {
        return res.data;
      }
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async createNotification(data: any): Promise<NotificationItem> {
    return await fetchJson<NotificationItem>('/notifications', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async deleteNotification(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/notifications/${id}`, {
      method: 'DELETE',
    });
  },

  // Vendor Queries / Raise a Ticket
  async getVendorQueries(params?: {
    vendorUserId?: string;
    vendorEmail?: string;
    status?: string;
  }): Promise<VendorQuery[]> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.vendorUserId) searchParams.set('vendorUserId', params.vendorUserId);
      if (params?.vendorEmail) searchParams.set('vendorEmail', params.vendorEmail);
      if (params?.status) searchParams.set('status', params.status);
      const qs = searchParams.toString();
      const res = await fetchJson<VendorQuery[]>(`/vendor-queries${qs ? `?${qs}` : ''}`);
      return Array.isArray(res) ? res : [];
    } catch (e) {
      console.warn('API fallback for vendor queries:', e);
      return [];
    }
  },

  async createVendorQuery(data: {
    vendorUserId?: string;
    vendorName?: string;
    vendorEmail?: string;
    vendorPhone?: string;
    serviceName?: string;
    category?: string;
    subject?: string;
    queryText: string;
  }): Promise<VendorQuery> {
    return await fetchJson<VendorQuery>('/vendor-queries', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async updateVendorQuery(
    id: string,
    data: { status?: string; adminReply?: string }
  ): Promise<VendorQuery> {
    return await fetchJson<VendorQuery>(`/vendor-queries/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async deleteVendorQuery(id: string): Promise<{ success: boolean }> {
    return await fetchJson<{ success: boolean }>(`/vendor-queries/${id}`, {
      method: 'DELETE',
    });
  },
};
