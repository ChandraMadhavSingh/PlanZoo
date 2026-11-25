export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  image?: string;
  itemCount?: number;
  displayOrder?: number;
  popularTags?: string[];
  isActive?: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  image: string;
  itemCount: number;
  displayOrder?: number;
  isActive?: boolean;
  subcategories: string[];
  subcategoriesList?: Subcategory[];
}

export interface State {
  id: string;
  name: string;
  code: string;
  type: string;
  capital: string;
  display_order?: number;
  is_active?: boolean;
  citiesCount?: number;
}

export interface City {
  id: string;
  state_id: string;
  name: string;
  state_name: string;
  slug: string;
  tier: string;
  is_popular: boolean;
  display_order?: number;
  is_active?: boolean;
}

export interface VendorPackage {
  id: string;
  name: string;
  price: number;
  description?: string;
  popular?: boolean;
  features?: string[];
  image?: string;
  images?: string[];
  video?: string;
  media?: Array<{ type: 'image' | 'video'; url: string; name?: string }>;
  isLive?: boolean;
}

export interface Vendor {
  id: string;
  name: string;
  businessOwner?: string;
  category: string;
  subcategory: string;
  coverImage: string;
  images: string[];
  logo: string;
  rating: number;
  reviewCount: number;
  startingPrice: number;
  priceUnit: string;
  city?: string;
  area?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
  googleMapsUrl?: string;
  mapAddress?: string;
  location: {
    city: string;
    area: string;
    distance: string;
    pincode?: string;
    latitude?: number | null;
    longitude?: number | null;
    googleMapsUrl?: string;
    mapAddress?: string;
  };
  verified: boolean;
  isLive?: boolean;
  featured?: boolean;
  badge?: string;
  about: string;
  services: string[];
  packages: VendorPackage[];
  amenities: string[];
  policies: string[];
  faqs: { question: string; answer: string }[];
  portfolio: {
    images: string[];
    videoUrl?: string;
    videos?: string[];
  };
  video?: string;
  videos?: string[];
  availability: string[];
  contactEmail: string;
  contactPhone: string;
  aadhaarNumber?: string;
  aadhaarCardUrl?: string;
  panNumber?: string;
  panCardUrl?: string;
  verificationStatus?: string;
  documentsSubmittedAt?: string;
  serviceStatus?: 'active' | 'suspended';
  isSuspended?: boolean;
  suspensionReason?: string;
  suspendedAt?: string;
  subscriptionPlan?: string;
  subscriptionStatus?: 'active' | 'inactive' | 'expired';
  subscriptionAmount?: number;
  subscriptionStartDate?: string;
  subscriptionExpiresAt?: string;
}

export interface VendorSubscription {
  id: string;
  vendorId: string;
  planDuration: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  status: 'completed' | 'pending' | 'failed' | string;
  startDate: string;
  expiresAt: string;
  createdAt: string;
}

export interface AdminSubscribedVendor {
  id: string;
  vendorId: string;
  serviceName: string;
  ownerName: string;
  category: string;
  subcategory?: string;
  categoryWithSubcategory: string;
  contactEmail: string;
  contactPhone: string;
  city?: string;
  area?: string;
  logo?: string;
  planRaw: string;
  planTier: string;
  planDuration: string;
  planLabel: string;
  amount: number;
  startDate: string;
  startDateFormatted: string;
  planValidTill: string;
  planValidTillFormatted: string;
  daysRemaining: number;
  status: 'active' | 'expiring_soon' | 'expired';
  isLive?: boolean;
  verified?: boolean;
  lastPaymentMethod: string;
  lastTransactionId: string;
  totalPlansTaken: number;
}

export interface AdminSubscriptionTransaction {
  id: string;
  subscriptionId: string;
  vendorId: string;
  serviceName: string;
  ownerName: string;
  category: string;
  subcategory?: string;
  categoryWithSubcategory: string;
  contactEmail: string;
  contactPhone: string;
  city?: string;
  area?: string;
  logo?: string;
  planRaw: string;
  planTier: string;
  planDuration: string;
  planLabel: string;
  amount: number;
  paymentMethod: string;
  transactionId: string;
  status: 'active' | 'expiring_soon' | 'expired';
  subscriptionStatus: string;
  startDate: string;
  startDateFormatted: string;
  expiresAt: string;
  planValidTillFormatted: string;
  daysRemaining: number;
  createdAt: string;
  createdAtFormatted: string;
  isLive?: boolean;
  verified?: boolean;
}

export interface AdminSubscriptionsData {
  vendors: AdminSubscribedVendor[];
  subscriptions: AdminSubscriptionTransaction[];
  summary: {
    totalSubscribedVendors: number;
    activeSubscriptions: number;
    expiringSoon: number;
    expiredSubscriptions: number;
    totalRevenue: number;
    dailyRevenue?: number;
    dailyTransactionsCount?: number;
    monthlyRevenue?: number;
    monthlyTransactionsCount?: number;
    yearlyRevenue?: number;
    yearlyTransactionsCount?: number;
    totalTransactions?: number;
    averageRevenuePerVendor?: number;
    revenueByTier?: Record<string, { revenue: number; count: number }>;
    revenueByDuration?: Record<string, { revenue: number; count: number }>;
    revenueByPaymentMethod?: Record<string, { revenue: number; count: number }>;
  };
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  subtitle: string;
  monthlyPrice: number;
  sixMonthDiscountPercent: number;
  sixMonthPrice: number;
  yearlyDiscountPercent: number;
  yearlyPrice: number;
  isPopular: boolean;
  features: string[];
  displayOrder: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface EventItem {
  id: string;
  userId: string;
  title: string;
  eventType: string;
  date: string;
  location: string;
  guestCount: number;
  budget: number;
  spent: number;
  remaining: number;
  pendingPayments: number;
  vendorsBooked: number;
  tasksCompleted: number;
  totalTasks: number;
  tasks: {
    id: string;
    title: string;
    category: string;
    dueDate: string;
    completed: boolean;
    assignedVendor?: string;
    cost?: number;
  }[];
  bookedVendorIds: string[];
}

export interface Booking {
  id: string;
  bookingCode: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  vendorId: string;
  vendorName: string;
  vendorImage: string;
  vendorCategory: string;
  serviceTitle: string;
  packageSelected: VendorPackage;
  eventDate: string;
  timeSlot: string;
  location: string;
  guestCount: number;
  specialRequirements: string;
  addOns: { name: string; price: number }[];
  basePrice: number;
  addOnTotal: number;
  tax: number;
  discount: number;
  totalAmount: number;
  advancePaid: number;
  remainingDue: number;
  paymentStatus: 'pending' | 'advance_paid' | 'fully_paid' | 'refunded';
  bookingStatus:
    | 'inquiry'
    | 'payment_pending'
    | 'confirmed'
    | 'in_progress'
    | 'completed'
    | 'cancelled'
    | 'refunded'
    | 'disputed';
  createdAt: string;
  eventId?: string;
  eventName?: string;
  invoiceNumber: string;
}

export interface PaymentTransaction {
  id: string;
  transactionId: string;
  bookingId: string;
  bookingCode: string;
  vendorName: string;
  amount: number;
  method: 'card' | 'upi' | 'netbanking' | 'wallet';
  status: 'completed' | 'pending' | 'refunded';
  date: string;
  type: 'advance' | 'full' | 'final_settlement' | 'refund';
  receiptNumber: string;
}

export interface Review {
  id: string;
  vendorId: string;
  customerName: string;
  customerAvatar: string;
  bookingId: string;
  rating: number;
  ratings: {
    quality: number;
    communication: number;
    value: number;
    punctuality: number;
    professionalism: number;
  };
  comment: string;
  eventType: string;
  eventDate: string;
  photos: string[];
  createdAt: string;
  verifiedBooking: boolean;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  sender: 'customer' | 'vendor' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
  attachments?: { type: 'image' | 'file'; url: string; name: string }[];
  packageCard?: {
    packageName: string;
    price: number;
    features: string[];
  };
  paymentCard?: {
    bookingId: string;
    amount: number;
    reason: string;
    paid: boolean;
  };
}

export interface ChatThread {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorLogo: string;
  vendorCategory: string;
  customerId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerAvatar?: string;
  verified: boolean;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  vendorUnreadCount?: number;
  customerUnreadCount?: number;
  online: boolean;
}

export interface NotificationItem {
  id: string;
  userId?: string;
  targetRole?: 'admin' | 'vendor' | 'customer' | 'all' | string;
  title: string;
  message: string;
  type: 'booking' | 'payment' | 'message' | 'offer' | 'reminder' | 'info' | 'alert' | 'success' | string;
  timestamp: string;
  read: boolean;
  isRead?: boolean;
  is_read?: boolean;
  link?: string;
  createdAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  role?: string;
  activePortal?: 'customer' | 'vendor' | null;
  activePortalToken?: string | null;
  phone: string;
  avatar: string;
  address: string;
  city: string;
  walletBalance?: number;
  loyaltyPoints?: number;
  status?: 'active' | 'suspended';
  isSuspended?: boolean;
  suspendedAt?: string | null;
  suspensionReason?: string | null;
  savedCoupons: { code: string; discount?: number; discountPercent?: number; maxDiscount?: number; minBooking: number; title: string }[];
  preferences: {
    eventTypes: string[];
    preferredCities: string[];
    budgetTier: string;
    notifications: {
      email: boolean;
      whatsapp: boolean;
      sms: boolean;
    };
  };
}

export interface SiteSectionItem {
  id: string;
  section_key: string;
  title: string;
  subtitle: string;
  badge?: string;
  image_url?: string | null;
  metadata?: Record<string, any>;
  is_active?: boolean;
}

export interface CategoryTabItem {
  id: string;
  name: string;
  category_id?: string;
  category_filter?: string;
  href: string;
  icon_type?: string;
  banner_badge?: string;
  display_order: number;
  is_active?: boolean;
}

export interface EventTypeItem {
  id: string;
  name: string;
  slug: string;
  default_guest_count: number;
  default_budget: number;
  icon: string;
  display_order: number;
  is_active?: boolean;
}

export interface PopularLocationItem {
  id: string;
  pincode: string;
  city: string;
  state: string;
  is_default: boolean;
  display_order: number;
  is_active?: boolean;
}

export interface VendorVisitAnalytics {
  day: {
    todayTotal: number;
    yesterdayTotal: number;
    percentChange: number;
    uniqueVisitorsToday: number;
    peakHour: string;
    hourly: { hour: string; label: string; visits: number }[];
    subservicesToday: { name: string; visits: number }[];
    recentLogs: {
      id: string;
      visitorName: string;
      city: string;
      device: string;
      referrer: string;
      subserviceName: string;
      visitedAt: string;
    }[];
  };
  month: {
    monthTotal: number;
    lastMonthTotal: number;
    percentChange: number;
    uniqueVisitorsMonth: number;
    dailyAverage: number;
    conversionRate: number;
    daily: { day: number; label: string; visits: number }[];
    weekly: { week: string; visits: number }[];
    topSources: { source: string; count: number; percentage: number }[];
    subservicesMonth: { name: string; visits: number }[];
  };
  overall: {
    totalVisits: number;
    uniqueVisitors: number;
    totalInquiries: number;
    conversionRate: number;
    byDevice: { device: string; visits: number; percentage: number }[];
    byCity: { city: string; visits: number; percentage: number }[];
    bySubservice: { name: string; visits: number }[];
    monthlyHistory: { monthLabel: string; visits: number }[];
  };
  leads?: VendorLeadAnalytics;
}

export interface VendorLeadItem {
  id: string;
  vendorId: string;
  vendorName?: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  type: 'chat' | 'whatsapp' | 'call' | string;
  subserviceId?: string;
  subserviceName?: string;
  notes?: string;
  createdAt: string;
}

export interface VendorLeadAnalytics {
  totalLeads: number;
  chatLeads: number;
  whatsappLeads: number;
  callLeads: number;
  todayLeads: number;
  monthLeads: number;
  monthLabel?: string;
  allTimeLeads?: number;
  leads: VendorLeadItem[];
}

export interface VendorQuery {
  id: string;
  ticketCode: string;
  vendorUserId?: string;
  vendorName: string;
  vendorEmail?: string;
  vendorPhone?: string;
  serviceName?: string;
  category?: string;
  subject?: string;
  queryText: string;
  status: 'open' | 'in_progress' | 'resolved' | string;
  adminReply?: string;
  repliedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

