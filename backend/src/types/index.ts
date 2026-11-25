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

export interface VendorPackage {
  id: string;
  name: string;
  price: number;
  description: string;
  popular?: boolean;
  features: string[];
  image?: string;
  images?: string[];
  video?: string;
  media?: any[];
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
  subscriptionPlan?: 'monthly' | '6months' | 'yearly';
  subscriptionStatus?: 'active' | 'inactive' | 'expired';
  subscriptionAmount?: number;
  subscriptionStartDate?: string;
  subscriptionExpiresAt?: string;
}

export interface VendorSubscription {
  id: string;
  vendorId: string;
  planDuration: 'monthly' | '6months' | 'yearly';
  amount: number;
  paymentMethod: string;
  transactionId: string;
  status: 'completed' | 'pending' | 'failed';
  startDate: string;
  expiresAt: string;
  createdAt: string;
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
  link?: string;
  createdAt?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  activePortal?: string | null;
  activePortalToken?: string | null;
  phone: string;
  avatar: string;
  address: string;
  city: string;
  savedCoupons: any[];
  preferences: Record<string, any>;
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

export interface VendorQueryItem {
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

