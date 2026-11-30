'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Store,
  Sparkles,
  PlusCircle,
  CreditCard,
  FileText,
  FileCheck,
  AlertCircle,
  Image as ImageIcon,
  CheckCircle2,
  Check,
  Trash2,
  Layers,
  DollarSign,
  MapPin,
  Tag,
  Star,
  Users,
  Calendar,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Upload,
  Info,
  ShieldCheck,
  Phone,
  Mail,
  Sliders,
  ChevronRight,
  ChevronDown,
  LogOut,
  ExternalLink,
  Clock,
  Briefcase,
  PackagePlus,
  RefreshCw,
  Lock,
  Search,
  Filter,
  Edit3,
  LayoutDashboard,
  Settings,
  X,
  UploadCloud,
  Video,
  Film,
  Camera,
  Plus,
  Globe,
  Copy,
  MessageSquare,
  TrendingUp,
  User,
  Bell,
  Ticket,
  type LucideProps,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, VendorPackage, City, Category, SubscriptionPlan } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { derivePlanLimits } from '@/lib/subscriptionPlans';
import { safeSetLocalStorage } from '@/lib/safe-browser';
import VendorChatSection from '@/components/VendorChatSection';
import VendorVisitCountSection from '@/components/VendorVisitCountSection';
import VendorNotificationsSection from '@/components/VendorNotificationsSection';
import VendorProfileSection from '@/components/VendorProfileSection';
import VendorSettingsSection from '@/components/VendorSettingsSection';
import VendorRaiseTicketSection from '@/components/VendorRaiseTicketSection';
import VendorSubscriptionModal from '@/components/VendorSubscriptionModal';
import SearchableCitySelect from '@/components/SearchableCitySelect';
import VendorLocationMapPicker from '@/components/VendorLocationMapPicker';
import PlanZooLogo from '@/components/PlanZooLogo';
import {
  shouldVendorLogoutDueToCustomer,
  isSameContact,
  clearVendorSession,
} from '@/lib/auth-sync';

// Curated high-res photo sets by category for 1-click professional demonstration
const PRESET_GALLERIES: Record<string, string[]> = {
  Venues: [
    'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1545232979-8bf68ee9b1af?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1200&q=80',
  ],
  Photographers: [
    'https://images.unsplash.com/photo-1537633552985-df8429e8048b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1606800052052-a08af7148866?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
  ],
  Catering: [
    'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=1200&q=80',
  ],
  Decorators: [
    'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1527529482837-4698179dc6ce?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80',
  ],
  'DJ & Sound': [
    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
  ],
  'Makeup & Beauty': [
    'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=1200&q=80',
  ],
};

// Helper to determine if vendor explicitly registered a valid subcategory
const hasValidSubcategory = (sub?: string | null): boolean => {
  if (!sub) return false;
  const s = sub.trim().toLowerCase();
  return Boolean(
    s &&
    s !== 'none' &&
    s !== 'n/a' &&
    s !== 'na' &&
    s !== 'null' &&
    s !== 'undefined' &&
    s !== 'standard' &&
    s !== 'event service' &&
    s !== 'premium event service' &&
    s !== 'subcategory service' &&
    s !== 'general'
  );
};

export default function VendorDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  // Active Vendor User Session
  const [vendorUser, setVendorUser] = useState<any>(null);

  // Vendor Account Dropdown Menu State
  const [vendorMenuOpen, setVendorMenuOpen] = useState(false);
  const vendorMenuRef = useRef<HTMLDivElement>(null);
  const vendorDrawerRef = useRef<HTMLElement>(null);

  // Universal Vendor Portal Search Bar State
  const [portalSearchQuery, setPortalSearchQuery] = useState<string>('');
  const [portalSearchOpen, setPortalSearchOpen] = useState<boolean>(false);
  const [portalSearchActiveIdx, setPortalSearchActiveIdx] = useState<number>(0);
  const portalSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node;
      if (
        vendorMenuRef.current &&
        !vendorMenuRef.current.contains(target) &&
        (!vendorDrawerRef.current || !vendorDrawerRef.current.contains(target))
      ) {
        setVendorMenuOpen(false);
      }
      if (portalSearchRef.current && !portalSearchRef.current.contains(target)) {
        setPortalSearchOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVendorMenuOpen(false);
        setPortalSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  // Lock body scroll on phone view while the sliding vendor drawer is open
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncScrollLock = () => {
      const isPhone = window.matchMedia('(max-width: 768px)').matches;
      document.body.style.overflow = vendorMenuOpen && isPhone ? 'hidden' : '';
    };
    syncScrollLock();
    window.addEventListener('resize', syncScrollLock);
    return () => {
      window.removeEventListener('resize', syncScrollLock);
      document.body.style.overflow = '';
    };
  }, [vendorMenuOpen]);

  // Navigation State
  const [activeTab, setActiveTab] = useState<'register' | 'services' | 'chat' | 'visits' | 'notifications' | 'profile' | 'settings' | 'raise-ticket'>('services');
  const [vendorChatUnreadCount, setVendorChatUnreadCount] = useState<number>(0);
  const [vendorNotifsUnreadCount, setVendorNotifsUnreadCount] = useState<number>(0);


  // Backend Live Data
  const [vendorsList, setVendorsList] = useState<Vendor[]>([]);
  const [dbSubscriptionPlans, setDbSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [expandedVendorId, setExpandedVendorId] = useState<string | null>(null);

  // Search & Filter in "My Services"
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Service Registration Form State
  const [serviceName, setServiceName] = useState('');
  const [category, setCategory] = useState('Venues');
  const [subcategory, setSubcategory] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [area, setArea] = useState('Bandra West');
  const [pincode, setPincode] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [mapAddress, setMapAddress] = useState('');
  const [startingPrice, setStartingPrice] = useState<number>(45000);
  const [priceUnit, setPriceUnit] = useState('per event');
  const [about, setAbout] = useState('');
  const [contactEmail, setContactEmail] = useState('partner@planzoo.in');
  const [contactPhone, setContactPhone] = useState('+91 98765 43210');

  // Database Cities State (36 States & 1,200+ Cities)
  const [dbCities, setDbCities] = useState<City[]>([]);

  // Database Categories State (Auto-detected from MySQL categories table)
  const [dbCategories, setDbCategories] = useState<Category[]>([]);
  const [isManualCity, setIsManualCity] = useState(false);

  const groupedCitiesByState = useMemo(() => {
    if (dbCities.length === 0) return null;

    // 1. Separate Top Popular Cities
    const popularList = dbCities.filter((c) => c.is_popular);
    popularList.sort((a, b) => a.name.localeCompare(b.name));

    // 2. Group rest by State
    const stateGroups: Record<string, City[]> = {};
    for (const c of dbCities) {
      const st = c.state_name || 'Other Regions';
      if (!stateGroups[st]) stateGroups[st] = [];
      stateGroups[st].push(c);
    }

    // Sort cities inside each state alphabetically
    for (const st of Object.keys(stateGroups)) {
      stateGroups[st].sort((a, b) => a.name.localeCompare(b.name));
    }

    // Sort states alphabetically
    const sortedStates = Object.keys(stateGroups).sort((a, b) => a.localeCompare(b));

    const finalGroups: Record<string, City[]> = {};
    if (popularList.length > 0) {
      finalGroups['⭐ Top Metro & Popular Cities'] = popularList;
    }
    for (const st of sortedStates) {
      finalGroups[st] = stateGroups[st];
    }

    return finalGroups;
  }, [dbCities]);

  // Multiple Images & Videos State
  const [images, setImages] = useState<string[]>(PRESET_GALLERIES['Venues']);
  const [videos, setVideos] = useState<string[]>([]);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [coverIndex, setCoverIndex] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);

  // Subservices / Packages State
  const [packages, setPackages] = useState<VendorPackage[]>([]);

  // Selected Amenities / Facilities
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [customAmenityInput, setCustomAmenityInput] = useState('');

  // Submission Status
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successVendor, setSuccessVendor] = useState<Vendor | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Popup notification message for vendor verification approval
  const [pendingNoticeToast, setPendingNoticeToast] = useState<string | null>(null);

  // Tracking user's own registered vendor services
  const [myVendorIds, setMyVendorIds] = useState<string[]>([]);

  // Edit Service & Subservices Modal State
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editServiceName, setEditServiceName] = useState('');
  const [editCategory, setEditCategory] = useState('Venues');
  const [editSubcategory, setEditSubcategory] = useState('');
  const [editCity, setEditCity] = useState('Mumbai');
  const [editArea, setEditArea] = useState('');
  const [editPincode, setEditPincode] = useState('');
  const [editLatitude, setEditLatitude] = useState<number | null>(null);
  const [editLongitude, setEditLongitude] = useState<number | null>(null);
  const [editGoogleMapsUrl, setEditGoogleMapsUrl] = useState('');
  const [editMapAddress, setEditMapAddress] = useState('');
  const [editStartingPrice, setEditStartingPrice] = useState<number>(10000);
  const [editPriceUnit, setEditPriceUnit] = useState('per event');
  const [editAbout, setEditAbout] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editVideos, setEditVideos] = useState<string[]>([]);
  const [editCustomImageUrl, setEditCustomImageUrl] = useState('');
  const editFileInputRef = useRef<HTMLInputElement>(null);
  const editVideoFileInputRef = useRef<HTMLInputElement>(null);
  const [editPackages, setEditPackages] = useState<VendorPackage[]>([]);
  const [editAmenities, setEditAmenities] = useState<string[]>([]);
  const [editAmenityInput, setEditAmenityInput] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Add & Edit Sub Service Modal State
  const [isSubServiceModalOpen, setIsSubServiceModalOpen] = useState(false);
  const [subServiceMode, setSubServiceMode] = useState<'add' | 'edit'>('add');
  const [subServiceEditingPkgId, setSubServiceEditingPkgId] = useState<string | null>(null);
  const [subServiceVendorId, setSubServiceVendorId] = useState('');
  const [subServiceName, setSubServiceName] = useState('');
  const [subServicePrice, setSubServicePrice] = useState<number | ''>('');
  const [subServiceDescription, setSubServiceDescription] = useState('');
  const [subServiceFeatures, setSubServiceFeatures] = useState<string[]>([]);
  const [newSubFeatureInput, setNewSubFeatureInput] = useState('');
  const [subServiceMedia, setSubServiceMedia] = useState<Array<{ type: 'image' | 'video'; url: string; name: string }>>([]);
  const subServiceFileInputRef = useRef<HTMLInputElement>(null);
  const [isSavingSubService, setIsSavingSubService] = useState(false);
  const [subServiceError, setSubServiceError] = useState<string | null>(null);

  // View mode for Your Dashboard: 'overview' (all registered categories & subcategories) or 'fullscreen' (detailed service page)
  const [dashboardViewMode, setDashboardViewMode] = useState<'overview' | 'fullscreen'>('overview');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  // 4 Button Type Tabs for Dashboard Overview: 'ALL' | 'REGISTERED SERVICE' | 'REGISTERED SUBSERVICE' | 'LIVE AT USER PORTAL'
  const [dashboardOverviewTab, setDashboardOverviewTab] = useState<'ALL' | 'REGISTERED SERVICE' | 'REGISTERED SUBSERVICE' | 'LIVE AT USER PORTAL' | 'OFF LIVE'>('ALL');
  const [copiedPortalId, setCopiedPortalId] = useState<string | null>(null);

  const handleCopyPortalLink = (vendorId: string) => {
    const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/vendors/${vendorId}`;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(url);
      setCopiedPortalId(vendorId);
      setTimeout(() => setCopiedPortalId(null), 2500);
    }
  };

  // Load live data from MySQL backend
  const loadBackendData = async () => {
    setIsLoadingData(true);
    try {
      const [v, citiesData, categoriesData, plansData] = await Promise.all([
        api.getVendors({ liveOnly: false }).catch(() => []),
        api.getCitiesList().catch(() => []),
        api.getCategories().catch(() => []),
        api.getSubscriptionPlans().catch(() => []),
      ]);
      setVendorsList(v);
      if (citiesData && citiesData.length > 0) {
        setDbCities(citiesData);
      }
      if (categoriesData && categoriesData.length > 0) {
        setDbCategories(categoriesData);
      }
      if (Array.isArray(plansData) && plansData.length > 0) {
        setDbSubscriptionPlans(plansData);
      }
    } catch (err) {
      console.error('Error loading vendor dashboard data:', err);
    } finally {
      setIsLoadingData(false);
    }
  };

  const [isAuthChecking, setIsAuthChecking] = useState(true);

  useEffect(() => {
    let isMounted = true;

    const verifyAndLoadVendor = async () => {
      if (typeof window === 'undefined') return;

      const stored = localStorage.getItem('planzoo_vendor_user') || localStorage.getItem('planzo_vendor_user');
      let parsed: any = null;
      if (stored) {
        try {
          parsed = JSON.parse(stored);
        } catch { }
      }

      const vendorToken = localStorage.getItem('planzoo_vendor_token') || localStorage.getItem('planzo_vendor_token');
      if (!parsed || !parsed.id || !vendorToken || !vendorToken.includes('.')) {
        // No valid authenticated vendor session -> redirect to vendor login
        localStorage.removeItem('planzoo_vendor_user');
        localStorage.removeItem('planzoo_vendor_token');
        if (isMounted) {
          setVendorUser(null);
          setIsAuthChecking(false);
        }
        router.push('/vendor/login');
        return;
      }

      // Mutual exclusion check against Customer session
      if (shouldVendorLogoutDueToCustomer(parsed)) {
        console.warn(`[PlanZoo Auth] Vendor ${parsed.name} is currently logged in to Customer Portal with same contact. Automatically logging out.`);
        clearVendorSession();
        if (isMounted) {
          setVendorUser(null);
          setIsAuthChecking(false);
        }
        router.push('/vendor/login?error=switched_to_customer');
        return;
      }

      // Strictly verify vendor existence in MySQL database
      try {
        const liveVendor = await api.getUserProfile(parsed.id);
        if (!liveVendor || !liveVendor.id) {
          // Vendor account has been deleted from the database!
          console.warn(`Vendor account ${parsed.id} was deleted from database. Invalidate session.`);
          localStorage.removeItem('planzoo_vendor_user');
          localStorage.removeItem('planzoo_vendor_token');
          if (isMounted) {
            setVendorUser(null);
            setIsAuthChecking(false);
          }
          router.push('/vendor/login?error=account_deleted');
          return;
        }

        // Mutual exclusion check on database profile
        if (shouldVendorLogoutDueToCustomer(liveVendor)) {
          console.warn(`[PlanZoo Auth] Vendor ${liveVendor.name} active on Customer Portal with same contact. Automatically logging out.`);
          clearVendorSession();
          if (isMounted) {
            setVendorUser(null);
            setIsAuthChecking(false);
          }
          router.push('/vendor/login?error=switched_to_customer');
          return;
        }

        parsed = liveVendor;
        safeSetLocalStorage('planzoo_vendor_user', JSON.stringify(liveVendor));
      } catch (err: any) {
        // Invalidate session if the token was rejected or the account no longer exists
        if (
          err?.status === 401 ||
          err?.status === 403 ||
          err?.status === 404 ||
          err?.message?.toLowerCase().includes('not found')
        ) {
          console.warn('Vendor session invalid or account not found, redirecting to login.');
          localStorage.removeItem('planzoo_vendor_user');
          localStorage.removeItem('planzoo_vendor_token');
          if (isMounted) {
            setVendorUser(null);
            setIsAuthChecking(false);
          }
          router.push('/vendor/login?error=account_deleted');
          return;
        }
        // Temporary network/backend error: preserve local authenticated session
        console.warn('Could not verify vendor account with database due to network error, keeping local session:', err);
      }

      if (!isMounted) return;

      setVendorUser(parsed);
      if (parsed.email) setContactEmail(parsed.email);
      if (parsed.phone) setContactPhone(parsed.phone);
      if (parsed.preferences?.businessName) setServiceName(parsed.preferences.businessName);
      if (parsed.preferences?.category) setCategory(parsed.preferences.category);
      if (parsed.city) setCity(parsed.city);

      // Load registered vendor IDs for this vendor account
      const allLoadedIds = new Set<string>();
      const userKey = `planzoo_my_vendor_ids_${parsed.id || 'default'}`;
      const userStored = localStorage.getItem(userKey) || localStorage.getItem(`planzo_my_vendor_ids_${parsed.id || 'default'}`);
      if (userStored) {
        try {
          (JSON.parse(userStored) as string[]).forEach((id) => allLoadedIds.add(id));
        } catch { }
      }
      setMyVendorIds(Array.from(allLoadedIds));

      // Check if routed with ?tab=dashboard or ?tab=services
      const urlParams = new URLSearchParams(window.location.search);
      const tabParam = urlParams.get('tab');
      if (tabParam === 'services' || tabParam === 'dashboard') {
        setActiveTab('services');
      } else if (tabParam === 'chat' || tabParam === 'messages') {
        setActiveTab('chat');
      } else if (tabParam === 'visits' || tabParam === 'visit-count' || tabParam === 'visit' || tabParam === 'lead' || tabParam === 'leads') {
        setActiveTab('visits');
      } else if (tabParam === 'notifications' || tabParam === 'notification' || tabParam === 'notifs') {
        setActiveTab('notifications');
      } else if (tabParam === 'profile' || tabParam === 'my-profile') {
        setActiveTab('profile');
      } else if (tabParam === 'settings' || tabParam === 'setting') {
        setActiveTab('settings');
      } else if (tabParam === 'raise-ticket' || tabParam === 'raise-a-ticket' || tabParam === 'ticket') {
        setActiveTab('raise-ticket');
      }

      setIsAuthChecking(false);
      await loadBackendData();
    };

    verifyAndLoadVendor();

    // Cross-tab and real-time portal switch listeners
    const handlePortalSwitch = (e: any) => {
      const detail = e?.detail;
      if (detail?.portal === 'customer') {
        const stored = localStorage.getItem('planzoo_vendor_user') || localStorage.getItem('planzo_vendor_user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (isSameContact(parsed, detail.user)) {
              clearVendorSession();
              setVendorUser(null);
              router.push('/vendor/login?error=switched_to_customer');
            }
          } catch { }
        }
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'planzoo_portal_switch_event' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.portal === 'customer') {
            const stored = localStorage.getItem('planzoo_vendor_user') || localStorage.getItem('planzo_vendor_user');
            if (stored) {
              const parsed = JSON.parse(stored);
              if (isSameContact(parsed, data)) {
                clearVendorSession();
                setVendorUser(null);
                router.push('/vendor/login?error=switched_to_customer');
              }
            }
          }
        } catch { }
      }
    };

    window.addEventListener('planzoo_portal_switch', handlePortalSwitch);
    window.addEventListener('planzoo_vendor_auth_changed', verifyAndLoadVendor);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      isMounted = false;
      window.removeEventListener('planzoo_portal_switch', handlePortalSwitch);
      window.removeEventListener('planzoo_vendor_auth_changed', verifyAndLoadVendor);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [router]);

  const handleVendorLogout = () => {
    const currId = vendorUser?.id;
    if (typeof window !== 'undefined') {
      clearVendorSession();
    }
    setVendorUser(null);
    if (currId) {
      api.logoutUser(currId, 'vendor');
    }
    router.push('/vendor/login?logout=true');
  };

  // Auto-dismiss pending notification toast after 8 seconds
  useEffect(() => {
    if (!pendingNoticeToast) return;
    const timer = setTimeout(() => {
      setPendingNoticeToast(null);
    }, 8000);
    return () => clearTimeout(timer);
  }, [pendingNoticeToast]);


  // When category changes, set preset images and default price unit (do NOT force subcategory without vendor input)
  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    if (PRESET_GALLERIES[newCat]) {
      setImages(PRESET_GALLERIES[newCat]);
      setCoverIndex(0);
    }
    if (newCat === 'Venues') {
      setPriceUnit('per event');
    } else if (newCat === 'Photographers') {
      setPriceUnit('per day');
    } else if (newCat === 'Catering') {
      setPriceUnit('per plate');
    } else if (newCat === 'Decorators') {
      setPriceUnit('per event');
    } else if (newCat === 'DJ & Sound') {
      setPriceUnit('per event');
    } else if (newCat === 'Makeup & Beauty') {
      setPriceUnit('per session');
    }
  };

  // Image Management
  const addImageUrl = () => {
    if (!customImageUrl.trim()) return;
    if (images.length >= activePlanLimits.maxPhotos) {
      alert(`Photo limit reached! Your ${activePlanLimits.label} allows a maximum of ${activePlanLimits.maxPhotos} service photos. Please upgrade your subscription plan to upload more photos.`);
      return;
    }
    setImages((prev) => [...prev, customImageUrl.trim()].slice(0, activePlanLimits.maxPhotos));
    setCustomImageUrl('');
  };

  const removeImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    if (coverIndex === indexToRemove) {
      setCoverIndex(0);
    } else if (coverIndex > indexToRemove) {
      setCoverIndex(coverIndex - 1);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = Math.max(0, activePlanLimits.maxPhotos - images.length);
    if (remaining <= 0) {
      alert(`Photo limit reached! Your ${activePlanLimits.label} allows up to ${activePlanLimits.maxPhotos} service photos. Please upgrade your subscription plan to upload more photos.`);
      e.target.value = '';
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      alert(`Your ${activePlanLimits.label} allows up to ${activePlanLimits.maxPhotos} photos. Only ${remaining} photo(s) could be selected.`);
    }

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (!rawResult) return;

        // Compress image via canvas
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const maxDim = 1200;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.82);
            setImages((prev) => [...prev, compressed]);
          } else {
            setImages((prev) => [...prev, rawResult]);
          }
        };
        img.src = rawResult;
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.size > 50 * 1024 * 1024) {
        alert(`Video "${file.name}" exceeds 50MB. Please select a shorter video clip.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (rawResult) {
          setVideos((prev) => [...prev, rawResult]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeVideo = (index: number) => {
    setVideos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const loadPresetGallery = () => {
    const preset = PRESET_GALLERIES[category] || PRESET_GALLERIES['Venues'];
    setImages(preset);
    setCoverIndex(0);
  };

  // Subservices & Packages Management
  const addPackage = () => {
    if (packages.length >= activePlanLimits.maxSubServices) {
      alert(
        `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service(s). Please upgrade your subscription plan to Growth or Premium to add more.`
      );
      return;
    }
    const newPkg: VendorPackage = {
      id: `pkg-${Date.now()}`,
      name: `Custom Package ${packages.length + 1}`,
      price: Math.round(startingPrice * (1 + packages.length * 0.4)),
      description: 'Comprehensive tier customized for specific client requirements.',
      popular: false,
      features: ['Dedicated Event Specialist', 'High Priority Turnaround', 'Flexible Schedule'],
      media: [],
      images: [],
      video: '',
    };
    setPackages((prev) => [...prev, newPkg]);
  };

  const updatePackage = (id: string, field: keyof VendorPackage, value: any) => {
    setPackages((prev) =>
      prev.map((pkg) => (pkg.id === id ? { ...pkg, [field]: value } : pkg))
    );
  };

  const removePackage = (id: string) => {
    setPackages((prev) => prev.filter((pkg) => pkg.id !== id));
  };

  const handlePackageMediaUpload = (pkgId: string, files: FileList | null, forcedType?: 'image' | 'video') => {
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isVideo = forcedType === 'video' || file.type.startsWith('video');

      if (isVideo && file.size > 50 * 1024 * 1024) {
        alert(`Video "${file.name}" exceeds 50MB. Please select a shorter video clip.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (!rawResult) return;

        if (!isVideo) {
          // Compress image via canvas
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxDim = 1000;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressedUrl = canvas.toDataURL('image/jpeg', 0.78);
              addMediaToPackage(pkgId, { type: 'image', url: compressedUrl, name: file.name });
            } else {
              addMediaToPackage(pkgId, { type: 'image', url: rawResult, name: file.name });
            }
          };
          img.src = rawResult;
        } else {
          // Video upload
          addMediaToPackage(pkgId, { type: 'video', url: rawResult, name: file.name });
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const addMediaToPackage = (pkgId: string, item: { type: 'image' | 'video'; url: string; name: string }) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        const currentMedia = Array.isArray(pkg.media) ? [...pkg.media] : [];
        const updatedMedia = [...currentMedia, item];
        const imagesOnly = updatedMedia.filter((m) => m.type === 'image').map((m) => m.url);
        const videosOnly = updatedMedia.filter((m) => m.type === 'video').map((m) => m.url);

        return {
          ...pkg,
          media: updatedMedia,
          images: imagesOnly,
          image: imagesOnly[0] || pkg.image || '',
          video: videosOnly[0] || pkg.video || '',
        };
      })
    );
  };

  const removePackageMediaItem = (pkgId: string, mediaIndex: number) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        const currentMedia = Array.isArray(pkg.media) ? [...pkg.media] : [];
        const updatedMedia = currentMedia.filter((_, idx) => idx !== mediaIndex);
        const imagesOnly = updatedMedia.filter((m) => m.type === 'image').map((m) => m.url);
        const videosOnly = updatedMedia.filter((m) => m.type === 'video').map((m) => m.url);

        return {
          ...pkg,
          media: updatedMedia,
          images: imagesOnly,
          image: imagesOnly[0] || '',
          video: videosOnly[0] || '',
        };
      })
    );
  };

  const togglePackageFeature = (pkgId: string, featureIndex: number, newValue: string) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        const newFeatures = [...pkg.features];
        newFeatures[featureIndex] = newValue;
        return { ...pkg, features: newFeatures };
      })
    );
  };

  const addFeatureToPackage = (pkgId: string) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        return { ...pkg, features: [...pkg.features, 'New inclusion or deliverable'] };
      })
    );
  };

  const removeFeatureFromPackage = (pkgId: string, featureIndex: number) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg.id !== pkgId) return pkg;
        return {
          ...pkg,
          features: pkg.features.filter((_, idx) => idx !== featureIndex),
        };
      })
    );
  };

  // Custom Amenities / Facilities Handlers for Registration
  const handleAddAmenity = () => {
    const trimmed = customAmenityInput.trim();
    if (!trimmed) return;
    const items = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    setSelectedAmenities((prev) => {
      const existingLower = new Set(prev.map((a) => a.toLowerCase()));
      const uniqueNew = items.filter((item) => !existingLower.has(item.toLowerCase()));
      return [...prev, ...uniqueNew];
    });
    setCustomAmenityInput('');
  };

  const handleRemoveAmenity = (indexToRemove: number) => {
    setSelectedAmenities((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Custom Amenities / Facilities Handlers for Edit Modal
  const handleAddEditAmenity = () => {
    const trimmed = editAmenityInput.trim();
    if (!trimmed) return;
    const items = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    setEditAmenities((prev) => {
      const existingLower = new Set(prev.map((a) => a.toLowerCase()));
      const uniqueNew = items.filter((item) => !existingLower.has(item.toLowerCase()));
      return [...prev, ...uniqueNew];
    });
    setEditAmenityInput('');
  };

  const handleRemoveEditAmenity = (indexToRemove: number) => {
    setEditAmenities((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Submit service directly to Admin Portal for verification & approval (No Aadhaar or PAN required)
  const handleRegisterServiceDirectly = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Enforce Subscription Plan Limit: One service listing for Starter, 3 for Growth, 10 for Premium
    if (allMyRegisteredVendors.length >= activePlanLimits.maxServices) {
      setErrorMessage(
        `Subscription plan limit reached! Your ${activePlanLimits.label} allows a maximum of ${activePlanLimits.maxServices} service listing(s). You have already registered ${allMyRegisteredVendors.length} service(s). Please upgrade your subscription plan to add more services.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (packages.length > activePlanLimits.maxSubServices) {
      setErrorMessage(
        `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service(s). Please remove extra sub-service packages before proceeding.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (!serviceName.trim()) {
      setErrorMessage('Please enter your service/business name before submitting.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (images.length === 0) {
      setErrorMessage('Please add at least one image to showcase your service.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setIsSubmitting(true);

    try {
      const coverImage = images[coverIndex] || images[0];

      // Ensure reliable coordinates are always present
      let resolvedLat = latitude !== null ? Number(latitude) : null;
      let resolvedLng = longitude !== null ? Number(longitude) : null;
      let resolvedMapsUrl = googleMapsUrl.trim();
      let resolvedMapAddress = mapAddress.trim();

      if (resolvedLat === null || resolvedLng === null) {
        const cleanC = (city || '').toLowerCase();
        if (cleanC.includes('bhilai')) {
          resolvedLat = 21.2298182;
          resolvedLng = 81.3455204;
        } else if (cleanC.includes('raipur')) {
          resolvedLat = 21.2513844;
          resolvedLng = 81.6296413;
        } else if (cleanC.includes('durg')) {
          resolvedLat = 21.190449;
          resolvedLng = 81.284920;
        } else {
          resolvedLat = 21.2298182;
          resolvedLng = 81.3455204;
        }
      }
      if (!resolvedMapsUrl && resolvedLat !== null && resolvedLng !== null) {
        resolvedMapsUrl = `https://www.google.com/maps?q=${resolvedLat},${resolvedLng}`;
      }
      if (!resolvedMapAddress) {
        resolvedMapAddress = [area.trim(), city].filter(Boolean).join(', ') || city || 'Bhilai';
      }

      const payload: Partial<Vendor> = {
        name: serviceName.trim(),
        businessOwner: vendorUser?.name || '',
        category,
        subcategory: subcategory.trim() ? subcategory.trim() : undefined,
        coverImage,
        images,
        logo: coverImage,
        rating: 0,
        reviewCount: 0,
        startingPrice: Number(startingPrice) || 0,
        priceUnit,
        location: {
          city,
          area: area.trim(),
          distance: '',
          pincode: pincode.trim() || undefined,
          latitude: resolvedLat,
          longitude: resolvedLng,
          googleMapsUrl: resolvedMapsUrl,
          mapAddress: resolvedMapAddress,
        },
        pincode: pincode.trim() || undefined,
        latitude: resolvedLat,
        longitude: resolvedLng,
        googleMapsUrl: resolvedMapsUrl,
        mapAddress: resolvedMapAddress,
        verified: false,
        isLive: false,
        featured: false,
        badge: 'Pending Verification',
        about:
          about.trim() ||
          `${serviceName} is a top-rated ${category.toLowerCase()} service provider in ${city}, delivering bespoke event experiences with master craftsmanship and verified quality.`,
        services: packages.slice(0, activePlanLimits.maxSubServices).map((p) => p.name),
        packages: packages.slice(0, activePlanLimits.maxSubServices),
        amenities: selectedAmenities,
        portfolio: {
          images,
          videoUrl: videos[0] || undefined,
          videos,
        },
        videos,
        video: videos[0] || '',
        contactEmail,
        contactPhone,
        verificationStatus: 'PENDING',
      };

      const created = await api.createVendor(payload);
      setSuccessVendor(null);

      // Pop notification at vendor portal (backend persists vendor & admin approval notifications atomically)
      setPendingNoticeToast('after verify by admin your service will visible at your dashboard');

      // Track created vendor ID for this vendor account
      const updatedIds = Array.from(new Set([...myVendorIds, created.id]));
      setMyVendorIds(updatedIds);
      if (typeof window !== 'undefined') {
        safeSetLocalStorage(`planzoo_my_vendor_ids_${vendorUser?.id || 'default'}`, JSON.stringify(updatedIds));
      }

      await loadBackendData(); // refresh live list

      // Reset form fields
      setServiceName('');
      setAbout('');
      setVideos([]);
      setPackages([]);
      setSelectedAmenities([]);
      setCustomAmenityInput('');
      setImages([]);
      setCoverIndex(0);
      setLatitude(null);
      setLongitude(null);
      setGoogleMapsUrl('');
      setMapAddress('');

      // Send that service to dashboard section immediately
      setActiveTab('services');
      setDashboardViewMode('overview');
      setDashboardOverviewTab('ALL');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      console.error('Service registration error:', err);
      setErrorMessage(err.message || 'Failed to submit service for verification. Please check backend connection.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const [togglingLiveId, setTogglingLiveId] = useState<string | null>(null);
  const [togglingPkgId, setTogglingPkgId] = useState<string | null>(null);
  const [liveSuccessToast, setLiveSuccessToast] = useState<string | null>(null);
  const [subscriptionModalVendor, setSubscriptionModalVendor] = useState<Vendor | null>(null);

  // Main Service Live / Off Live toggle
  const handleToggleServiceLive = async (vendorId: string, targetLiveStatus: boolean) => {
    const targetVendor = vendorsList.find((v) => v.id === vendorId);
    const vendorName = targetVendor?.name || 'Service';

    if (targetLiveStatus) {
      // Check if vendor has an active subscription
      const hasActiveSub =
        targetVendor?.subscriptionStatus === 'active' &&
        targetVendor?.subscriptionExpiresAt &&
        new Date(targetVendor.subscriptionExpiresAt).getTime() > Date.now();

      if (!hasActiveSub) {
        router.push(`/vendor-dashboard/subscription?vendorId=${vendorId}`);
        return;
      }
    }

    setTogglingLiveId(vendorId);
    try {
      if (!targetLiveStatus) {
        // "in off live button if i off live main service then automatic off live the sub service"
        const updatedPackages = Array.isArray(targetVendor?.packages)
          ? targetVendor.packages.map((p) => ({ ...p, isLive: false }))
          : [];
        await api.updateVendor(vendorId, { isLive: false, packages: updatedPackages });
        setVendorsList((prev) =>
          prev.map((v) =>
            v.id === vendorId ? { ...v, isLive: false, packages: updatedPackages } : v
          )
        );
        setLiveSuccessToast(`"${vendorName}" and all subservices are now OFF LIVE.`);
      } else {
        // "when i do click on live button of service section so do live only that don't so subservice also live with clicking their live button"
        await api.updateVendor(vendorId, { isLive: true });
        setVendorsList((prev) =>
          prev.map((v) => (v.id === vendorId ? { ...v, isLive: true } : v))
        );
        setLiveSuccessToast('your service is live at user dashboard');
      }

      setTimeout(() => setLiveSuccessToast(null), 4000);
      await loadBackendData();
    } catch (err) {
      console.error('Failed to update live status:', err);
      alert(err instanceof Error && err.message ? err.message : 'Failed to update live status. Please check backend connection.');
    } finally {
      setTogglingLiveId(null);
    }
  };

  // Subservice Live / Off Live toggle
  const handleToggleSubServiceLive = async (vendorId: string, pkgId: string, targetLiveStatus: boolean) => {
    setTogglingPkgId(pkgId);
    try {
      const targetVendor = vendorsList.find((v) => v.id === vendorId);
      if (!targetVendor) return;

      const currentPackages = Array.isArray(targetVendor.packages) ? targetVendor.packages : [];
      const updatedPackages = currentPackages.map((p) =>
        p.id === pkgId ? { ...p, isLive: targetLiveStatus } : p
      );

      const targetPkg = currentPackages.find((p) => p.id === pkgId);
      const pkgName = targetPkg?.name || 'Subservice';

      // "if i click off live the subservice then do off live only subservice from user portal but everything will present at vendor portal"
      await api.updateVendor(vendorId, { packages: updatedPackages });

      setVendorsList((prev) =>
        prev.map((v) =>
          v.id === vendorId ? { ...v, packages: updatedPackages } : v
        )
      );

      if (targetLiveStatus) {
        setLiveSuccessToast('your service is live at user dashboard');
      } else {
        setLiveSuccessToast(`Subservice "${pkgName}" is now OFF LIVE and hidden from user portal.`);
      }

      setTimeout(() => setLiveSuccessToast(null), 4000);
      await loadBackendData();
    } catch (err) {
      console.error('Failed to update subservice live status:', err);
      alert('Failed to update subservice live status. Please check backend connection.');
    } finally {
      setTogglingPkgId(null);
    }
  };


  const handleDeleteService = async (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}" from your registered services? This will permanently remove the service and its subservice tiers from PlanZoo.`)) {
      const ok = await api.deleteVendor(id);
      if (ok) {
        const updatedIds = myVendorIds.filter((vId) => vId !== id);
        setMyVendorIds(updatedIds);
        if (typeof window !== 'undefined') {
          safeSetLocalStorage(`planzoo_my_vendor_ids_${vendorUser?.id || 'default'}`, JSON.stringify(updatedIds));
        }
        if (selectedServiceId === id) {
          setSelectedServiceId('');
          setDashboardViewMode('overview');
        }
        await loadBackendData();
      }
    }
  };

  // Open Edit Service Modal with pre-filled details
  const handleOpenEditModal = (v: Vendor) => {
    setEditingVendor(v);
    setEditServiceName(v.name || '');
    setEditCategory(v.category || 'Venues');
    setEditSubcategory(v.subcategory || '');
    setEditCity(v.location?.city || 'Mumbai');
    setEditArea(v.location?.area || '');
    setEditPincode(v.pincode || v.location?.pincode || '');
    setEditLatitude(v.latitude ?? v.location?.latitude ?? null);
    setEditLongitude(v.longitude ?? v.location?.longitude ?? null);
    setEditGoogleMapsUrl(v.googleMapsUrl || v.location?.googleMapsUrl || '');
    setEditMapAddress(v.mapAddress || v.location?.mapAddress || '');
    setEditStartingPrice(v.startingPrice || 10000);
    setEditPriceUnit(v.priceUnit || 'per event');
    setEditAbout(v.about || '');
    setEditContactEmail(v.contactEmail || '');
    setEditContactPhone(v.contactPhone || '');
    setEditImages(Array.isArray(v.images) && v.images.length > 0 ? [...v.images] : (v.coverImage ? [v.coverImage] : []));
    setEditVideos(
      Array.isArray(v.videos) && v.videos.length > 0
        ? [...v.videos]
        : (Array.isArray(v.portfolio?.videos) && v.portfolio.videos.length > 0
          ? [...v.portfolio.videos]
          : (v.portfolio?.videoUrl ? [v.portfolio.videoUrl] : (v.video ? [v.video] : [])))
    );
    setEditCustomImageUrl('');
    setEditPackages(
      Array.isArray(v.packages)
        ? v.packages.map((p) => ({
          ...p,
          features: Array.isArray(p.features) ? [...p.features] : [],
          images: Array.isArray(p.images) ? [...p.images] : [],
        }))
        : []
    );
    setEditAmenities(Array.isArray(v.amenities) ? [...v.amenities] : []);
    setEditAmenityInput('');
    setEditError(null);
  };

  const handleEditVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (file.size > 50 * 1024 * 1024) {
        setEditError(`Video "${file.name}" exceeds 50MB. Please select a shorter video clip.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (rawResult) {
          setEditVideos((prev) => [...prev, rawResult]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // Open Add Sub Service Modal
  const handleOpenAddSubServiceModal = (vendorId?: string) => {
    if (myVendors.length === 0) {
      alert('Please register your primary service first before adding sub services.');
      setActiveTab('register');
      return;
    }
    const targetId = vendorId || myVendors[0]?.id || '';
    const targetVendor = myVendors.find((v) => v.id === targetId) || myVendors[0];
    const existingCount = Array.isArray(targetVendor?.packages) ? targetVendor.packages.length : 0;
    if (existingCount >= activePlanLimits.maxSubServices) {
      alert(
        `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service(s) for "${targetVendor?.name || 'this service'}". Please upgrade your subscription plan to Growth or Premium to add more.`
      );
      return;
    }
    setSubServiceVendorId(targetId);
    setSubServiceMode('add');
    setSubServiceEditingPkgId(null);
    setSubServiceName('');
    setSubServicePrice('');
    setSubServiceDescription('');
    setSubServiceFeatures([]);
    setNewSubFeatureInput('');
    setSubServiceMedia([]);
    setSubServiceError(null);
    setIsSubServiceModalOpen(true);
  };

  // Open Edit Sub Service Modal for a specific subservice package
  const handleOpenEditSubServiceModal = (vendorId: string, pkg: VendorPackage) => {
    setSubServiceVendorId(vendorId);
    setSubServiceMode('edit');
    setSubServiceEditingPkgId(pkg.id);
    setSubServiceName(pkg.name || '');
    setSubServicePrice(pkg.price !== undefined && pkg.price !== null ? pkg.price : 15000);
    setSubServiceDescription(pkg.description || '');
    setSubServiceFeatures(Array.isArray(pkg.features) ? [...pkg.features] : []);
    setNewSubFeatureInput('');

    // Pre-populate media from package
    const mediaList: Array<{ type: 'image' | 'video'; url: string; name: string }> = [];
    if (Array.isArray(pkg.media) && pkg.media.length > 0) {
      pkg.media.forEach((m) => {
        if (m && m.url) {
          mediaList.push({ type: m.type || 'image', url: m.url, name: m.name || pkg.name || 'Media' });
        }
      });
    } else {
      if (Array.isArray(pkg.images)) {
        pkg.images.forEach((url) => {
          if (url) mediaList.push({ type: 'image', url, name: pkg.name });
        });
      } else if (pkg.image) {
        mediaList.push({ type: 'image', url: pkg.image, name: pkg.name });
      }
      if (pkg.video) {
        mediaList.push({ type: 'video', url: pkg.video, name: `${pkg.name} Video` });
      }
    }
    setSubServiceMedia(mediaList);
    setSubServiceError(null);
    setIsSubServiceModalOpen(true);
  };

  // Add custom deliverable / inclusion
  const handleAddSubFeature = () => {
    const trimmed = newSubFeatureInput.trim();
    if (!trimmed) return;
    const items = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    setSubServiceFeatures((prev) => {
      const existing = new Set(prev.map((f) => f.toLowerCase()));
      const uniqueNew = items.filter((item) => !existing.has(item.toLowerCase()));
      return [...prev, ...uniqueNew];
    });
    setNewSubFeatureInput('');
  };

  // Handle uploading sub service images/videos from device
  const handleSubServiceFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isVideo = file.type.startsWith('video');

      if (isVideo && file.size > 45 * 1024 * 1024) {
        setSubServiceError(`Video file "${file.name}" is too large (max 45MB). Please upload a smaller video clip.`);
        return;
      }
      if (!isVideo && file.size > 15 * 1024 * 1024) {
        setSubServiceError(`Image file "${file.name}" is too large (max 15MB). Please upload a standard photo.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (!rawResult) return;

        if (!isVideo) {
          // Compress and resize image via canvas to keep payload small and fast
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            const maxDim = 1000;
            if (width > maxDim || height > maxDim) {
              if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
              } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
              }
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0, width, height);
              const compressedUrl = canvas.toDataURL('image/jpeg', 0.78);
              setSubServiceMedia((prev) => [
                ...prev,
                {
                  type: 'image',
                  url: compressedUrl,
                  name: file.name,
                },
              ]);
            } else {
              setSubServiceMedia((prev) => [
                ...prev,
                {
                  type: 'image',
                  url: rawResult,
                  name: file.name,
                },
              ]);
            }
          };
          img.onerror = () => {
            setSubServiceMedia((prev) => [
              ...prev,
              {
                type: 'image',
                url: rawResult,
                name: file.name,
              },
            ]);
          };
          img.src = rawResult;
        } else {
          setSubServiceMedia((prev) => [
            ...prev,
            {
              type: 'video',
              url: rawResult,
              name: file.name,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });

    e.target.value = '';
  };

  // Save Sub Service (Add new or Update existing package)
  const handleSaveSubService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subServiceVendorId) {
      setSubServiceError('Please select a service to attach this sub service to.');
      return;
    }
    if (!subServiceName.trim()) {
      setSubServiceError('Please enter a sub service name.');
      return;
    }
    if (subServicePrice === '' || Number(subServicePrice) <= 0) {
      setSubServiceError('Please enter a valid package price greater than 0.');
      return;
    }

    const targetVendor = vendorsList.find((v) => v.id === subServiceVendorId) || myVendors.find((v) => v.id === subServiceVendorId) || myVendors[0];
    if (!targetVendor) {
      setSubServiceError('Selected service not found.');
      return;
    }

    setIsSavingSubService(true);
    setSubServiceError(null);

    try {
      const imagesList = subServiceMedia.filter((m) => m && m.type === 'image' && m.url).map((m) => m.url);
      const videoItem = subServiceMedia.find((m) => m && m.type === 'video' && m.url);
      const validPrice = Number.isFinite(Number(subServicePrice)) ? Math.round(Number(subServicePrice)) : 0;

      const existingPackages = Array.isArray(targetVendor.packages) ? targetVendor.packages : [];
      let updatedPackages: VendorPackage[] = [];

      if (subServiceMode === 'edit' && subServiceEditingPkgId) {
        // Edit existing subservice package
        updatedPackages = existingPackages.map((p) => {
          if (p.id === subServiceEditingPkgId) {
            return {
              ...p,
              name: subServiceName.trim(),
              price: validPrice,
              description: subServiceDescription.trim() || 'Customized sub service tier with premium deliverables.',
              features: subServiceFeatures.filter((f) => f.trim().length > 0),
              image: imagesList[0] || (subServiceMedia[0] ? subServiceMedia[0].url : (p.image || '')),
              images: imagesList.length > 0 ? imagesList : (p.images || []),
              video: videoItem ? videoItem.url : (p.video || ''),
              media: subServiceMedia,
            };
          }
          return p;
        });
      } else {
        // Add new subservice package - check plan limit
        if (existingPackages.length >= activePlanLimits.maxSubServices) {
          setSubServiceError(
            `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service(s) for "${targetVendor.name}". Please upgrade your subscription plan to add more.`
          );
          setIsSavingSubService(false);
          return;
        }

        const newPkg: VendorPackage = {
          id: `pkg-${Date.now()}`,
          name: subServiceName.trim(),
          price: validPrice,
          description: subServiceDescription.trim() || 'Customized sub service tier with premium deliverables.',
          popular: false,
          features: subServiceFeatures.filter((f) => f.trim().length > 0),
          image: imagesList[0] || (subServiceMedia[0] ? subServiceMedia[0].url : undefined),
          images: imagesList,
          video: videoItem ? videoItem.url : undefined,
          media: subServiceMedia,
          isLive: false,
        };
        updatedPackages = [...existingPackages, newPkg].slice(0, activePlanLimits.maxSubServices);
      }

      const updatedServices = updatedPackages.map((p) => p.name).filter(Boolean);

      await api.updateVendor(targetVendor.id, {
        packages: updatedPackages,
        services: updatedServices,
      });

      setIsSubServiceModalOpen(false);
      setSubServiceEditingPkgId(null);
      setExpandedVendorId(targetVendor.id);
      await loadBackendData();
    } catch (err: any) {
      console.error('Save sub service error:', err);
      setSubServiceError(err.message || 'Failed to save sub service.');
    } finally {
      setIsSavingSubService(false);
    }
  };

  // Delete Sub Service from Vendor
  const handleDeleteSubService = async (vendorId: string, pkgId: string, pkgName: string) => {
    if (confirm(`Are you sure you want to delete sub service "${pkgName}"?`)) {
      const targetVendor = vendorsList.find((v) => v.id === vendorId);
      if (!targetVendor) return;

      const existingPackages = Array.isArray(targetVendor.packages) ? targetVendor.packages : [];
      const updatedPackages = existingPackages.filter((p) => p.id !== pkgId);
      const updatedServices = updatedPackages.map((p) => p.name);

      await api.updateVendor(targetVendor.id, {
        packages: updatedPackages,
        services: updatedServices,
      });
      await loadBackendData();
    }
  };

  // Save changes to vendor service & subservices
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor) return;
    setEditError(null);

    if (!editServiceName.trim()) {
      setEditError('Please enter your service/business name.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const coverImage = editImages[0] || editingVendor.coverImage;
      await api.updateVendor(editingVendor.id, {
        name: editServiceName.trim(),
        category: editCategory,
        subcategory: editSubcategory.trim() ? editSubcategory.trim() : undefined,
        coverImage,
        images: editImages,
        logo: coverImage,
        startingPrice: Number(editStartingPrice) || 10000,
        priceUnit: editPriceUnit,
        city: editCity,
        area: editArea.trim(),
        pincode: editPincode.trim() || undefined,
        latitude: editLatitude !== null ? Number(editLatitude) : undefined,
        longitude: editLongitude !== null ? Number(editLongitude) : undefined,
        googleMapsUrl: editGoogleMapsUrl.trim() || undefined,
        mapAddress: editMapAddress.trim() || undefined,
        location: {
          city: editCity,
          area: editArea.trim(),
          distance: editingVendor.location?.distance || 'Within city',
          pincode: editPincode.trim() || undefined,
          latitude: editLatitude !== null ? Number(editLatitude) : undefined,
          longitude: editLongitude !== null ? Number(editLongitude) : undefined,
          googleMapsUrl: editGoogleMapsUrl.trim() || undefined,
          mapAddress: editMapAddress.trim() || undefined,
        },
        about: editAbout.trim(),
        packages: editingVendor.packages || [],
        services: (editingVendor.packages && editingVendor.packages.length > 0 ? editingVendor.packages.map((p) => p.name) : editingVendor.services) || [],
        amenities: editAmenities,
        portfolio: {
          images: editImages,
          videoUrl: editVideos[0] || undefined,
          videos: editVideos,
        },
        videos: editVideos,
        video: editVideos[0] || '',
        contactEmail: editContactEmail,
        contactPhone: editContactPhone,
      });

      setEditingVendor(null);
      await loadBackendData();
    } catch (err: any) {
      console.error('Update service error:', err);
      setEditError(err.message || 'Failed to update service.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // All services registered by this vendor account (both approved and pending verification)
  const allMyRegisteredVendors = useMemo(() => {
    if (!vendorUser?.id) return [];
    const userEmail = vendorUser.email?.trim().toLowerCase();
    const userPhoneDigits = (vendorUser.phone || '').replace(/\D/g, '').slice(-10);
    return vendorsList.filter((v) => {
      if (v.ownerUserId === vendorUser.id) return true;
      if (v.ownerUserId) return false;
      const vendorEmail = v.contact?.email?.trim().toLowerCase();
      if (userEmail && vendorEmail && vendorEmail === userEmail) return true;
      const vendorPhoneDigits = (v.contact?.phone || '').replace(/\D/g, '').slice(-10);
      return userPhoneDigits.length === 10 && vendorPhoneDigits === userPhoneDigits;
    });
  }, [vendorsList, vendorUser]);

  // Approved services visible at vendor dashboard (Only visible after approval by admin; otherwise hidden)
  const myVendors = useMemo(() => {
    return allMyRegisteredVendors.filter((v) => Boolean(v.verified));
  }, [allMyRegisteredVendors]);

  // Pending services waiting for admin verification and approval
  const pendingMyVendors = useMemo(() => {
    return allMyRegisteredVendors.filter((v) => !v.verified);
  }, [allMyRegisteredVendors]);

  // Subscription Plan Rules Enforcement
  // Starter: 1 service listing with 1 sub-service, up to 5 photos
  // Growth: up to 3 service listings with 3 sub-services, up to 15 photos
  // Premium: up to 10 service listings with 10 sub-services, up to 30 photos
  const activeSubscriptionVendor = useMemo(() => {
    return allMyRegisteredVendors.find(
      (v) =>
        v.subscriptionStatus === 'active' &&
        v.subscriptionExpiresAt &&
        new Date(v.subscriptionExpiresAt).getTime() > Date.now()
    );
  }, [allMyRegisteredVendors]);

  const activePlanTier = useMemo<'starter' | 'growth' | 'premium' | 'none'>(() => {
    if (!activeSubscriptionVendor || !activeSubscriptionVendor.subscriptionPlan) return 'none';
    const p = activeSubscriptionVendor.subscriptionPlan.toLowerCase();
    if (p.includes('premium')) return 'premium';
    if (p.includes('growth')) return 'growth';
    return 'starter';
  }, [activeSubscriptionVendor]);

  const activePlanLimits = useMemo(() => {
    return derivePlanLimits(activeSubscriptionVendor?.subscriptionPlan, dbSubscriptionPlans);
  }, [activeSubscriptionVendor, dbSubscriptionPlans]);

  // Edit Modal photo and subservice limits based on vendor subscription tier
  const editPlanLimits = useMemo(() => {
    const rawPlan = editingVendor?.subscriptionPlan || activeSubscriptionVendor?.subscriptionPlan;
    return derivePlanLimits(rawPlan, dbSubscriptionPlans);
  }, [editingVendor, activeSubscriptionVendor, dbSubscriptionPlans]);

  // Helper functions for Edit Modal photos
  const handleAddEditPhoto = () => {
    const trimmed = editCustomImageUrl.trim();
    if (trimmed) {
      if (editImages.length >= editPlanLimits.maxPhotos) {
        setEditError(`Photo limit reached! Your ${editPlanLimits.label} allows a maximum of ${editPlanLimits.maxPhotos} photos. Please upgrade your subscription plan to upload more photos.`);
        return;
      }
      setEditImages((prev) => [...prev, trimmed].slice(0, editPlanLimits.maxPhotos));
      setEditCustomImageUrl('');
    } else {
      if (editImages.length >= editPlanLimits.maxPhotos) {
        setEditError(`Photo limit reached! Your ${editPlanLimits.label} allows a maximum of ${editPlanLimits.maxPhotos} photos. Please upgrade your subscription plan to upload more photos.`);
        return;
      }
      // If URL input is empty, clicking Add Photo opens the device file picker!
      editFileInputRef.current?.click();
    }
  };

  const handleEditFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = Math.max(0, editPlanLimits.maxPhotos - editImages.length);
    if (remaining <= 0) {
      setEditError(`Photo limit reached! Your ${editPlanLimits.label} allows up to ${editPlanLimits.maxPhotos} photos. Please upgrade your subscription plan to upload more photos.`);
      e.target.value = '';
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remaining);
    if (files.length > remaining) {
      setEditError(`Your ${editPlanLimits.label} allows up to ${editPlanLimits.maxPhotos} photos. Only ${remaining} photo(s) were added.`);
    }

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setEditImages((prev) => [...prev, event.target!.result as string].slice(0, editPlanLimits.maxPhotos));
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  // Vendor identifiers for strictly scoped notifications
  const vendorIdentifiers = useMemo(() => {
    const list: string[] = [];
    if (vendorUser?.id) list.push(vendorUser.id);
    if (vendorUser?.email) list.push(vendorUser.email);
    allMyRegisteredVendors.forEach((v) => {
      if (v.id) list.push(v.id);
      if (v.contactEmail) list.push(v.contactEmail);
    });
    return Array.from(new Set(list));
  }, [vendorUser, allMyRegisteredVendors]);

  // Sync unread notifications count for registered vendor
  useEffect(() => {
    if (vendorIdentifiers.length === 0) return;
    let isCancelled = false;
    const fetchUnread = async () => {
      try {
        const res = await api.getVendorNotifications(vendorIdentifiers);
        if (!isCancelled && typeof res?.unreadCount === 'number') {
          setVendorNotifsUnreadCount(res.unreadCount);
        }
      } catch { }
    };
    fetchUnread();
    const handleSync = () => fetchUnread();
    window.addEventListener('planzoo_notification_updated', handleSync);
    window.addEventListener('storage', handleSync);
    const interval = setInterval(fetchUnread, 12000);
    return () => {
      isCancelled = true;
      window.removeEventListener('planzoo_notification_updated', handleSync);
      window.removeEventListener('storage', handleSync);
      clearInterval(interval);
    };
  }, [vendorIdentifiers]);

  // Filtered Services for "Your Dashboard" tab
  const filteredVendors = useMemo(() => {
    const query = serviceSearch.toLowerCase().trim();
    return myVendors.filter((v) => {
      const matchesSearch =
        !query ||
        (v.name || '').toLowerCase().includes(query) ||
        (v.category || '').toLowerCase().includes(query) ||
        (v.subcategory || '').toLowerCase().includes(query) ||
        (v.location?.city && v.location.city.toLowerCase().includes(query)) ||
        (v.location?.area && v.location.area.toLowerCase().includes(query));
      const matchesCategory = selectedCategoryFilter === 'all' || v.category === selectedCategoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [myVendors, serviceSearch, selectedCategoryFilter]);

  // Unique categories across registered services with item counts
  const registeredCategoriesList = useMemo(() => {
    const map = new Map<string, number>();
    myVendors.forEach((v) => {
      const cat = v.category || 'Other';
      map.set(cat, (map.get(cat) || 0) + 1);
    });
    return Array.from(map.entries()).map(([cat, count]) => ({ category: cat, count }));
  }, [myVendors]);

  // Total packages count across registered services
  const totalRegisteredPackagesCount = useMemo(() => {
    return myVendors.reduce((acc, v) => acc + (Array.isArray(v.packages) ? v.packages.length : 0), 0);
  }, [myVendors]);

  // Shared menu items for Vendor account menu (Desktop dropdown & Phone right-to-left drawer)
  const vendorMenuItems: Array<{
    tab: 'services' | 'chat' | 'notifications' | 'visits' | 'register' | 'profile' | 'settings' | 'raise-ticket';
    label: string;
    Icon: React.ComponentType<LucideProps>;
    badge?: number;
    desktopHighlight?: boolean;
  }> = [
      { tab: 'services', label: 'Vendor Dashboard', Icon: LayoutDashboard },
      { tab: 'chat', label: 'Customer Chat', Icon: MessageSquare, badge: vendorChatUnreadCount },
      { tab: 'notifications', label: 'Notifications', Icon: Bell, badge: vendorNotifsUnreadCount },
      { tab: 'visits', label: 'visit count/ lead', Icon: TrendingUp },
      { tab: 'register', label: 'Register New Service', Icon: PackagePlus },
      { tab: 'profile', label: 'My Profile', Icon: User, desktopHighlight: true },
      { tab: 'settings', label: 'Setting', Icon: Settings, desktopHighlight: true },
      { tab: 'raise-ticket', label: 'raise a ticket', Icon: Ticket, desktopHighlight: true },
    ];

  // Universal Vendor Portal Search Index covering all tabs, pages, filters, services, subservices, and categories
  const vendorPortalSearchItems = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      keywords: string[];
      Icon: React.ComponentType<LucideProps>;
      onSelect: () => void;
    }> = [
        {
          id: 'sec-dashboard',
          title: `Your Dashboard (${myVendors.length})`,
          subtitle: 'Overview of all registered services, categories, subservices & live status',
          badge: 'Section',
          keywords: ['dashboard', 'your dashboard', 'overview', 'home', 'my services', 'summary', 'categories'],
          Icon: LayoutDashboard,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
          },
        },
        {
          id: 'sec-register',
          title: 'Register New Service',
          subtitle: 'Add a new venue, photography, catering, or event listing with photos & packages',
          badge: 'Section',
          keywords: ['register', 'register new service', 'add service', 'new service', 'create listing', 'photos', 'videos', 'amenities', 'map', 'pincode'],
          Icon: PackagePlus,
          onSelect: () => setActiveTab('register'),
        },
        {
          id: 'sec-chat',
          title: 'Customer Chat',
          subtitle: 'Read and reply to direct customer enquiries and chat threads',
          badge: vendorChatUnreadCount > 0 ? `${vendorChatUnreadCount} unread` : 'Section',
          keywords: ['chat', 'customer chat', 'messages', 'inbox', 'enquiries', 'reply'],
          Icon: MessageSquare,
          onSelect: () => setActiveTab('chat'),
        },
        {
          id: 'sec-visits',
          title: 'visit count/ lead',
          subtitle: 'View Day, Month & Overall visit analytics and Monthly Lead tracking',
          badge: 'Analytics',
          keywords: ['visit count', 'visits', 'lead', 'leads', 'day', 'month', 'over all', 'monthly lead', 'analytics', 'views', 'calls', 'whatsapp'],
          Icon: TrendingUp,
          onSelect: () => setActiveTab('visits'),
        },
        {
          id: 'sec-notifications',
          title: 'Notifications',
          subtitle: 'Service approval notices, listing status updates, and admin broadcasts',
          badge: vendorNotifsUnreadCount > 0 ? `${vendorNotifsUnreadCount} unread` : 'Alerts',
          keywords: ['notifications', 'alerts', 'service approval', 'approvals', 'kyc', 'listing status', 'unread', 'broadcast', 'updates'],
          Icon: Bell,
          onSelect: () => setActiveTab('notifications'),
        },
        {
          id: 'sec-profile',
          title: 'My Profile',
          subtitle: 'Manage vendor account photo, avatar, verified contact details & status',
          badge: 'Account',
          keywords: ['profile', 'my profile', 'avatar', 'photo', 'account', 'phone', 'email', 'delete account'],
          Icon: User,
          onSelect: () => setActiveTab('profile'),
        },
        {
          id: 'sec-settings',
          title: 'Setting',
          subtitle: 'Business details, Email/WhatsApp/SMS notifications & password security',
          badge: 'Preferences',
          keywords: ['setting', 'settings', 'password', 'security', 'two factor', '2fa', 'email notifications', 'whatsapp', 'sms'],
          Icon: Settings,
          onSelect: () => setActiveTab('settings'),
        },
        {
          id: 'sec-ticket',
          title: 'raise a ticket',
          subtitle: 'Submit support queries, billing questions & view admin replies',
          badge: 'Support',
          keywords: ['raise a ticket', 'ticket', 'query', 'querry', 'support', 'help', 'contact admin', 'reply'],
          Icon: Ticket,
          onSelect: () => setActiveTab('raise-ticket'),
        },
        {
          id: 'page-subscription',
          title: 'Subscription Plans & Pricing',
          subtitle: 'Starter, Growth & Premium plans, billing cycle & validity',
          badge: 'Page',
          keywords: ['subscription', 'plan', 'plans', 'pricing', 'starter', 'growth', 'premium', 'billing', 'payment', 'upi', 'card', 'renew', 'upgrade', 'validity'],
          Icon: CreditCard,
          onSelect: () => {
            const targetVendor = allMyRegisteredVendors[0]?.id;
            router.push(
              targetVendor
                ? `/vendor-dashboard/subscription?vendorId=${encodeURIComponent(targetVendor)}`
                : '/vendor-dashboard/subscription'
            );
          },
        },
        {
          id: 'page-subservices',
          title: 'Manage & Edit Subservices',
          subtitle: 'Dedicated sub-services & packages manager across your registered services',
          badge: 'Page',
          keywords: ['subservices', 'sub-services', 'packages', 'edit subservice', 'add subservice', 'package pricing'],
          Icon: Layers,
          onSelect: () => router.push('/vendor-dashboard/subservices'),
        },
        {
          id: 'filter-all',
          title: 'Overview Filter: ALL',
          subtitle: 'Show all approved registered services and sub-services',
          badge: 'Filter',
          keywords: ['all', 'all services', 'overview filter'],
          Icon: Layers,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
            setDashboardOverviewTab('ALL');
            setSelectedCategoryFilter('all');
            setServiceSearch('');
          },
        },
        {
          id: 'filter-registered-service',
          title: 'Overview Filter: REGISTERED SERVICE',
          subtitle: 'Show only your main registered services on Your Dashboard',
          badge: 'Filter',
          keywords: ['registered service', 'main service', 'services only'],
          Icon: Store,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
            setDashboardOverviewTab('REGISTERED SERVICE');
            setSelectedCategoryFilter('all');
            setServiceSearch('');
          },
        },
        {
          id: 'filter-registered-subservice',
          title: 'Overview Filter: REGISTERED SUBSERVICE',
          subtitle: 'Show only sub-services and packages on Your Dashboard',
          badge: 'Filter',
          keywords: ['registered subservice', 'subservice filter', 'packages filter'],
          Icon: Tag,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
            setDashboardOverviewTab('REGISTERED SUBSERVICE');
            setSelectedCategoryFilter('all');
            setServiceSearch('');
          },
        },
        {
          id: 'filter-live',
          title: 'Overview Filter: LIVE AT USER PORTAL',
          subtitle: 'View services currently live and visible to customers',
          badge: 'Live Filter',
          keywords: ['live', 'live at user portal', 'active services', 'online'],
          Icon: Eye,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
            setDashboardOverviewTab('LIVE AT USER PORTAL');
            setSelectedCategoryFilter('all');
            setServiceSearch('');
          },
        },
        {
          id: 'filter-off-live',
          title: 'Overview Filter: OFF LIVE',
          subtitle: 'View paused / off-live services hidden from customer searches',
          badge: 'Off Live',
          keywords: ['off live', 'paused', 'hidden', 'inactive'],
          Icon: EyeOff,
          onSelect: () => {
            setActiveTab('services');
            setDashboardViewMode('overview');
            setDashboardOverviewTab('OFF LIVE');
            setSelectedCategoryFilter('all');
            setServiceSearch('');
          },
        },
      ];

    myVendors.forEach((v) => {
      items.push({
        id: `vendor-${v.id}`,
        title: v.name,
        subtitle: `${v.category}${v.subcategory ? ` • ${v.subcategory}` : ''}${v.location?.city ? ` • ${v.location.city}` : ''} • ₹${(v.startingPrice || 0).toLocaleString('en-IN')}`,
        badge: v.isLive === false ? 'Service • Off Live' : 'Service • Live',
        keywords: [
          v.name,
          v.category || '',
          v.subcategory || '',
          v.location?.city || '',
          v.location?.area || '',
          v.pincode || '',
          'service',
        ],
        Icon: Store,
        onSelect: () => {
          setActiveTab('services');
          setSelectedCategoryFilter('all');
          setServiceSearch('');
          setSelectedServiceId(v.id);
          setDashboardViewMode('fullscreen');
        },
      });

      if (Array.isArray(v.packages)) {
        v.packages.forEach((pkg) => {
          items.push({
            id: `pkg-${v.id}-${pkg.id}`,
            title: pkg.name,
            subtitle: `Sub-service under ${v.name} • ₹${(pkg.price || 0).toLocaleString('en-IN')}`,
            badge: pkg.isLive === false || v.isLive === false ? 'Subservice • Off Live' : 'Subservice',
            keywords: [pkg.name, pkg.description || '', v.name, v.category || '', 'subservice', 'package'],
            Icon: Tag,
            onSelect: () => {
              setActiveTab('services');
              setSelectedCategoryFilter('all');
              setServiceSearch('');
              setSelectedServiceId(v.id);
              setDashboardViewMode('fullscreen');
            },
          });
        });
      }
    });

    pendingMyVendors.forEach((v) => {
      items.push({
        id: `pending-vendor-${v.id}`,
        title: v.name,
        subtitle: `${v.category}${v.location?.city ? ` • ${v.location.city}` : ''} • Pending Admin Approval`,
        badge: 'Pending Approval',
        keywords: [v.name, v.category || '', v.location?.city || '', 'pending', 'verification', 'approval'],
        Icon: Clock,
        onSelect: () => {
          setActiveTab('services');
          setDashboardViewMode('overview');
        },
      });
    });

    registeredCategoriesList.forEach(({ category: catName, count }) => {
      items.push({
        id: `cat-${catName}`,
        title: `Category: ${catName} (${count})`,
        subtitle: `Filter Your Dashboard listings in ${catName}`,
        badge: 'Category',
        keywords: [catName, 'category', 'filter category'],
        Icon: Filter,
        onSelect: () => {
          setActiveTab('services');
          setServiceSearch('');
          setSelectedCategoryFilter(catName);
          setDashboardViewMode('overview');
        },
      });
    });

    return items;
  }, [
    myVendors,
    pendingMyVendors,
    allMyRegisteredVendors,
    registeredCategoriesList,
    vendorChatUnreadCount,
    vendorNotifsUnreadCount,
    router,
  ]);

  const filteredPortalSearchItems = useMemo(() => {
    const q = portalSearchQuery.toLowerCase().trim();
    if (!q) {
      return [];
    }
    const tokens = q.split(/\s+/);
    return vendorPortalSearchItems.filter((item) => {
      const searchable = `${item.title} ${item.subtitle} ${item.badge} ${item.keywords.join(' ')}`.toLowerCase();
      return tokens.every((token) => searchable.includes(token));
    });
  }, [vendorPortalSearchItems, portalSearchQuery]);

  const handleSelectPortalSearchItem = (item: (typeof vendorPortalSearchItems)[number]) => {
    setPortalSearchOpen(false);
    setPortalSearchQuery('');
    item.onSelect();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (isAuthChecking) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FAF6F0',
          color: '#252C35',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
        }}
      >
        <RefreshCw size={24} className="animate-spin" color="#722F37" />
        <span style={{ fontSize: '13px', color: '#5A232A', fontWeight: 600 }}>Opening Vendor Portal...</span>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF6F0',
        color: '#252C35',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
        overflowX: 'clip',
      }}
    >
      {/* Live / Off Live Status Notification Toast */}
      {liveSuccessToast && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 99999,
            backgroundColor: liveSuccessToast.includes('OFF LIVE') ? '#EF4444' : '#10B981',
            color: '#FFFFFF',
            padding: '14px 22px',
            borderRadius: '12px',
            boxShadow: '0 8px 25px rgba(0, 0, 0, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            fontWeight: 600,
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{liveSuccessToast}</span>
        </div>
      )}
      {/* Background ambient lighting gradients */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: '20%',
          width: '600px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(216, 198, 162, 0.22) 0%, rgba(248, 247, 255, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'fixed',
          bottom: '10%',
          right: '10%',
          width: '500px',
          height: '400px',
          background: 'radial-gradient(circle, rgba(216, 198, 162, 0.18) 0%, rgba(248, 247, 255, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* ============================================================ */}
      {/* 1. TOP HEADER: PlanZoo Partner Studio Brand & Global Controls */}
      {/* ============================================================ */}
      <header
        className="vendor-portal-header"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          backgroundColor: 'rgba(255, 255, 255, 0.88)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderBottom: '1px solid #F8F4EE',
          padding: '0 24px',
        }}
      >
        <div
          className="vendor-portal-header-inner"
          style={{
            maxWidth: '1440px',
            margin: '0 auto',
            height: '70px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
          }}
        >
          {/* Brand Identity */}
          <div className="vendor-portal-brand" style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0, flexShrink: 0 }}>
            <Link
              href="/vendor-dashboard"
              style={{ textDecoration: 'none', display: 'flex', alignItems: 'center' }}
              title="PlanZoo — Your Party Our Operation"
            >
              <PlanZooLogo size="sm" variant="theme" showTagline={true} badge="VENDOR STUDIO" />
            </Link>
          </div>

          {/* Right Header Actions */}
          <div className="vendor-portal-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
            {/* Vendor Notifications Bell Icon Button */}
            <button
              type="button"
              className="vendor-portal-notif-btn"
              onClick={() => setActiveTab('notifications')}
              title="Vendor Notifications"
              aria-label="Vendor Notifications"
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '38px',
                height: '38px',
                borderRadius: '8px',
                backgroundColor: activeTab === 'notifications' ? '#F8F4EE' : '#FFFFFF',
                border: activeTab === 'notifications' ? '1.5px solid #8D3A44' : '1px solid #E2E8F0',
                color: activeTab === 'notifications' ? '#5A232A' : '#64748B',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                flexShrink: 0,
              }}
            >
              <Bell size={18} />
              {vendorNotifsUnreadCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    right: '-3px',
                    minWidth: '18px',
                    height: '18px',
                    padding: '0 4px',
                    borderRadius: '9999px',
                    backgroundColor: '#EF4444',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid #FFFFFF',
                    boxShadow: '0 2px 5px rgba(239, 68, 68, 0.4)',
                  }}
                >
                  {vendorNotifsUnreadCount > 9 ? '9+' : vendorNotifsUnreadCount}
                </span>
              )}
            </button>

            {/* Quick Action: Register Service */}
            <button
              type="button"
              className="vendor-portal-register-btn"
              onClick={() => setActiveTab('register')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, #722F37 0%, #5A232A 100%)',
                color: '#FFFFFF',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(114, 47, 55, 0.28)',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <PlusCircle size={16} />
              <span className="vendor-register-label-full">Register Service</span>
              <span className="vendor-register-label-short">Register</span>
            </button>

            {/* Vendor Auth Status - Matches "Hello {Name} ⌄" with no profile image */}
            {vendorUser ? (
              <div ref={vendorMenuRef} style={{ position: 'relative', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={() => setVendorMenuOpen((prev) => !prev)}
                  className="vendor-portal-hello-btn notranslate"
                  data-no-translate="true"
                  aria-label="Vendor account menu"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '6px 4px',
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span
                    className="vendor-portal-hello-text notranslate"
                    data-no-translate="true"
                    suppressHydrationWarning
                    style={{ fontSize: '15px', fontWeight: 600, color: '#212121', whiteSpace: 'nowrap' }}
                  >
                    Hello {vendorUser?.name?.trim() ? vendorUser.name.trim().split(' ')[0] : 'Vendor'}
                  </span>
                  <ChevronDown
                    size={14}
                    color="#555555"
                    strokeWidth={2}
                    style={{
                      flexShrink: 0,
                      transition: 'transform 0.2s ease',
                      transform: vendorMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    }}
                  />
                </button>

                {/* Vendor Dropdown Menu (Desktop / Tablet Only) */}
                {vendorMenuOpen && (
                  <div
                    className="vendor-desktop-dropdown"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: '100%',
                      paddingTop: '6px',
                      zIndex: 300,
                    }}
                  >
                    <div
                      style={{
                        width: '240px',
                        maxWidth: 'calc(100vw - 24px)',
                        backgroundColor: '#FFFFFF',
                        borderRadius: '12px',
                        boxShadow: '0 12px 32px rgba(15, 23, 42, 0.14)',
                        border: '1px solid #F8F4EE',
                        padding: '16px',
                      }}
                    >
                      <div style={{ paddingBottom: '10px', borderBottom: '1px solid #F1F5F9', marginBottom: '10px' }}>
                        <div style={{ fontWeight: 600, fontSize: '15px', color: '#252C35' }}>
                          {vendorUser.name}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {vendorMenuItems.map(({ tab, label, Icon, badge, desktopHighlight }) => {
                          const isHighlighted = Boolean(desktopHighlight && activeTab === tab);
                          return (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => {
                                setActiveTab(tab);
                                setVendorMenuOpen(false);
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                width: '100%',
                                padding: '8px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: isHighlighted ? '#FAF6F0' : 'transparent',
                                color: '#252C35',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                textAlign: 'left',
                                transition: 'background-color 0.15s ease',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FAF6F0')}
                              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isHighlighted ? '#FAF6F0' : 'transparent')}
                            >
                              <Icon size={15} color="#722F37" />
                              <span>{label}</span>
                              {typeof badge === 'number' && badge > 0 && (
                                <span
                                  style={{
                                    marginLeft: 'auto',
                                    backgroundColor: '#EF4444',
                                    color: '#FFFFFF',
                                    borderRadius: '9999px',
                                    padding: '1px 6px',
                                    fontSize: '10px',
                                    fontWeight: 600,
                                  }}
                                >
                                  {badge}
                                </span>
                              )}
                            </button>
                          );
                        })}

                        <div style={{ height: '1px', backgroundColor: '#F1F5F9', margin: '6px 0' }} />

                        <button
                          type="button"
                          onClick={() => {
                            setVendorMenuOpen(false);
                            handleVendorLogout();
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            width: '100%',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'transparent',
                            color: '#DC2626',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'background-color 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEF2F2')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                        >
                          <LogOut size={15} color="#DC2626" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/vendor/login"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(99, 102, 241, 0.2)',
                  border: '1px solid rgba(99, 102, 241, 0.4)',
                  color: '#C7D2FE',
                  fontSize: '13px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                <Lock size={14} />
                <span>Partner Login</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/* FULL-SCREEN-BREADTH UNIVERSAL SEARCH BAR BELOW NAVBAR        */}
      {/* ============================================================ */}
      <div ref={portalSearchRef} className="vendor-portal-search-strip">
        <div className="vendor-portal-search-box">
          <Search size={18} color="#722F37" style={{ flexShrink: 0 }} />
          <input
            type="text"
            value={portalSearchQuery}
            onFocus={() => {
              if (portalSearchQuery.trim()) setPortalSearchOpen(true);
            }}
            onChange={(e) => {
              const val = e.target.value;
              setPortalSearchQuery(val);
              setPortalSearchOpen(Boolean(val.trim()));
              setPortalSearchActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (!portalSearchOpen && portalSearchQuery.trim() && (e.key === 'ArrowDown' || e.key === 'Enter')) {
                setPortalSearchOpen(true);
                return;
              }
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setPortalSearchActiveIdx((prev) =>
                  filteredPortalSearchItems.length > 0 ? (prev + 1) % filteredPortalSearchItems.length : 0
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setPortalSearchActiveIdx((prev) =>
                  filteredPortalSearchItems.length > 0
                    ? (prev - 1 + filteredPortalSearchItems.length) % filteredPortalSearchItems.length
                    : 0
                );
              } else if (e.key === 'Enter' && portalSearchOpen && filteredPortalSearchItems.length > 0) {
                e.preventDefault();
                const targetItem =
                  filteredPortalSearchItems[portalSearchActiveIdx] || filteredPortalSearchItems[0];
                handleSelectPortalSearchItem(targetItem);
              } else if (e.key === 'Escape') {
                setPortalSearchOpen(false);
              }
            }}
            placeholder="Search anything at Vendor Portal (services, subservices, tabs, visits, chat, subscription, profile, settings, ticket...)"
            aria-label="Search vendor portal"
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              backgroundColor: 'transparent',
              color: '#252C35',
              fontSize: '14px',
              fontWeight: 500,
              fontFamily: 'inherit',
            }}
          />
          {portalSearchQuery && (
            <button
              type="button"
              onClick={() => {
                setPortalSearchQuery('');
                setPortalSearchActiveIdx(0);
                setPortalSearchOpen(false);
              }}
              aria-label="Clear vendor portal search"
              style={{
                background: '#E8E0D5',
                border: 'none',
                borderRadius: '50%',
                width: '22px',
                height: '22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                color: '#252C35',
                flexShrink: 0,
              }}
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Interactive Search Results Dropdown (Shown only when typing a query) */}
        {portalSearchOpen && portalSearchQuery.trim() && (
          <div className="vendor-portal-search-dropdown" role="listbox" aria-label="Vendor portal search results">
            <div
              style={{
                padding: '10px 16px',
                backgroundColor: '#FAF6F0',
                borderBottom: '1px solid #E8E0D5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                position: 'sticky',
                top: 0,
                zIndex: 1,
              }}
            >
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#722F37', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Search Results ({filteredPortalSearchItems.length})
              </span>
              <span style={{ fontSize: '11px', color: '#6E7B8D' }}>Click or press Enter</span>
            </div>

            {filteredPortalSearchItems.length === 0 ? (
              <div style={{ padding: '28px 18px', textAlign: 'center', color: '#6E7B8D' }}>
                <div style={{ fontSize: '14px', fontWeight: 700, color: '#252C35', marginBottom: '4px' }}>
                  No matching item found in Vendor Portal
                </div>
                <div style={{ fontSize: '12.5px' }}>
                  Try searching for a service name, sub-service, &ldquo;subscription&rdquo;, &ldquo;visit count&rdquo;, &ldquo;notifications&rdquo;, &ldquo;settings&rdquo;, or &ldquo;ticket&rdquo;.
                </div>
              </div>
            ) : (
              <div style={{ padding: '6px' }}>
                {filteredPortalSearchItems.map((item, idx) => {
                  const IconComponent = item.Icon;
                  const isActive = idx === portalSearchActiveIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() => handleSelectPortalSearchItem(item)}
                      onMouseEnter={() => setPortalSearchActiveIdx(idx)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor: isActive ? '#FAF6F0' : 'transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background-color 0.12s ease',
                      }}
                    >
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          backgroundColor: isActive ? '#722F37' : '#F8F4EE',
                          color: isActive ? '#FFFFFF' : '#722F37',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          transition: 'all 0.12s ease',
                        }}
                      >
                        <IconComponent size={17} />
                      </div>
                      <div
                        style={{
                          minWidth: 0,
                          flex: 1,
                          fontSize: '13.5px',
                          fontWeight: 700,
                          color: '#252C35',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.title}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* PHONE-VIEW ONLY: Sliding Vendor Drawer (Right to Left)       */}
      {/* Full screen length (height), Website Theme Brown, White text */}
      {/* ============================================================ */}
      {vendorUser && (
        <>
          <div
            className="vendor-phone-drawer-backdrop"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.55)',
              zIndex: 9998,
              backdropFilter: 'blur(2px)',
              opacity: vendorMenuOpen ? 1 : 0,
              pointerEvents: vendorMenuOpen ? 'auto' : 'none',
              transition: 'opacity 0.28s ease',
            }}
            onClick={() => setVendorMenuOpen(false)}
            aria-hidden="true"
          />

          <aside
            ref={vendorDrawerRef}
            className="vendor-phone-drawer notranslate"
            data-no-translate="true"
            aria-label="Vendor Account Drawer"
            aria-hidden={!vendorMenuOpen}
            style={{
              position: 'fixed',
              top: 0,
              bottom: 0,
              right: 0,
              height: '100dvh',
              width: '280px',
              maxWidth: '82vw',
              backgroundColor: '#722F37',
              color: '#FFFFFF',
              zIndex: 9999,
              boxShadow: vendorMenuOpen ? '-6px 0 28px rgba(0, 0, 0, 0.45)' : 'none',
              transform: vendorMenuOpen ? 'translateX(0)' : 'translateX(100%)',
              transition: 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              pointerEvents: vendorMenuOpen ? 'auto' : 'none',
              flexDirection: 'column',
              overflowY: 'auto',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {/* Drawer Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 18px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.15)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.02em' }}>
                  PlanZoo
                </span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 600,
                    color: '#D8C6A2',
                    border: '1px solid rgba(216, 198, 162, 0.45)',
                    padding: '2px 6px',
                    borderRadius: '5px',
                    letterSpacing: '0.04em',
                  }}
                >
                  VENDOR
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVendorMenuOpen(false)}
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  border: 'none',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  width: '32px',
                  height: '32px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
                aria-label="Close vendor menu"
              >
                <X size={18} color="#FFFFFF" />
              </button>
            </div>

            {/* Vendor Identity Block */}
            <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(255, 255, 255, 0.15)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '50%',
                    backgroundColor: 'rgba(255, 255, 255, 0.22)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '17px',
                    fontWeight: 700,
                    border: '2px solid rgba(255, 255, 255, 0.45)',
                    flexShrink: 0,
                  }}
                >
                  {(vendorUser.name || 'V').trim().charAt(0).toUpperCase()}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div
                    style={{
                      fontSize: '15.5px',
                      fontWeight: 700,
                      color: '#FFFFFF',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {vendorUser.name}
                  </div>
                  {(vendorUser.email || vendorUser.phone) && (
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'rgba(255, 255, 255, 0.8)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {vendorUser.email || vendorUser.phone}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Vendor Menu Navigation Options */}
            <div style={{ padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
              {vendorMenuItems.map(({ tab, label, Icon, badge }) => {
                const isActive = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab);
                      setVendorMenuOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      padding: '11px 14px',
                      fontSize: '15px',
                      fontWeight: 600,
                      color: '#FFFFFF',
                      borderRadius: '10px',
                      border: isActive ? '1px solid rgba(255, 255, 255, 0.28)' : '1px solid transparent',
                      backgroundColor: isActive ? 'rgba(255, 255, 255, 0.18)' : 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'background-color 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.15)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = isActive ? 'rgba(255, 255, 255, 0.18)' : 'transparent')}
                  >
                    <Icon size={18} color="#FFFFFF" strokeWidth={1.9} />
                    <span style={{ color: '#FFFFFF' }}>{label}</span>
                    {typeof badge === 'number' && badge > 0 && (
                      <span
                        style={{
                          marginLeft: 'auto',
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          border: '1.5px solid rgba(255, 255, 255, 0.6)',
                          borderRadius: '9999px',
                          padding: '1px 7px',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Drawer Footer (Sign Out) */}
            <div
              style={{
                marginTop: 'auto',
                padding: '16px 14px',
                borderTop: '1px solid rgba(255, 255, 255, 0.15)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setVendorMenuOpen(false);
                  handleVendorLogout();
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '11px',
                  borderRadius: '9px',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
              >
                <LogOut size={16} color="#FFFFFF" />
                <span style={{ color: '#FFFFFF' }}>Sign Out</span>
              </button>
            </div>
          </aside>
        </>
      )}

      {/* Main Container */}
      <main className="vendor-main-container" style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px 24px 80px', position: 'relative' }}>
        {/* Verification Pending Popup Notification Toast */}
        {pendingNoticeToast && (
          <div
            style={{
              position: 'fixed',
              top: '28px',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 999999,
              backgroundColor: '#252C35',
              backgroundImage: 'linear-gradient(135deg, #252C35 0%, #2E1065 100%)',
              color: '#FFFFFF',
              borderRadius: '16px',
              padding: '16px 24px',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.4), 0 0 0 1.5px #722F37',
              maxWidth: '92vw',
            }}
          >
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '50%',
                backgroundColor: '#722F37',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 4px 12px rgba(114, 47, 55, 0.4)',
              }}
            >
              <Bell size={22} color="#FFFFFF" />
            </div>
            <div>
              <div style={{ fontSize: '12px', fontWeight: 600, color: '#D8C6A2', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Verification Submitted
              </div>
              <div style={{ fontSize: '14.5px', color: '#FFFFFF', fontWeight: 700, marginTop: '2px' }}>
                {pendingNoticeToast}
              </div>
            </div>
            <button
              onClick={() => setPendingNoticeToast(null)}
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: 'none',
                color: '#D8C6A2',
                cursor: 'pointer',
                borderRadius: '50%',
                width: '30px',
                height: '30px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: '10px',
              }}
            >
              <X size={16} />
            </button>
          </div>
        )}
        {/* ============================================================ */}
        {/* TAB NAVIGATION                                               */}
        {/* ============================================================ */}
        <div
          className="vendor-main-tabs"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            borderBottom: '1px solid #F8F4EE',
            marginBottom: '28px',
            overflowX: 'auto',
            paddingBottom: '4px',
          }}
        >
          <button
            type="button"
            className="vendor-main-tab-btn"
            onClick={() => {
              setActiveTab('services');
              setDashboardViewMode('overview');
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              background: activeTab === 'services' ? '#F8F4EE' : 'transparent',
              color: activeTab === 'services' ? '#5A232A' : '#64748B',
              border: 'none',
              borderBottom: activeTab === 'services' ? '2.5px solid #722F37' : '2.5px solid transparent',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <LayoutDashboard size={16} />
            <span>Your Dashboard ({myVendors.length})</span>
          </button>

          <button
            type="button"
            className="vendor-main-tab-btn"
            onClick={() => setActiveTab('register')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              background: activeTab === 'register' ? '#F8F4EE' : 'transparent',
              color: activeTab === 'register' ? '#5A232A' : '#64748B',
              border: 'none',
              borderBottom: activeTab === 'register' ? '2.5px solid #722F37' : '2.5px solid transparent',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <PackagePlus size={16} />
            <span>Register New Service</span>
          </button>

          <button
            type="button"
            className="vendor-main-tab-btn"
            onClick={() => setActiveTab('chat')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              background: activeTab === 'chat' ? '#F8F4EE' : 'transparent',
              color: activeTab === 'chat' ? '#5A232A' : '#64748B',
              border: 'none',
              borderBottom: activeTab === 'chat' ? '2.5px solid #722F37' : '2.5px solid transparent',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <MessageSquare size={16} />
            <span>Customer Chat</span>
            {vendorChatUnreadCount > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '20px',
                  height: '20px',
                  padding: '0 6px',
                  borderRadius: '9999px',
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 600,
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
                }}
              >
                {vendorChatUnreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="vendor-main-tab-btn"
            onClick={() => setActiveTab('visits')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 18px',
              borderRadius: '8px 8px 0 0',
              background: activeTab === 'visits' ? '#F8F4EE' : 'transparent',
              color: activeTab === 'visits' ? '#5A232A' : '#64748B',
              border: 'none',
              borderBottom: activeTab === 'visits' ? '2.5px solid #722F37' : '2.5px solid transparent',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            <TrendingUp size={16} />
            <span>visit count/ lead</span>
          </button>
        </div>

        {/* ============================================================ */}
        {/* TAB 1: REGISTER NEW SERVICE WITH MULTIPLE IMAGES & SUBSERVICES */}
        {/* ============================================================ */}
        {activeTab === 'register' && (
          <div>
            {/* Header intro */}
            <div style={{ marginBottom: '24px' }}>
              <h1 style={{ fontSize: '24px', fontWeight: 600, color: '#252C35', letterSpacing: '-0.02em', margin: 0 }}>
                Register Your Service & Packages
              </h1>
            </div>

            {/* Error banner if validation fails */}
            {errorMessage && (
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#FCA5A5',
                  fontSize: '14px',
                  marginBottom: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <Info size={18} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Celebration Card */}
            {successVendor && (
              <div
                style={{
                  padding: '24px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  marginBottom: '28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                    }}
                  >
                    <CheckCircle2 size={24} />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#FFFFFF', margin: 0 }}>
                      🎉 Congratulations! &quot;{successVendor.name}&quot; is Now Live!
                    </h3>
                    <p style={{ fontSize: '13px', color: '#A7F3D0', margin: 0 }}>
                      Your service with {successVendor.images?.length || 0} images and {successVendor.packages?.length || 0} packages has been stored directly in the PlanZoo MySQL database.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '4px' }}>
                  <Link
                    href={`/vendors/${successVendor.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: '#10B981',
                      color: '#FFFFFF',
                      padding: '9px 18px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <Eye size={15} />
                    <span>View Live Customer Listing</span>
                    <ExternalLink size={14} />
                  </Link>

                  <button
                    onClick={() => setActiveTab('services')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: 'rgba(255, 255, 255, 0.1)',
                      color: '#FFFFFF',
                      padding: '9px 18px',
                      borderRadius: '8px',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    <span>Inspect in My Services</span>
                  </button>

                  <button
                    onClick={() => {
                      setSuccessVendor(null);
                      setServiceName('');
                      setAbout('');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      backgroundColor: 'transparent',
                      color: '#64748B',
                      padding: '9px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      fontSize: '13px',
                      cursor: 'pointer',
                    }}
                  >
                    <span>Register Another Service</span>
                  </button>
                </div>
              </div>
            )}

            {/* Registration Form Grid with Subscription Quota Enforcement */}
            {allMyRegisteredVendors.length >= activePlanLimits.maxServices ? (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1.5px solid #FCA5A5',
                  padding: '48px 32px',
                  textAlign: 'center',
                  maxWidth: '720px',
                  margin: '30px auto',
                  boxShadow: '0 10px 25px -5px rgba(239, 68, 68, 0.08)',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#FEF2F2',
                    color: '#DC2626',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                  }}
                >
                  <AlertCircle size={32} />
                </div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#1E293B', marginBottom: '8px' }}>
                  Service Listing Limit Reached ({allMyRegisteredVendors.length} / {activePlanLimits.maxServices})
                </h2>
                <p style={{ fontSize: '14px', color: '#64748B', lineHeight: '1.6', marginBottom: '24px', maxWidth: '540px', margin: '0 auto 24px' }}>
                  Under your current <strong style={{ color: '#722F37' }}>{activePlanLimits.label}</strong>, you are allowed a maximum of{' '}
                  <strong>{activePlanLimits.maxServices} service listing{activePlanLimits.maxServices > 1 ? 's' : ''}</strong>.
                  You have already registered {allMyRegisteredVendors.length} service{allMyRegisteredVendors.length > 1 ? 's' : ''}.
                  To list another service, please upgrade your subscription plan to <strong>Growth (up to 3 services with 3 sub-services)</strong> or <strong>Premium (up to 10 services with 10 sub-services)</strong>.
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const firstId = allMyRegisteredVendors[0]?.id;
                      router.push(firstId ? `/vendor-dashboard/subscription?vendorId=${firstId}` : '/vendor-dashboard/subscription');
                    }}
                    style={{
                      padding: '12px 24px',
                      backgroundColor: '#722F37',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: 700,
                      fontSize: '14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                  >
                    <Sparkles size={16} />
                    <span>Upgrade Subscription Plan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('services')}
                    style={{
                      padding: '12px 24px',
                      backgroundColor: '#F8F4EE',
                      color: '#722F37',
                      border: '1px solid #E8E0D5',
                      borderRadius: '10px',
                      fontWeight: 600,
                      fontSize: '14px',
                      cursor: 'pointer',
                    }}
                  >
                    View My Registered Services
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterServiceDirectly}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                  {/* ------------------------------------------------------ */}
                  {/* SECTION 1: BASIC SERVICE DETAILS                      */}
                  {/* ------------------------------------------------------ */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F8F4EE',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                      <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: '#F8F4EE', color: '#722F37' }}>
                        <Briefcase size={18} />
                      </div>
                      <div>
                        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                          1. Primary Service Information
                        </h2>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      {/* Service Name */}
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Service / Business Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., Grand Imperial Ballroom & Lawns"
                          value={serviceName}
                          onChange={(e) => setServiceName(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        />
                      </div>

                      {/* Primary Category */}
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Category *
                        </label>
                        <select
                          value={category}
                          onChange={(e) => handleCategoryChange(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        >
                          {dbCategories && dbCategories.length > 0 ? (
                            dbCategories.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))
                          ) : (
                            <>
                              <option value="Venues">Venues & Banquets</option>
                              <option value="Photographers">Wedding & Event Photographers</option>
                              <option value="Catering">Catering & Royal Feasts</option>
                              <option value="Decorators">Decorators & Stage Designers</option>
                              <option value="DJ & Sound">DJ, Sound & Lights</option>
                              <option value="Makeup & Beauty">Bridal Makeup & Hair</option>
                            </>
                          )}
                        </select>
                      </div>

                      {/* Subcategory */}
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Subcategory / Specialization <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B' }}>(Optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Leave blank if not applicable (Optional)"
                          value={subcategory}
                          onChange={(e) => setSubcategory(e.target.value)}
                          list="registration-subcategories"
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        />
                        <datalist id="registration-subcategories">
                          {dbCategories
                            .find((c) => c.name.toLowerCase() === category.toLowerCase() || c.id === category)
                            ?.subcategories?.map((sub, idx) => (
                              <option key={idx} value={sub} />
                            ))}
                        </datalist>
                      </div>
                    </div>

                    {/* Location & Base Pricing */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          City <span style={{ color: '#EF4444' }}>*</span>
                        </label>

                        <SearchableCitySelect
                          value={city}
                          onChange={(newCity) => setCity(newCity)}
                          dbCities={dbCities}
                          required
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Locality / Area
                        </label>
                        <input
                          type="text"
                          placeholder="e.g., Bandra West, Connaught Place"
                          value={area}
                          onChange={(e) => setArea(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Starting Price (₹) *
                        </label>
                        <input
                          type="number"
                          min="1000"
                          value={startingPrice}
                          onChange={(e) => setStartingPrice(Number(e.target.value))}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Price Unit
                        </label>
                        <select
                          value={priceUnit}
                          onChange={(e) => setPriceUnit(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                            outline: 'none',
                          }}
                        >
                          <option value="per event">per event</option>
                          <option value="per day">per day</option>
                          <option value="per plate">per plate</option>
                          <option value="per hour">per hour</option>
                          <option value="per session">per session</option>
                        </select>
                      </div>
                    </div>

                    {/* Google Map Location & Physical Verification Pinpoint */}
                    <VendorLocationMapPicker
                      city={city}
                      area={area}
                      pincode={pincode}
                      latitude={latitude}
                      longitude={longitude}
                      googleMapsUrl={googleMapsUrl}
                      mapAddress={mapAddress}
                      onCityChange={(newCity) => setCity(newCity)}
                      onChange={(loc) => {
                        setLatitude(loc.latitude);
                        setLongitude(loc.longitude);
                        setGoogleMapsUrl(loc.googleMapsUrl);
                        setMapAddress(loc.mapAddress);
                      }}
                    />

                    {/* Description / About */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                        About Your Service & Craftsmanship
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Describe what makes your service stand out: venue features, photography equipment, catering menu highlights, experience..."
                        value={about}
                        onChange={(e) => setAbout(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '10px 14px',
                          color: '#252C35',
                          fontSize: '14px',
                          outline: 'none',
                          resize: 'vertical',
                        }}
                      />
                    </div>
                  </div>

                  {/* ------------------------------------------------------ */}
                  {/* SECTION 2: MULTIPLE IMAGES & GALLERY MANAGER          */}
                  {/* ------------------------------------------------------ */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F8F4EE',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(6, 182, 212, 0.15)', color: '#22D3EE' }}>
                          <ImageIcon size={18} />
                        </div>
                        <div>
                          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                            2. Multiple Images &amp; Media Gallery ({images.length} / {activePlanLimits.maxPhotos} photos for {activePlanLimits.label}{videos.length > 0 ? `, ${videos.length} video${videos.length !== 1 ? 's' : ''}` : ''})
                          </h2>
                        </div>
                      </div>
                    </div>

                    {/* Add Image & Video Inputs from Device */}
                    <div
                      style={{
                        marginBottom: '20px',
                        padding: '16px',
                        backgroundColor: '#FAF9FF',
                        borderRadius: '12px',
                        border: '1.5px dashed #E8E0D5',
                      }}
                    >
                      {/* Hidden Device File Inputs */}
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileUpload}
                      />
                      <input
                        type="file"
                        multiple
                        accept="video/*"
                        ref={videoFileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleVideoUpload}
                      />

                      {/* Device Upload Buttons */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '11px 16px',
                            borderRadius: '8px',
                            backgroundColor: '#F8F4EE',
                            border: '1.5px solid #E8E0D5',
                            color: '#5A232A',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#E0D7FE')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F8F4EE')}
                        >
                          <Upload size={16} />
                          <span>Upload Images from Device</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => videoFileInputRef.current?.click()}
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            padding: '11px 16px',
                            borderRadius: '8px',
                            backgroundColor: '#EFF6FF',
                            border: '1.5px solid #BFDBFE',
                            color: '#2563EB',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#DBEAFE')}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#EFF6FF')}
                        >
                          <Video size={16} />
                          <span>Upload Video from Device</span>
                        </button>
                      </div>

                      {images.length >= activePlanLimits.maxPhotos && (
                        <div style={{ marginTop: '12px', padding: '8px 12px', backgroundColor: '#FEF2F2', borderRadius: '8px', border: '1px solid #FECACA', fontSize: '12px', color: '#B91C1C', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertCircle size={14} />
                          <span>Maximum photo limit reached ({activePlanLimits.maxPhotos} photos for {activePlanLimits.label}). Upgrade your plan to upload up to 15 (Growth) or 30 (Premium) photos.</span>
                        </div>
                      )}
                    </div>

                    {/* Media Grid Preview */}
                    {(images.length > 0 || videos.length > 0) ? (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                          gap: '14px',
                        }}
                      >
                        {/* Uploaded Images */}
                        {images.map((imgUrl, idx) => {
                          const isCover = coverIndex === idx;
                          return (
                            <div
                              key={`img-${idx}`}
                              style={{
                                position: 'relative',
                                borderRadius: '10px',
                                overflow: 'hidden',
                                border: isCover ? '2px solid #F59E0B' : '1px solid #F8F4EE',
                                backgroundColor: '#FAF9FF',
                                boxShadow: isCover ? '0 0 16px rgba(245, 158, 11, 0.25)' : 'none',
                                height: '120px',
                              }}
                            >
                              <img
                                src={imgUrl}
                                alt={`Service upload ${idx + 1}`}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  display: 'block',
                                }}
                              />

                              {/* Cover Badge */}
                              {isCover ? (
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: '6px',
                                    left: '6px',
                                    backgroundColor: '#F59E0B',
                                    color: '#000000',
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    letterSpacing: '0.04em',
                                    zIndex: 1,
                                  }}
                                >
                                  COVER PHOTO
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setCoverIndex(idx)}
                                  style={{
                                    position: 'absolute',
                                    top: '6px',
                                    left: '6px',
                                    backgroundColor: 'rgba(0, 0, 0, 0.65)',
                                    color: '#FFFFFF',
                                    border: 'none',
                                    fontSize: '10px',
                                    fontWeight: 600,
                                    padding: '3px 6px',
                                    borderRadius: '4px',
                                    cursor: 'pointer',
                                    zIndex: 1,
                                  }}
                                >
                                  Set as Cover
                                </button>
                              )}

                              {/* Remove Button */}
                              <button
                                type="button"
                                onClick={() => removeImage(idx)}
                                style={{
                                  position: 'absolute',
                                  top: '6px',
                                  right: '6px',
                                  backgroundColor: 'rgba(239, 68, 68, 0.85)',
                                  color: '#FFFFFF',
                                  border: 'none',
                                  padding: '4px',
                                  borderRadius: '50%',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  zIndex: 1,
                                }}
                                title="Remove this photo"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          );
                        })}

                        {/* Uploaded Videos */}
                        {videos.map((vidUrl, vIdx) => (
                          <div
                            key={`vid-${vIdx}`}
                            style={{
                              position: 'relative',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1.5px solid #BFDBFE',
                              backgroundColor: '#0F172A',
                              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.15)',
                              height: '120px',
                            }}
                          >
                            <video
                              src={vidUrl}
                              controls
                              playsInline
                              preload="metadata"
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                display: 'block',
                              }}
                            />

                            {/* Video Badge */}
                            <div
                              style={{
                                position: 'absolute',
                                top: '6px',
                                left: '6px',
                                backgroundColor: 'rgba(37, 99, 235, 0.92)',
                                color: '#FFFFFF',
                                fontSize: '10px',
                                fontWeight: 600,
                                padding: '2px 7px',
                                borderRadius: '4px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px',
                                pointerEvents: 'none',
                                letterSpacing: '0.04em',
                                zIndex: 1,
                              }}
                            >
                              <Video size={10} />
                              <span>VIDEO</span>
                            </div>

                            {/* Remove Button */}
                            <button
                              type="button"
                              onClick={() => removeVideo(vIdx)}
                              style={{
                                position: 'absolute',
                                top: '6px',
                                right: '6px',
                                backgroundColor: 'rgba(239, 68, 68, 0.9)',
                                color: '#FFFFFF',
                                border: 'none',
                                padding: '4px',
                                borderRadius: '50%',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                zIndex: 2,
                              }}
                              title="Remove this video"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: '24px', color: '#64748B', fontSize: '13px' }}>
                        No photos or videos added yet. Click &quot;Upload Images from Device&quot; or &quot;Upload Video from Device&quot; to showcase your service and attract bookings.
                      </div>
                    )}
                  </div>

                  {/* ------------------------------------------------------ */}
                  {/* SECTION 3: FACILITIES & AMENITIES                     */}
                  {/* ------------------------------------------------------ */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F8F4EE',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(16, 185, 129, 0.15)', color: '#10B981' }}>
                          <CheckCircle2 size={18} />
                        </div>
                        <div>
                          <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                            3. Facilities & Amenities
                          </h2>
                        </div>
                      </div>
                      {selectedAmenities.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color: '#722F37',
                              backgroundColor: '#FAF6F0',
                              padding: '3px 10px',
                              borderRadius: '12px',
                              border: '1px solid #E8E0D5',
                            }}
                          >
                            {selectedAmenities.length} added
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedAmenities([])}
                            style={{
                              border: 'none',
                              background: 'transparent',
                              color: '#EF4444',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            Clear all
                          </button>
                        </div>
                      )}
                    </div>
                    <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 16px 0', lineHeight: 1.5 }}>
                      Write and add the facilities, inclusions, or highlights provided by your service (e.g. Air Conditioned, Valet Parking, Pure Veg Kitchen, Wi-Fi, etc.).
                    </p>

                    {/* Input & Add Button */}
                    <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
                      <input
                        type="text"
                        value={customAmenityInput}
                        onChange={(e) => setCustomAmenityInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddAmenity();
                          }
                        }}
                        placeholder="Type a facility or amenity and press Enter (or click Add)..."
                        style={{
                          flex: 1,
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '10px',
                          padding: '10px 14px',
                          fontSize: '14px',
                          color: '#252C35',
                          outline: 'none',
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAddAmenity}
                        disabled={!customAmenityInput.trim()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '10px 18px',
                          borderRadius: '10px',
                          border: 'none',
                          background: customAmenityInput.trim()
                            ? 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)'
                            : '#E2E8F0',
                          color: customAmenityInput.trim() ? '#FFFFFF' : '#94A3B8',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: customAmenityInput.trim() ? 'pointer' : 'not-allowed',
                          boxShadow: customAmenityInput.trim() ? '0 2px 8px rgba(114, 47, 55, 0.25)' : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Plus size={16} />
                        <span>Add Facility</span>
                      </button>
                    </div>

                    {/* Added Amenities Pills */}
                    {selectedAmenities.length > 0 ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {selectedAmenities.map((amenity, idx) => (
                          <div
                            key={`${amenity}-${idx}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '6px 12px 6px 14px',
                              borderRadius: '20px',
                              backgroundColor: '#FAF6F0',
                              border: '1.5px solid #D8C6A2',
                              color: '#45181C',
                              fontSize: '13px',
                              fontWeight: 600,
                            }}
                          >
                            <span>{amenity}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveAmenity(idx)}
                              aria-label={`Remove ${amenity}`}
                              style={{
                                border: 'none',
                                background: '#F8F4EE',
                                color: '#5A232A',
                                width: '18px',
                                height: '18px',
                                borderRadius: '50%',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                padding: 0,
                                transition: 'all 0.15s ease',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.backgroundColor = '#FEE2E2';
                                e.currentTarget.style.color = '#DC2626';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.backgroundColor = '#F8F4EE';
                                e.currentTarget.style.color = '#5A232A';
                              }}
                            >
                              <X size={11} strokeWidth={2.5} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div
                        style={{
                          padding: '16px',
                          borderRadius: '10px',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px dashed #E8E0D5',
                          textAlign: 'center',
                          color: '#64748B',
                          fontSize: '13px',
                        }}
                      >
                        No facilities added yet. Type your facilities above and click <strong>&quot;Add Facility&quot;</strong> to include them.
                      </div>
                    )}
                  </div>

                  {/* ------------------------------------------------------ */}
                  {/* SECTION 4: CONTACT & BUSINESS POLICIES                */}
                  {/* ------------------------------------------------------ */}
                  <div
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F8F4EE',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
                      <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: '#F8F4EE', color: '#722F37' }}>
                        <Phone size={18} />
                      </div>
                      <div>
                        <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#252C35', margin: 0 }}>
                          4. Vendor Contact & Direct Inquiry Routing
                        </h2>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Business Email
                        </label>
                        <input
                          type="email"
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                          }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#252C35', marginBottom: '6px' }}>
                          Phone / WhatsApp Contact
                        </label>
                        <input
                          type="text"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '8px',
                            padding: '10px 14px',
                            color: '#252C35',
                            fontSize: '14px',
                          }}
                        />
                      </div>
                    </div>
                  </div>



                  {/* ------------------------------------------------------ */}
                  {/* SUBMIT BUTTON BAR                                     */}
                  {/* ------------------------------------------------------ */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '20px 24px',
                      borderRadius: '16px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #F8F4EE',
                      boxShadow: '0 8px 30px rgba(114, 47, 55, 0.08)',
                      flexWrap: 'wrap',
                      gap: '14px',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '15px', fontWeight: 700, color: '#252C35', display: 'block' }}>
                        Ready to Publish on PlanZoo?
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '12px' }}>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 50%, #5A232A 100%)',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '12px 28px',
                          borderRadius: '10px',
                          fontSize: '15px',
                          fontWeight: 600,
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                          boxShadow: '0 4px 20px rgba(99, 102, 241, 0.4)',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {isSubmitting ? (
                          <>
                            <RefreshCw size={18} className="animate-spin" />
                            <span>Publishing and submitting for verification...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={18} />
                            <span>publish and verify by admin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* ============================================================ */}
        {/* TAB 2: YOUR DASHBOARD (Registered Services & Subservices)    */}
        {/* ============================================================ */}
        {activeTab === 'services' && (
          <div>
            {/* Success Celebration Banner when published */}
            {successVendor && (
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, #ECFDF5 0%, #F0FDF4 100%)',
                  border: '1.5px solid #6EE7B7',
                  marginBottom: '22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  boxShadow: '0 6px 18px rgba(16, 185, 129, 0.12)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      flexShrink: 0,
                    }}
                  >
                    <CheckCircle2 size={22} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '15.5px', fontWeight: 600, color: '#065F46', margin: 0 }}>
                      🎉 Congratulations! &quot;{successVendor.name}&quot; is Now Live on PlanZoo!
                    </h4>
                    <p style={{ fontSize: '13px', color: '#047857', margin: '2px 0 0' }}>
                      Your service and {successVendor.packages?.length || 0} subservice packages have been registered and are live in the marketplace.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Link
                    href={`/vendors/${successVendor.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      backgroundColor: '#10B981',
                      color: '#FFFFFF',
                      padding: '7px 14px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <ExternalLink size={13} />
                    <span>View Customer Page</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSuccessVendor(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#047857',
                      cursor: 'pointer',
                      padding: '4px',
                      display: 'flex',
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            )}

            {/* Pending Admin Verification Banner */}
            {pendingMyVendors.length > 0 && (
              <div
                style={{
                  padding: '16px 20px',
                  borderRadius: '14px',
                  background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 100%)',
                  border: '1.5px solid #FCD34D',
                  marginBottom: '22px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  boxShadow: '0 4px 14px rgba(217, 119, 6, 0.08)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '50%',
                      backgroundColor: '#F59E0B',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#FFFFFF',
                      flexShrink: 0,
                    }}
                  >
                    <Clock size={22} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h4 style={{ fontSize: '15px', fontWeight: 600, color: '#92400E', margin: 0 }}>
                        Pending Admin Approval ({pendingMyVendors.length} service{pendingMyVendors.length === 1 ? '' : 's'})
                      </h4>
                      <span
                        style={{
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          backgroundColor: '#FEF3C7',
                          color: '#B45309',
                          border: '1px solid #FCD34D',
                        }}
                      >
                        Under Admin Review
                      </span>
                    </div>
                    <p style={{ fontSize: '14px', color: '#78350F', margin: '4px 0 0', fontWeight: 700 }}>
                      after verify by admin your service will visible at your dashboard
                    </p>
                    <div style={{ fontSize: '12.5px', color: '#92400E', marginTop: '4px' }}>
                      <strong>Submitted:</strong> {pendingMyVendors.map((p) => p.name).join(', ')} — awaiting Admin service verification &amp; approval.
                    </div>
                  </div>
                </div>


              </div>
            )}

            {/* Header with View Switcher, Service Switcher and Search */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
              <div>
                <h1 style={{ fontSize: '28px', fontWeight: 600, color: '#252C35', letterSpacing: '-0.02em', margin: 0 }}>
                  {dashboardViewMode === 'fullscreen' ? 'Service Dashboard' : 'Your Registered Services & Categories'}
                </h1>
                {dashboardViewMode === 'fullscreen' && (
                  <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0' }}>
                    Managing full profile, media gallery, and subservice packages for this service.
                  </p>
                )}
              </div>

              {/* Service Switcher if in fullscreen with multiple services */}
              {filteredVendors.length > 1 && dashboardViewMode === 'fullscreen' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>Service:</span>
                  <select
                    value={selectedServiceId || (filteredVendors[0] && filteredVendors[0].id) || ''}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '8px',
                      padding: '7px 12px',
                      color: '#252C35',
                      fontSize: '13px',
                      fontWeight: 700,
                      outline: 'none',
                    }}
                  >
                    {filteredVendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category}{hasValidSubcategory(v.subcategory) ? ` - ${v.subcategory}` : ''})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Content Area */}
            {isLoadingData ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748B' }}>
                <RefreshCw size={24} className="animate-spin" style={{ margin: '0 auto 12px' }} />
                <span>Loading your registered services...</span>
              </div>
            ) : filteredVendors.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '60px 24px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '16px',
                  border: '1.5px dashed #E8E0D5',
                  boxShadow: '0 4px 18px -2px rgba(114, 47, 55, 0.04)',
                  maxWidth: '560px',
                  margin: '30px auto',
                }}
              >
                <div
                  style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#F8F4EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                    color: '#722F37',
                  }}
                >
                  <Store size={32} />
                </div>
                <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
                  {myVendors.length === 0 ? 'No Registered Services Yet' : 'No matching services found'}
                </h3>
                <p style={{ fontSize: '13.5px', color: '#64748B', lineHeight: 1.5, marginBottom: '20px' }}>
                  {myVendors.length === 0
                    ? 'Register your business service and subservice packages to get verified client inquiries and bookings on PlanZoo.'
                    : 'Try clearing your search query or category filter.'}
                </p>
                {myVendors.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 50%, #5A232A 100%)',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '11px 22px',
                      borderRadius: '10px',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      boxShadow: '0 4px 18px rgba(114, 47, 55, 0.3)',
                    }}
                  >
                    <PlusCircle size={17} />
                    <span>Register Your First Service</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setServiceSearch('');
                      setSelectedCategoryFilter('all');
                    }}
                    style={{
                      backgroundColor: '#F8F4EE',
                      color: '#5A232A',
                      border: 'none',
                      padding: '8px 16px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            ) : dashboardViewMode === 'fullscreen' ? (
              /* ============================================================ */
              /* WHOLE SCREEN PAGE DASHBOARD FOR REGISTERED VENDOR BUSINESS  */
              /* ============================================================ */
              (() => {
                const activeService =
                  (selectedServiceId ? filteredVendors.find((v) => v.id === selectedServiceId) : null) || filteredVendors[0];
                const activeImages =
                  Array.isArray(activeService.images) && activeService.images.length > 0
                    ? activeService.images
                    : [activeService.coverImage];

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                    {/* Top Navigation: Return to Categories Overview */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        backgroundColor: '#FFFFFF',
                        padding: '12px 20px',
                        borderRadius: '16px',
                        border: '1.5px solid #F8F4EE',
                        boxShadow: '0 4px 16px -2px rgba(114, 47, 55, 0.05)',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setDashboardViewMode('overview')}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          backgroundColor: '#F8F4EE',
                          color: '#5A232A',
                          border: '1px solid #E8E0D5',
                          padding: '8px 16px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <ArrowLeft size={16} />
                        <span>← Back to All Registered Services & Categories</span>
                      </button>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#64748B' }}>Active Service:</span>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            backgroundColor: '#FAF6F0',
                            color: '#722F37',
                            border: '1px solid #E8E0D5',
                            padding: '3px 9px',
                            borderRadius: '6px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.04em',
                          }}
                        >
                          {activeService.category}
                        </span>
                        {hasValidSubcategory(activeService.subcategory) && (
                          <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#252C35' }}>
                            • <strong>Sub Category:</strong> <span style={{ color: '#5A232A' }}>{activeService.subcategory}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 1. HERO SHOWCASE CARD (IMAGE FULLY VISIBLE & ALL CONTENT OUTSIDE) */}
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '24px',
                        border: '1px solid #F8F4EE',
                        overflow: 'hidden',
                        boxShadow: '0 8px 30px -4px rgba(114, 47, 55, 0.08)',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                    >
                      {/* Top Action & Verification Bar - Cleanly OUTSIDE the image */}
                      <div
                        style={{
                          padding: '16px 24px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '12px',
                          backgroundColor: '#FAF6F0',
                          borderBottom: '1px solid #F8F4EE',
                        }}
                      >
                        <div
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            backgroundColor: '#ECFDF5',
                            color: '#065F46',
                            border: '1px solid #A7F3D0',
                            padding: '6px 14px',
                            borderRadius: '9999px',
                            fontSize: '12.5px',
                            fontWeight: 700,
                          }}
                        >
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              backgroundColor: '#10B981',
                              display: 'inline-block',
                            }}
                          />
                          <span>Live & Verified on PlanZoo Marketplace</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenAddSubServiceModal(activeService.id)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                              color: '#FFFFFF',
                              padding: '8px 16px',
                              borderRadius: '8px',
                              border: 'none',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                            }}
                          >
                            <PlusCircle size={15} />
                            <span>Add Sub Service</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(activeService)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#FFFFFF',
                              color: '#5A232A',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              border: '1.5px solid #E8E0D5',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Edit3 size={14} />
                            <span>Edit Service</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteService(activeService.id, activeService.name)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#FEF2F2',
                              color: '#DC2626',
                              padding: '8px 14px',
                              borderRadius: '8px',
                              border: '1.5px solid #FECACA',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Trash2 size={14} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      {/* Clean, Unobstructed Image - 100% VISIBLE WITH ZERO CONTENT ON TOP */}
                      <div
                        style={{
                          width: '100%',
                          height: '380px',
                          backgroundColor: '#0F172A',
                          overflow: 'hidden',
                          position: 'relative',
                        }}
                      >
                        <img
                          src={activeService.coverImage || activeImages[0]}
                          alt={activeService.name}
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      </div>

                      {/* Content Details Section - Completely OUTSIDE the image */}
                      <div
                        style={{
                          padding: '24px 28px',
                          backgroundColor: '#FFFFFF',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                          <span
                            style={{
                              fontSize: '12.5px',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.06em',
                              color: '#722F37',
                              backgroundColor: '#F8F4EE',
                              padding: '4px 12px',
                              borderRadius: '6px',
                            }}
                          >
                            {activeService.category} {hasValidSubcategory(activeService.subcategory) ? `• ${activeService.subcategory}` : ''}
                          </span>

                          <Link
                            href={`/vendors/${activeService.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: '#722F37',
                              fontSize: '13px',
                              fontWeight: 700,
                              textDecoration: 'none',
                            }}
                          >
                            <span>Preview Live Customer Page</span>
                            <ExternalLink size={13} />
                          </Link>
                        </div>

                        <h1
                          style={{
                            fontSize: 'clamp(22px, 2.2vw, 28px)',
                            fontWeight: 600,
                            color: '#252C35',
                            margin: '2px 0 6px',
                            letterSpacing: '-0.015em',
                          }}
                        >
                          {activeService.name}
                        </h1>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '20px',
                            flexWrap: 'wrap',
                            color: '#64748B',
                            fontSize: '14.5px',
                            paddingTop: '6px',
                            borderTop: '1px solid #F1F5F9',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: '#252C35' }}>
                            <Star size={17} fill="#F59E0B" color="#F59E0B" />
                            <span>{Number(activeService.rating || 0) > 0 ? Number(activeService.rating).toFixed(1) : 'New'}</span>
                            <span style={{ color: '#64748B', fontWeight: 500 }}>({activeService.reviewCount || 0} customer reviews)</span>
                          </div>

                          <span style={{ color: '#CBD5E1' }}>•</span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <MapPin size={17} color="#722F37" />
                            <span style={{ color: '#334155', fontWeight: 600 }}>
                              {[activeService.location?.area, activeService.location?.city].filter(Boolean).join(', ') || 'Location not specified'}
                            </span>
                          </div>

                          <span style={{ color: '#CBD5E1' }}>•</span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontSize: '20px', fontWeight: 600, color: '#059669' }}>
                              ₹{activeService.startingPrice?.toLocaleString()}
                            </span>
                            <span style={{ color: '#64748B', fontWeight: 500 }}>/{activeService.priceUnit || 'per event'}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4. SERVICE GALLERY SHOWCASE */}
                    {activeImages.length > 0 && (
                      <div
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '20px',
                          border: '1px solid #F8F4EE',
                          padding: '28px',
                          boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                              Service Photos & Portfolio ({activeImages.length} Photos)
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(activeService)}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#F8F4EE',
                              color: '#5A232A',
                              border: 'none',
                              padding: '7px 14px',
                              borderRadius: '8px',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Edit3 size={14} />
                            <span>Manage Photos</span>
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                          {activeImages.map((img, idx) => (
                            <div
                              key={idx}
                              style={{
                                borderRadius: '12px',
                                overflow: 'hidden',
                                border: idx === 0 ? '2px solid #722F37' : '1px solid #F8F4EE',
                                backgroundColor: '#FFFFFF',
                                display: 'flex',
                                flexDirection: 'column',
                              }}
                            >
                              <div style={{ height: '160px', width: '100%', backgroundColor: '#F8FAFC' }}>
                                <img
                                  src={img}
                                  alt={`${activeService.name} ${idx + 1}`}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                />
                              </div>
                              {idx === 0 && (
                                <div style={{ padding: '6px 10px', backgroundColor: '#FAF6F0', borderTop: '1px solid #E8E0D5', textAlign: 'center' }}>
                                  <span style={{ color: '#722F37', fontSize: '11px', fontWeight: 700 }}>
                                    ★ Cover Image
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 5. BUSINESS STORY & CONTACT DETAILS (2 COLUMNS) */}
                    <div className="responsive-form-grid-2" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '20px' }}>
                      {/* Left Column: About & Amenities */}
                      <div
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '20px',
                          border: '1px solid #F8F4EE',
                          padding: '28px',
                          boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                        }}
                      >
                        <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', marginBottom: '12px' }}>
                          About {activeService.name}
                        </h3>
                        <p style={{ fontSize: '14px', color: '#475569', lineHeight: 1.7, margin: '0 0 20px' }}>
                          {activeService.about || 'No service description added yet.'}
                        </p>

                        {Array.isArray(activeService.amenities) && activeService.amenities.length > 0 && (
                          <div>
                            <h4 style={{ fontSize: '14px', fontWeight: 700, color: '#252C35', marginBottom: '10px' }}>
                              Included Amenities & Offerings
                            </h4>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {activeService.amenities.map((amenity, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    backgroundColor: '#F1F5F9',
                                    border: '1px solid #E2E8F0',
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    color: '#334155',
                                  }}
                                >
                                  <CheckCircle2 size={13} color="#10B981" />
                                  {amenity}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right Column: Contact & Quick Links */}
                      <div
                        style={{
                          backgroundColor: '#FFFFFF',
                          borderRadius: '20px',
                          border: '1px solid #F8F4EE',
                          padding: '28px',
                          boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '20px',
                        }}
                      >
                        <div>
                          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', marginBottom: '16px' }}>
                            Business Contact Information
                          </h3>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', color: '#334155' }}>
                              <Mail size={16} color="#722F37" />
                              <span>{activeService.contactEmail || 'Not provided'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', color: '#334155' }}>
                              <Phone size={16} color="#722F37" />
                              <span>{activeService.contactPhone || 'Not provided'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13.5px', color: '#334155' }}>
                              <MapPin size={16} color="#722F37" />
                              <span>{[activeService.location?.area, activeService.location?.city].filter(Boolean).join(', ') || 'Location not specified'}</span>
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid #F8F4EE', paddingTop: '16px' }}>
                          <Link
                            href={`/vendors/${activeService.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              backgroundColor: '#722F37',
                              color: '#FFFFFF',
                              padding: '11px',
                              borderRadius: '10px',
                              fontSize: '13.5px',
                              fontWeight: 700,
                              textDecoration: 'none',
                              boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                            }}
                          >
                            <Eye size={16} />
                            <span>View Live Customer Listing</span>
                            <ExternalLink size={14} />
                          </Link>

                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(activeService)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                              backgroundColor: '#FAF6F0',
                              color: '#5A232A',
                              border: '1.5px solid #E8E0D5',
                              padding: '10px',
                              borderRadius: '10px',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            <Edit3 size={15} />
                            <span>Edit Full Service Details</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* ============================================================ */
              /* ALL REGISTERED SERVICE CATEGORIES & SUBCATEGORIES OVERVIEW   */
              /* ============================================================ */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
                {/* 1. Category Filter Pills & Summary Row */}
                <div
                  className="vendor-overview-filter-card"
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '16px',
                    border: 'none',
                    padding: '16px 20px',
                    boxShadow: '0 4px 16px -2px rgba(114, 47, 55, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                  }}
                >
                  {/* Category Pills & Register Subservice Header */}
                  <div
                    className="vendor-overview-top-row"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}
                  >
                    {/* Category Filter Pills */}
                    <div className="vendor-overview-category-pills" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="vendor-overview-category-label" style={{ fontSize: '12px', fontWeight: 700, color: '#64748B', marginRight: '4px' }}>
                        Filter by Category:
                      </span>

                      <button
                        type="button"
                        className="vendor-overview-cat-pill"
                        onClick={() => setSelectedCategoryFilter('all')}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          border: selectedCategoryFilter === 'all' ? '1px solid #722F37' : '1px solid #E8E0D5',
                          backgroundColor: selectedCategoryFilter === 'all' ? '#722F37' : '#FAF9FF',
                          color: selectedCategoryFilter === 'all' ? '#FFFFFF' : '#475569',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        All Categories ({myVendors.length})
                      </button>

                      {registeredCategoriesList.map((catObj) => {
                        const isSelected = selectedCategoryFilter === catObj.category;
                        return (
                          <button
                            key={catObj.category}
                            type="button"
                            className="vendor-overview-cat-pill"
                            onClick={() => setSelectedCategoryFilter(catObj.category)}
                            style={{
                              padding: '6px 14px',
                              borderRadius: '20px',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              cursor: 'pointer',
                              border: isSelected ? '1px solid #722F37' : '1px solid #E8E0D5',
                              backgroundColor: isSelected ? '#722F37' : '#FAF9FF',
                              color: isSelected ? '#FFFFFF' : '#475569',
                              transition: 'all 0.15s ease',
                            }}
                          >
                            {catObj.category} ({catObj.count})
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Top Corner: Register Subservice Button */}
                    <button
                      type="button"
                      className="vendor-overview-register-sub-btn"
                      onClick={() => handleOpenAddSubServiceModal(myVendors[0]?.id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 16px',
                        borderRadius: '10px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                        color: '#FFFFFF',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        boxShadow: '0 2px 8px rgba(114, 47, 55, 0.28)',
                        transition: 'all 0.15s ease',
                        whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.boxShadow = '0 4px 12px rgba(114, 47, 55, 0.38)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(114, 47, 55, 0.28)';
                      }}
                    >
                      <PlusCircle size={15} />
                      <span>Register Subservice</span>
                    </button>
                  </div>

                  {/* 4 Button Type Tabs: ALL | REGISTERED SERVICE | REGISTERED SUBSERVICE | LIVE AT USER PORTAL */}
                  <div
                    className="vendor-overview-filter-tabs"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 170px), 1fr))',
                      gap: '12px',
                      width: '100%',
                      paddingTop: '16px',
                      borderTop: '1px solid #F8F4EE',
                    }}
                  >
                    {[
                      {
                        key: 'ALL' as const,
                        label: 'ALL',
                        count: myVendors.length + totalRegisteredPackagesCount,
                        icon: Layers,
                      },
                      {
                        key: 'REGISTERED SERVICE' as const,
                        label: 'REGISTERED SERVICE',
                        count: myVendors.length,
                        icon: Store,
                      },
                      {
                        key: 'REGISTERED SUBSERVICE' as const,
                        label: 'REGISTERED SUBSERVICE',
                        count: totalRegisteredPackagesCount,
                        icon: PackagePlus,
                      },
                      {
                        key: 'LIVE AT USER PORTAL' as const,
                        label: 'LIVE AT USER PORTAL',
                        count:
                          myVendors.filter((v) => v.isLive !== false).length +
                          myVendors.reduce(
                            (acc, v) =>
                              acc +
                              (v.isLive !== false && Array.isArray(v.packages)
                                ? v.packages.filter((p) => p.isLive === true).length
                                : 0),
                            0
                          ),
                        icon: Globe,
                        isLive: true,
                      },
                      {
                        key: 'OFF LIVE' as const,
                        label: 'OFF LIVE',
                        count:
                          myVendors.filter((v) => v.isLive === false).length +
                          myVendors.reduce(
                            (acc, v) =>
                              acc +
                              (Array.isArray(v.packages)
                                ? v.packages.filter((p) => p.isLive === false || v.isLive === false).length
                                : 0),
                            0
                          ),
                        icon: EyeOff,
                        isOffLive: true,
                      },
                    ].map((tab) => {
                      const isActive = dashboardOverviewTab === tab.key;
                      const IconComponent = tab.icon;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          className={
                            tab.key === 'ALL'
                              ? 'vendor-overview-filter-btn vendor-overview-filter-btn-all'
                              : 'vendor-overview-filter-btn'
                          }
                          onClick={() => setDashboardOverviewTab(tab.key)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '100%',
                            gap: '8px',
                            padding: '12px 16px',
                            whiteSpace: 'nowrap',
                            borderRadius: '12px',
                            fontSize: '13px',
                            fontWeight: 600,
                            letterSpacing: '0.03em',
                            cursor: 'pointer',
                            transition: 'all 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
                            border: isActive ? '1.5px solid #722F37' : '1.5px solid #E8E0D5',
                            backgroundColor: isActive ? '#722F37' : '#FAF9FF',
                            color: isActive ? '#FFFFFF' : '#334155',
                            boxShadow: isActive
                              ? '0 4px 14px rgba(114, 47, 55, 0.3)'
                              : '0 1px 3px rgba(0, 0, 0, 0.04)',
                          }}
                          onMouseEnter={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = '#FAF6F0';
                              e.currentTarget.style.borderColor = '#D8C6A2';
                              e.currentTarget.style.color = '#5A232A';
                              e.currentTarget.style.transform = 'translateY(-1px)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (!isActive) {
                              e.currentTarget.style.backgroundColor = '#FAF9FF';
                              e.currentTarget.style.borderColor = '#E8E0D5';
                              e.currentTarget.style.color = '#334155';
                              e.currentTarget.style.transform = 'translateY(0)';
                            }
                          }}
                        >
                          {tab.isLive && (
                            <span
                              className="vendor-overview-status-dot"
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: isActive ? '#34D399' : '#10B981',
                                display: 'inline-block',
                                boxShadow: '0 0 6px rgba(16, 185, 129, 0.6)',
                              }}
                            />
                          )}
                          {tab.isOffLive && (
                            <span
                              className="vendor-overview-status-dot"
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: isActive ? '#FCA5A5' : '#EF4444',
                                display: 'inline-block',
                                boxShadow: '0 0 6px rgba(239, 68, 68, 0.6)',
                              }}
                            />
                          )}
                          <IconComponent size={15} color={isActive ? '#FFFFFF' : '#5A232A'} />
                          <span className="vendor-overview-filter-label">{tab.label}</span>
                          <span
                            className="vendor-overview-filter-count"
                            style={{
                              fontSize: '11.5px',
                              fontWeight: 600,
                              padding: '2px 7px',
                              borderRadius: '10px',
                              backgroundColor: isActive ? 'rgba(255, 255, 255, 0.22)' : '#F8F4EE',
                              color: isActive ? '#FFFFFF' : '#5A232A',
                            }}
                          >
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Registered Service Categories & Subcategories Full-Length Screen Cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '22px', width: '100%' }}>
                  {dashboardOverviewTab === 'LIVE AT USER PORTAL' &&
                    !filteredVendors.some(
                      (v) =>
                        v.isLive !== false ||
                        (v.isLive !== false &&
                          Array.isArray(v.packages) &&
                          v.packages.some((p) => p.isLive === true))
                    ) ? (
                    /* EMPTY STATE FOR LIVE AT USER PORTAL TAB */
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '16px',
                        border: '1.5px dashed #A7F3D0',
                        padding: '40px 20px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          backgroundColor: '#ECFDF5',
                          color: '#059669',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Globe size={28} />
                      </div>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                        No Services Currently Live at User Portal
                      </h3>
                      <p style={{ fontSize: '13.5px', color: '#64748B', maxWidth: '440px', margin: 0, lineHeight: 1.5 }}>
                        None of your registered services or subservices are currently live. Switch to the <strong>ALL</strong> or <strong>REGISTERED SERVICE</strong> tab and click the green <strong>Live</strong> button on any service to make it visible on the User Portal.
                      </p>
                    </div>
                  ) : dashboardOverviewTab === 'OFF LIVE' &&
                    !filteredVendors.some(
                      (v) =>
                        v.isLive === false ||
                        (Array.isArray(v.packages) &&
                          v.packages.some((p) => p.isLive === false || v.isLive === false))
                    ) ? (
                    /* EMPTY STATE FOR OFF LIVE TAB */
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '16px',
                        border: '1.5px dashed #FECACA',
                        padding: '40px 20px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          backgroundColor: '#FEF2F2',
                          color: '#DC2626',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <EyeOff size={28} />
                      </div>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                        No Services Currently Off Live
                      </h3>
                      <p style={{ fontSize: '13.5px', color: '#64748B', maxWidth: '440px', margin: 0, lineHeight: 1.5 }}>
                        All your registered services and subservices are currently active and live at the User Portal. If you wish to hide any service or subservice from users, click its <strong>Off Live</strong> button.
                      </p>
                    </div>
                  ) : dashboardOverviewTab === 'REGISTERED SUBSERVICE' &&
                    !filteredVendors.some(
                      (v) => Array.isArray(v.packages) && v.packages.length > 0
                    ) ? (
                    /* EMPTY STATE FOR REGISTERED SUBSERVICE TAB */
                    <div
                      style={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '16px',
                        border: '1.5px dashed #E8E0D5',
                        padding: '40px 20px',
                        textAlign: 'center',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          backgroundColor: '#FAF6F0',
                          color: '#722F37',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <PackagePlus size={28} />
                      </div>
                      <h3 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                        No Registered Subservices Yet
                      </h3>
                      <p style={{ fontSize: '13.5px', color: '#64748B', maxWidth: '440px', margin: 0, lineHeight: 1.5 }}>
                        Create subservice packages (e.g. Silver Package, Premium Setup, Catering Add-ons) under your registered services to offer clear package choices to clients.
                      </p>
                      {myVendors.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleOpenAddSubServiceModal(myVendors[0].id)}
                          style={{
                            marginTop: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '10px 20px',
                            borderRadius: '10px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                            color: '#FFFFFF',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(114, 47, 55, 0.25)',
                          }}
                        >
                          <Plus size={16} />
                          <span>+ Add Subservice Package</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    /* STANDARD SERVICE / SUBSERVICE CARDS LIST */
                    filteredVendors.map((vendor) => {
                      const imagesList = Array.isArray(vendor.images) && vendor.images.length > 0 ? vendor.images : [vendor.coverImage];
                      const packagesList = Array.isArray(vendor.packages) ? vendor.packages : [];
                      const subcategoryImage =
                        (imagesList.length > 1 ? imagesList[1] : null) ||
                        vendor.coverImage ||
                        imagesList[0] ||
                        'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80';

                      const showPrimaryService =
                        dashboardOverviewTab === 'ALL' ||
                        dashboardOverviewTab === 'REGISTERED SERVICE' ||
                        (dashboardOverviewTab === 'LIVE AT USER PORTAL' && vendor.isLive !== false) ||
                        (dashboardOverviewTab === 'OFF LIVE' && vendor.isLive === false);

                      const showSubservices =
                        dashboardOverviewTab === 'ALL' ||
                        dashboardOverviewTab === 'REGISTERED SUBSERVICE' ||
                        (dashboardOverviewTab === 'LIVE AT USER PORTAL' && vendor.isLive !== false) ||
                        (dashboardOverviewTab === 'OFF LIVE' &&
                          (vendor.isLive === false ||
                            (Array.isArray(vendor.packages) &&
                              vendor.packages.some((p) => p.isLive === false))));

                      const displayedPackages =
                        dashboardOverviewTab === 'LIVE AT USER PORTAL'
                          ? packagesList.filter((pkg) => pkg.isLive === true && vendor.isLive !== false)
                          : dashboardOverviewTab === 'OFF LIVE'
                            ? packagesList.filter((pkg) => pkg.isLive === false || vendor.isLive === false)
                            : packagesList;

                      return (
                        <React.Fragment key={vendor.id}>
                          {/* 2A. Primary Registered Service Full-Length Card */}
                          {showPrimaryService && (
                            <div
                              onClick={() => {
                                setSelectedServiceId(vendor.id);
                                setDashboardViewMode('fullscreen');
                              }}
                              style={{
                                backgroundColor: '#FFFFFF',
                                border: '1.5px solid #F8F4EE',
                                borderRadius: '18px',
                                boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                                overflow: 'hidden',
                                display: 'flex',
                                flexDirection: 'column',
                                width: '100%',
                                cursor: 'pointer',
                                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                                position: 'relative',
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-3px)';
                                e.currentTarget.style.borderColor = '#D8C6A2';
                                e.currentTarget.style.boxShadow = '0 12px 30px -4px rgba(114, 47, 55, 0.16)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.borderColor = '#F8F4EE';
                                e.currentTarget.style.boxShadow = '0 4px 20px -2px rgba(114, 47, 55, 0.06)';
                              }}
                            >
                              {/* Card Content Header: Show Service Name Heading at upper of image */}
                              <div
                                className="vendor-service-card-header"
                                style={{
                                  padding: '16px 24px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  gap: '14px',
                                  flexWrap: 'wrap',
                                  borderBottom: '1px solid #F8F4EE',
                                }}
                              >
                                <div className="vendor-service-card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '160px' }}>
                                  <h3
                                    style={{
                                      fontSize: '18px',
                                      fontWeight: 600,
                                      color: '#252C35',
                                      margin: 0,
                                      lineHeight: 1.3,
                                    }}
                                  >
                                    {vendor.name}
                                  </h3>
                                </div>

                                {/* Live & Off Live Buttons */}
                                <div className="vendor-service-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                  {/* If active subscription exists, display plan & validity badge */}
                                  {vendor.subscriptionStatus === 'active' && vendor.subscriptionExpiresAt && (
                                    <button
                                      type="button"
                                      className="vendor-service-plan-pill"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/vendor-dashboard/subscription?vendorId=${vendor.id}`);
                                      }}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        backgroundColor: '#FAF6F0',
                                        color: '#722F37',
                                        border: '1.5px solid #E8E0D5',
                                        borderRadius: '8px',
                                        padding: '6px 12px',
                                        fontSize: '11.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                      }}
                                      title="Click to view subscription details or renew"
                                    >
                                      <Sparkles size={12} />
                                      <span>
                                        {(() => {
                                          const p = vendor.subscriptionPlan || '';
                                          const isYearly = p.startsWith('yearly') || p === 'yearly';
                                          const is6Months = p.startsWith('6months') || p === '6months';
                                          const prefix = isYearly ? 'Yearly' : is6Months ? '6 Months' : 'Monthly';
                                          if (p.includes('growth')) return `${prefix} Growth Plan`;
                                          if (p.includes('premium')) return `${prefix} Premium Plan`;
                                          if (p.includes('starter')) return `${prefix} Starter Plan`;
                                          return `${prefix} Plan`;
                                        })()}{' '}
                                        • Valid till{' '}
                                        {new Date(vendor.subscriptionExpiresAt).toLocaleDateString('en-IN', {
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric',
                                        })}
                                      </span>
                                    </button>
                                  )}

                                  {vendor.isLive !== false ? (
                                    <button
                                      type="button"
                                      className="vendor-service-toggle-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        router.push(`/vendor-dashboard/subscription?vendorId=${vendor.id}`);
                                      }}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        backgroundColor: '#10B981',
                                        color: '#FFFFFF',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '7px 16px',
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        boxShadow: '0 2px 8px rgba(16, 185, 129, 0.28)',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s ease',
                                        whiteSpace: 'nowrap',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#059669';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = '#10B981';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                      }}
                                      title="Your service is live at user dashboard. Click to view subscription details"
                                    >
                                      <span
                                        style={{
                                          width: '7px',
                                          height: '7px',
                                          borderRadius: '50%',
                                          backgroundColor: '#FFFFFF',
                                          display: 'inline-block',
                                        }}
                                      />
                                      <span>Live</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="vendor-service-toggle-btn"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const hasActiveSub =
                                          vendor.subscriptionStatus === 'active' &&
                                          vendor.subscriptionExpiresAt &&
                                          new Date(vendor.subscriptionExpiresAt).getTime() > Date.now();
                                        if (!hasActiveSub) {
                                          router.push(`/vendor-dashboard/subscription?vendorId=${vendor.id}`);
                                        } else {
                                          handleToggleServiceLive(vendor.id, true);
                                        }
                                      }}
                                      disabled={togglingLiveId === vendor.id}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '6px',
                                        backgroundColor: '#FAF6F0',
                                        color: '#722F37',
                                        border: '1.5px solid #E8E0D5',
                                        borderRadius: '8px',
                                        padding: '7px 16px',
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        cursor: togglingLiveId === vendor.id ? 'not-allowed' : 'pointer',
                                        transition: 'all 0.15s ease',
                                        whiteSpace: 'nowrap',
                                      }}
                                      onMouseEnter={(e) => {
                                        e.currentTarget.style.backgroundColor = '#722F37';
                                        e.currentTarget.style.color = '#FFFFFF';
                                        e.currentTarget.style.transform = 'translateY(-1px)';
                                      }}
                                      onMouseLeave={(e) => {
                                        e.currentTarget.style.backgroundColor = '#FAF6F0';
                                        e.currentTarget.style.color = '#722F37';
                                        e.currentTarget.style.transform = 'translateY(0)';
                                      }}
                                      title="Click to view subscription plans and publish live on user portal"
                                    >
                                      {togglingLiveId === vendor.id ? (
                                        <>
                                          <RefreshCw size={12} className="animate-spin" />
                                          <span>Publishing...</span>
                                        </>
                                      ) : (
                                        <>
                                          <span
                                            style={{
                                              width: '7px',
                                              height: '7px',
                                              borderRadius: '50%',
                                              backgroundColor: '#722F37',
                                              display: 'inline-block',
                                            }}
                                          />
                                          <span>Live</span>
                                        </>
                                      )}
                                    </button>
                                  )}

                                  {/* Off Live Button */}
                                  <button
                                    type="button"
                                    className="vendor-service-toggle-btn"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleToggleServiceLive(vendor.id, false);
                                    }}
                                    disabled={togglingLiveId === vendor.id}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      backgroundColor: vendor.isLive === false ? '#EF4444' : '#FEE2E2',
                                      color: vendor.isLive === false ? '#FFFFFF' : '#DC2626',
                                      border: vendor.isLive === false ? 'none' : '1.5px solid #FECACA',
                                      borderRadius: '8px',
                                      padding: '7px 16px',
                                      fontSize: '13px',
                                      fontWeight: 600,
                                      boxShadow: vendor.isLive === false ? '0 2px 8px rgba(239, 68, 68, 0.28)' : 'none',
                                      cursor: togglingLiveId === vendor.id ? 'not-allowed' : 'pointer',
                                      transition: 'all 0.15s ease',
                                      whiteSpace: 'nowrap',
                                    }}
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.backgroundColor = '#DC2626';
                                      e.currentTarget.style.color = '#FFFFFF';
                                      e.currentTarget.style.transform = 'translateY(-1px)';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.backgroundColor = vendor.isLive === false ? '#EF4444' : '#FEE2E2';
                                      e.currentTarget.style.color = vendor.isLive === false ? '#FFFFFF' : '#DC2626';
                                      e.currentTarget.style.transform = 'translateY(0)';
                                    }}
                                    title={vendor.isLive === false ? "Currently Off Live" : "Click to take this service off live from user portal"}
                                  >
                                    {togglingLiveId === vendor.id ? (
                                      <>
                                        <RefreshCw size={12} className="animate-spin" />
                                        <span>Updating...</span>
                                      </>
                                    ) : (
                                      <>
                                        <span
                                          style={{
                                            width: '7px',
                                            height: '7px',
                                            borderRadius: '50%',
                                            backgroundColor: vendor.isLive === false ? '#FFFFFF' : '#EF4444',
                                            display: 'inline-block',
                                          }}
                                        />
                                        <span>Off Live</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              </div>

                              {/* Image Banner with Generous Breadth / Height */}
                              <div
                                className="vendor-service-card-banner"
                                style={{
                                  position: 'relative',
                                  width: '100%',
                                  height: '320px',
                                  backgroundColor: '#FAF6F0',
                                  overflow: 'hidden',
                                }}
                              >
                                <img
                                  src={vendor.coverImage || imagesList[0] || 'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80'}
                                  alt={vendor.name}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    display: 'block',
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {/* 2B. Registered Subservices Full-Length Card (Exact Same Format as ALL tab) */}
                          {showSubservices &&
                            displayedPackages.map((pkg) => {
                              const pkgImage =
                                pkg.image ||
                                (pkg.images && pkg.images[0]) ||
                                (pkg.media && pkg.media[0]?.url) ||
                                vendor.coverImage ||
                                imagesList[0] ||
                                'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=800&q=80';
                              const isPkgLive = pkg.isLive === true && vendor.isLive !== false;

                              return (
                                <div
                                  key={pkg.id}
                                  onClick={() => {
                                    handleOpenEditSubServiceModal(vendor.id, pkg);
                                  }}
                                  style={{
                                    backgroundColor: '#FFFFFF',
                                    border: '1.5px solid #F8F4EE',
                                    borderRadius: '18px',
                                    boxShadow: '0 4px 20px -2px rgba(114, 47, 55, 0.06)',
                                    overflow: 'hidden',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    width: '100%',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                                    position: 'relative',
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.transform = 'translateY(-3px)';
                                    e.currentTarget.style.borderColor = '#D8C6A2';
                                    e.currentTarget.style.boxShadow = '0 12px 30px -4px rgba(114, 47, 55, 0.16)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)';
                                    e.currentTarget.style.borderColor = '#F8F4EE';
                                    e.currentTarget.style.boxShadow = '0 4px 20px -2px rgba(114, 47, 55, 0.06)';
                                  }}
                                >
                                  {/* Card Content Header: Show Subservice Name Heading, Edit Button & Subservice Live Button */}
                                  <div
                                    className="vendor-service-card-header"
                                    style={{
                                      padding: '16px 24px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      gap: '14px',
                                      flexWrap: 'wrap',
                                      borderBottom: '1px solid #F8F4EE',
                                    }}
                                  >
                                    <div className="vendor-service-card-title" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: '160px' }}>
                                      <h3
                                        style={{
                                          fontSize: '18px',
                                          fontWeight: 600,
                                          color: '#252C35',
                                          margin: 0,
                                          lineHeight: 1.3,
                                        }}
                                      >
                                        {pkg.name}
                                      </h3>
                                    </div>

                                    <div className="vendor-service-card-actions vendor-subservice-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      {/* Edit Subservice Button */}
                                      <button
                                        type="button"
                                        className="vendor-service-toggle-btn"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleOpenEditSubServiceModal(vendor.id, pkg);
                                        }}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          backgroundColor: '#FAF6F0',
                                          color: '#722F37',
                                          border: '1.5px solid #E8E0D5',
                                          borderRadius: '8px',
                                          padding: '7px 14px',
                                          fontSize: '13px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                          transition: 'all 0.15s ease',
                                          whiteSpace: 'nowrap',
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.backgroundColor = '#F8F4EE';
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.backgroundColor = '#FAF6F0';
                                        }}
                                        title="View and edit this subservice package"
                                      >
                                        <Edit3 size={13} />
                                        <span>Edit</span>
                                      </button>

                                      {/* Subservice Live Button */}
                                      {isPkgLive ? (
                                        <button
                                          type="button"
                                          className="vendor-service-toggle-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setLiveSuccessToast('your service is live at user dashboard');
                                            setTimeout(() => setLiveSuccessToast(null), 4000);
                                          }}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            backgroundColor: '#10B981',
                                            color: '#FFFFFF',
                                            border: 'none',
                                            borderRadius: '8px',
                                            padding: '7px 16px',
                                            fontSize: '13px',
                                            fontWeight: 600,
                                            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.28)',
                                            cursor: 'pointer',
                                            transition: 'all 0.15s ease',
                                            whiteSpace: 'nowrap',
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = '#059669';
                                            e.currentTarget.style.transform = 'translateY(-1px)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = '#10B981';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                          }}
                                          title="your service is live at user dashboard"
                                        >
                                          <span
                                            style={{
                                              width: '7px',
                                              height: '7px',
                                              borderRadius: '50%',
                                              backgroundColor: '#FFFFFF',
                                              display: 'inline-block',
                                            }}
                                          />
                                          <span>Live</span>
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          className="vendor-service-toggle-btn"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleSubServiceLive(vendor.id, pkg.id, true);
                                          }}
                                          disabled={togglingPkgId === pkg.id}
                                          style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '6px',
                                            backgroundColor: '#FAF6F0',
                                            color: '#722F37',
                                            border: '1.5px solid #E8E0D5',
                                            borderRadius: '8px',
                                            padding: '7px 16px',
                                            fontSize: '13px',
                                            fontWeight: 600,
                                            cursor: togglingPkgId === pkg.id ? 'not-allowed' : 'pointer',
                                            transition: 'all 0.15s ease',
                                            whiteSpace: 'nowrap',
                                          }}
                                          onMouseEnter={(e) => {
                                            e.currentTarget.style.backgroundColor = '#722F37';
                                            e.currentTarget.style.color = '#FFFFFF';
                                            e.currentTarget.style.transform = 'translateY(-1px)';
                                          }}
                                          onMouseLeave={(e) => {
                                            e.currentTarget.style.backgroundColor = '#FAF6F0';
                                            e.currentTarget.style.color = '#722F37';
                                            e.currentTarget.style.transform = 'translateY(0)';
                                          }}
                                          title="Click to publish this subservice live at user dashboard"
                                        >
                                          {togglingPkgId === pkg.id ? (
                                            <>
                                              <RefreshCw size={12} className="animate-spin" />
                                              <span>Publishing...</span>
                                            </>
                                          ) : (
                                            <>
                                              <span
                                                style={{
                                                  width: '7px',
                                                  height: '7px',
                                                  borderRadius: '50%',
                                                  backgroundColor: '#722F37',
                                                  display: 'inline-block',
                                                }}
                                              />
                                              <span>Live</span>
                                            </>
                                          )}
                                        </button>
                                      )}

                                      {/* Off Live Button */}
                                      <button
                                        type="button"
                                        className="vendor-service-toggle-btn"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleToggleSubServiceLive(vendor.id, pkg.id, false);
                                        }}
                                        disabled={togglingPkgId === pkg.id}
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '6px',
                                          backgroundColor: !isPkgLive ? '#EF4444' : '#FEE2E2',
                                          color: !isPkgLive ? '#FFFFFF' : '#DC2626',
                                          border: !isPkgLive ? 'none' : '1.5px solid #FECACA',
                                          borderRadius: '8px',
                                          padding: '7px 16px',
                                          fontSize: '13px',
                                          fontWeight: 600,
                                          boxShadow: !isPkgLive ? '0 2px 8px rgba(239, 68, 68, 0.28)' : 'none',
                                          cursor: togglingPkgId === pkg.id ? 'not-allowed' : 'pointer',
                                          transition: 'all 0.15s ease',
                                          whiteSpace: 'nowrap',
                                        }}
                                        onMouseEnter={(e) => {
                                          e.currentTarget.style.backgroundColor = '#DC2626';
                                          e.currentTarget.style.color = '#FFFFFF';
                                          e.currentTarget.style.transform = 'translateY(-1px)';
                                        }}
                                        onMouseLeave={(e) => {
                                          e.currentTarget.style.backgroundColor = !isPkgLive ? '#EF4444' : '#FEE2E2';
                                          e.currentTarget.style.color = !isPkgLive ? '#FFFFFF' : '#DC2626';
                                          e.currentTarget.style.transform = 'translateY(0)';
                                        }}
                                        title={!isPkgLive ? "Currently Off Live" : "Click to take this subservice off live from user portal"}
                                      >
                                        {togglingPkgId === pkg.id ? (
                                          <>
                                            <RefreshCw size={12} className="animate-spin" />
                                            <span>Updating...</span>
                                          </>
                                        ) : (
                                          <>
                                            <span
                                              style={{
                                                width: '7px',
                                                height: '7px',
                                                borderRadius: '50%',
                                                backgroundColor: !isPkgLive ? '#FFFFFF' : '#EF4444',
                                                display: 'inline-block',
                                              }}
                                            />
                                            <span>Off Live</span>
                                          </>
                                        )}
                                      </button>
                                    </div>
                                  </div>

                                  {/* Image Banner with Generous Breadth / Height */}
                                  <div
                                    className="vendor-service-card-banner"
                                    style={{
                                      position: 'relative',
                                      width: '100%',
                                      height: '320px',
                                      backgroundColor: '#FAF6F0',
                                      overflow: 'hidden',
                                    }}
                                  >
                                    <img
                                      src={pkgImage}
                                      alt={pkg.name}
                                      style={{
                                        width: '100%',
                                        height: '100%',
                                        objectFit: 'cover',
                                        display: 'block',
                                      }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                        </React.Fragment>
                      );
                    })
                  )}


                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================ */}
        {/* TAB 3: CUSTOMER CHAT & DIRECT INQUIRIES                      */}
        {/* ============================================================ */}
        {activeTab === 'chat' && (
          <VendorChatSection
            myVendors={myVendors}
            vendorUser={vendorUser}
            onUnreadCountChange={(count) => setVendorChatUnreadCount(count)}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 4: VISIT COUNT & VISITOR ANALYTICS                      */}
        {/* ============================================================ */}
        {activeTab === 'visits' && (
          <VendorVisitCountSection
            myVendors={myVendors}
            vendorUser={vendorUser}
            onNavigateToTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* ============================================================ */}
        {/* TAB: VENDOR NOTIFICATIONS & ALERTS SECTION                  */}
        {/* ============================================================ */}
        {activeTab === 'notifications' && (
          <VendorNotificationsSection
            vendorUser={vendorUser}
            myVendors={myVendors}
            onUnreadCountChange={(count) => setVendorNotifsUnreadCount(count)}
            onNavigateToTab={(tab) => {
              setActiveTab(tab);
            }}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 5: VENDOR MY PROFILE (IDENTICAL TO CUSTOMER PROFILE)      */}
        {/* ============================================================ */}
        {activeTab === 'profile' && (
          <VendorProfileSection
            vendorUser={vendorUser}
            onVendorUserUpdate={(updated) => setVendorUser(updated)}
            onLogout={handleVendorLogout}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 6: VENDOR SETTINGS (IDENTICAL TO CUSTOMER SETTINGS)       */}
        {/* ============================================================ */}
        {activeTab === 'settings' && (
          <VendorSettingsSection
            vendorUser={vendorUser}
            onVendorUserUpdate={(updated) => setVendorUser(updated)}
          />
        )}

        {/* ============================================================ */}
        {/* TAB 7: RAISE A TICKET                                        */}
        {/* ============================================================ */}
        {activeTab === 'raise-ticket' && (
          <VendorRaiseTicketSection
            vendorUser={vendorUser}
            myVendors={myVendors}
          />
        )}

        {/* ============================================================ */}
        {/* EDIT SERVICE & SUBSERVICES MODAL                             */}
        {/* ============================================================ */}
        {editingVendor && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px 20px',
              overflowY: 'auto',
            }}
            onClick={() => setEditingVendor(null)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '20px',
                width: '100%',
                maxWidth: '820px',
                maxHeight: '90vh',
                overflowY: 'auto',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
                border: '1px solid #F8F4EE',
                display: 'flex',
                flexDirection: 'column',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                style={{
                  position: 'sticky',
                  top: 0,
                  zIndex: 10,
                  backgroundColor: '#FFFFFF',
                  padding: '20px 24px',
                  borderBottom: '1px solid #F8F4EE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                    Edit Service & Subservices
                  </h2>
                  <p style={{ fontSize: '12.5px', color: '#64748B', margin: '3px 0 0' }}>
                    Updating listing: <strong>{editingVendor.name}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingVendor(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '4px',
                    borderRadius: '6px',
                    display: 'flex',
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              {/* Modal Body Form */}
              <form onSubmit={handleSaveEdit} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {editError && (
                  <div style={{ padding: '12px 16px', borderRadius: '8px', backgroundColor: '#FEE2E2', color: '#DC2626', fontSize: '13px', fontWeight: 600 }}>
                    {editError}
                  </div>
                )}

                {/* Basic Details Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Service / Business Name *
                    </label>
                    <input
                      type="text"
                      value={editServiceName}
                      onChange={(e) => setEditServiceName(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Primary Category *
                    </label>
                    <select
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                        outline: 'none',
                      }}
                    >
                      {dbCategories && dbCategories.length > 0 ? (
                        dbCategories.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Venues">Venues</option>
                          <option value="Photographers">Photographers</option>
                          <option value="Catering">Catering</option>
                          <option value="Decorators">Decorators</option>
                          <option value="DJ & Sound">DJ & Sound</option>
                          <option value="Makeup & Beauty">Makeup & Beauty</option>
                          <option value="Other Services">Other Services</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Subcategory / Specialization
                    </label>
                    <input
                      type="text"
                      value={editSubcategory}
                      onChange={(e) => setEditSubcategory(e.target.value)}
                      placeholder="e.g. Banquet Hall & Lawns"
                      list="edit-subcategories"
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                        outline: 'none',
                      }}
                    />
                    <datalist id="edit-subcategories">
                      {dbCategories
                        .find((c) => c.name.toLowerCase() === editCategory.toLowerCase() || c.id === editCategory)
                        ?.subcategories?.map((sub, idx) => (
                          <option key={idx} value={sub} />
                        ))}
                    </datalist>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Base City
                    </label>
                    <SearchableCitySelect
                      value={editCity}
                      onChange={(newCity) => setEditCity(newCity)}
                      dbCities={dbCities}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Area / Locality
                    </label>
                    <input
                      type="text"
                      value={editArea}
                      onChange={(e) => setEditArea(e.target.value)}
                      placeholder="e.g. Bandra West, Civil Lines"
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Starting Price (₹) & Unit
                    </label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="number"
                        value={editStartingPrice}
                        onChange={(e) => setEditStartingPrice(Number(e.target.value))}
                        style={{
                          width: '60%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          fontSize: '14px',
                          color: '#252C35',
                          outline: 'none',
                        }}
                      />
                      <input
                        type="text"
                        value={editPriceUnit}
                        onChange={(e) => setEditPriceUnit(e.target.value)}
                        placeholder="per event / day"
                        style={{
                          width: '40%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          fontSize: '14px',
                          color: '#252C35',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Google Map Location & Physical Verification Pinpoint */}
                <VendorLocationMapPicker
                  vendorId={editingVendor?.id}
                  city={editCity}
                  area={editArea}
                  pincode={editPincode}
                  latitude={editLatitude}
                  longitude={editLongitude}
                  googleMapsUrl={editGoogleMapsUrl}
                  mapAddress={editMapAddress}
                  onCityChange={(newCity) => setEditCity(newCity)}
                  onChange={(loc) => {
                    setEditLatitude(loc.latitude);
                    setEditLongitude(loc.longitude);
                    setEditGoogleMapsUrl(loc.googleMapsUrl);
                    setEditMapAddress(loc.mapAddress);
                  }}
                />

                {/* About */}
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                    About / Description
                  </label>
                  <textarea
                    value={editAbout}
                    onChange={(e) => setEditAbout(e.target.value)}
                    rows={3}
                    style={{
                      width: '100%',
                      backgroundColor: '#FAF9FF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      fontSize: '13.5px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Photos */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                        Service Photos ({editImages.length} / {editPlanLimits.maxPhotos} allowed for {editPlanLimits.label})
                      </label>
                      <span style={{ fontSize: '11.5px', color: '#64748B', display: 'block' }}>
                        Upload from device or paste image URLs. The first image is the cover photo.
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        ref={editFileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleEditFileUpload}
                      />
                      <button
                        type="button"
                        onClick={() => editFileInputRef.current?.click()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: '#F8F4EE',
                          color: '#5A232A',
                          border: '1px solid #E8E0D5',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Upload size={13} />
                        <span>Upload Photos</span>
                      </button>

                      <input
                        type="file"
                        multiple
                        accept="video/*"
                        ref={editVideoFileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleEditVideoUpload}
                      />
                      <button
                        type="button"
                        onClick={() => editVideoFileInputRef.current?.click()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: '#EFF6FF',
                          color: '#2563EB',
                          border: '1px solid #BFDBFE',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <Video size={13} />
                        <span>Upload Video</span>
                      </button>
                    </div>
                  </div>

                  {/* Thumbnail Previews: Photos & Videos */}
                  {(editImages.length > 0 || editVideos.length > 0) ? (
                    <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', padding: '6px 2px 10px' }}>
                      {editImages.map((img, idx) => (
                        <div
                          key={`edit-img-${idx}`}
                          style={{
                            position: 'relative',
                            width: '110px',
                            height: '80px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: idx === 0 ? '2px solid #722F37' : '1px solid #E8E0D5',
                            boxShadow: idx === 0 ? '0 0 10px rgba(114, 47, 55, 0.25)' : 'none',
                          }}
                        >
                          <img src={img} alt={`Photo ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          {idx === 0 && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '3px',
                                left: '3px',
                                backgroundColor: '#722F37',
                                color: '#FFFFFF',
                                fontSize: '9px',
                                fontWeight: 600,
                                padding: '1px 5px',
                                borderRadius: '4px',
                                letterSpacing: '0.03em',
                              }}
                            >
                              COVER
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                            title="Remove photo"
                            style={{
                              position: 'absolute',
                              top: '4px',
                              right: '4px',
                              backgroundColor: 'rgba(239, 68, 68, 0.9)',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '50%',
                              width: '20px',
                              height: '20px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}

                      {editVideos.map((vid, vIdx) => (
                        <div
                          key={`edit-vid-${vIdx}`}
                          style={{
                            position: 'relative',
                            width: '120px',
                            height: '80px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            flexShrink: 0,
                            border: '1.5px solid #BFDBFE',
                            backgroundColor: '#0F172A',
                          }}
                        >
                          <video src={vid} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          <span
                            style={{
                              position: 'absolute',
                              top: '4px',
                              left: '4px',
                              backgroundColor: 'rgba(37, 99, 235, 0.9)',
                              color: '#FFFFFF',
                              fontSize: '9px',
                              fontWeight: 600,
                              padding: '1px 5px',
                              borderRadius: '4px',
                              pointerEvents: 'none',
                            }}
                          >
                            VIDEO
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditVideos((prev) => prev.filter((_, i) => i !== vIdx))}
                            title="Remove video"
                            style={{
                              position: 'absolute',
                              top: '4px',
                              right: '4px',
                              backgroundColor: 'rgba(239, 68, 68, 0.9)',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '50%',
                              width: '20px',
                              height: '20px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              zIndex: 2,
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      onClick={() => editFileInputRef.current?.click()}
                      style={{
                        padding: '20px',
                        border: '1.5px dashed #E8E0D5',
                        borderRadius: '10px',
                        backgroundColor: '#FAF9FF',
                        textAlign: 'center',
                        cursor: 'pointer',
                        marginBottom: '8px',
                      }}
                    >
                      <ImageIcon size={24} color="#722F37" style={{ margin: '0 auto 6px' }} />
                      <p style={{ fontSize: '13px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                        No photos or videos added yet
                      </p>
                      <span style={{ fontSize: '11.5px', color: '#64748B' }}>
                        Click to upload photos or videos from your device or paste a URL below
                      </span>
                    </div>
                  )}

                  {/* Add photo URL input + Add Photo button */}
                  <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                    <input
                      type="text"
                      placeholder="Paste photo URL (or click Add Photo to upload from device)..."
                      value={editCustomImageUrl}
                      onChange={(e) => setEditCustomImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddEditPhoto();
                        }
                      }}
                      style={{
                        flex: 1,
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '9px 12px',
                        fontSize: '13px',
                        color: '#252C35',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      id="edit-modal-add-photo-btn"
                      onClick={handleAddEditPhoto}
                      style={{
                        backgroundColor: '#722F37',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '8px',
                        padding: '9px 18px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        boxShadow: '0 2px 8px rgba(114, 47, 55, 0.25)',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <PlusCircle size={15} />
                      <span>Add Photo</span>
                    </button>
                  </div>
                </div>

                {/* Contact Info */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Business Contact Email
                    </label>
                    <input
                      type="email"
                      value={editContactEmail}
                      onChange={(e) => setEditContactEmail(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                      Business Contact Phone
                    </label>
                    <input
                      type="text"
                      value={editContactPhone}
                      onChange={(e) => setEditContactPhone(e.target.value)}
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '10px 12px',
                        fontSize: '14px',
                        color: '#252C35',
                      }}
                    />
                  </div>
                </div>

                {/* Facilities & Amenities */}
                <div style={{ marginTop: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                      Facilities & Amenities
                    </label>
                    {editAmenities.length > 0 && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#722F37',
                          backgroundColor: '#FAF6F0',
                          padding: '2px 8px',
                          borderRadius: '10px',
                          border: '1px solid #E8E0D5',
                        }}
                      >
                        {editAmenities.length} added
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: '0 0 10px 0' }}>
                    Type and add facilities or highlights provided by this service.
                  </p>
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                    <input
                      type="text"
                      value={editAmenityInput}
                      onChange={(e) => setEditAmenityInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddEditAmenity();
                        }
                      }}
                      placeholder="Type a facility and press Enter (or click Add)..."
                      style={{
                        flex: 1,
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '8px',
                        padding: '8px 12px',
                        fontSize: '13px',
                        color: '#252C35',
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddEditAmenity}
                      disabled={!editAmenityInput.trim()}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        background: editAmenityInput.trim()
                          ? 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)'
                          : '#E2E8F0',
                        color: editAmenityInput.trim() ? '#FFFFFF' : '#94A3B8',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: editAmenityInput.trim() ? 'pointer' : 'not-allowed',
                      }}
                    >
                      <Plus size={14} />
                      <span>Add</span>
                    </button>
                  </div>
                  {editAmenities.length > 0 ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {editAmenities.map((amenity, idx) => (
                        <div
                          key={`edit-${amenity}-${idx}`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '16px',
                            backgroundColor: '#FAF6F0',
                            border: '1px solid #D8C6A2',
                            color: '#45181C',
                            fontSize: '12px',
                            fontWeight: 600,
                          }}
                        >
                          <span>{amenity}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveEditAmenity(idx)}
                            aria-label={`Remove ${amenity}`}
                            style={{
                              border: 'none',
                              background: '#F8F4EE',
                              color: '#5A232A',
                              width: '16px',
                              height: '16px',
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              padding: 0,
                            }}
                          >
                            <X size={10} strokeWidth={2.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div
                      style={{
                        padding: '10px',
                        borderRadius: '8px',
                        backgroundColor: '#FAF9FF',
                        border: '1px dashed #E8E0D5',
                        textAlign: 'center',
                        color: '#64748B',
                        fontSize: '12px',
                      }}
                    >
                      No facilities added yet.
                    </div>
                  )}
                </div>

                {/* Modal Footer Actions */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: '12px',
                    paddingTop: '16px',
                    borderTop: '1px solid #F8F4EE',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setEditingVendor(null)}
                    style={{
                      padding: '10px 20px',
                      borderRadius: '8px',
                      border: '1px solid #E8E0D5',
                      backgroundColor: '#FFFFFF',
                      color: '#64748B',
                      fontSize: '14px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingEdit}
                    style={{
                      padding: '10px 24px',
                      borderRadius: '8px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                      color: '#FFFFFF',
                      fontSize: '14px',
                      fontWeight: 600,
                      cursor: isSavingEdit ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      boxShadow: '0 4px 14px rgba(114, 47, 55, 0.3)',
                    }}
                  >
                    {isSavingEdit ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Saving Changes...</span>
                      </>
                    ) : (
                      <span>Save Changes</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* REGISTER SUBSERVICE MODAL (PRO-GRADE RESPONSIVE MODAL)        */}
        {/* ============================================================ */}
        {isSubServiceModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px 16px',
              overflowY: 'auto',
            }}
            onClick={() => setIsSubServiceModalOpen(false)}
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '24px',
                width: '100%',
                maxWidth: '740px',
                margin: 'auto',
                maxHeight: 'calc(100dvh - 48px)',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 25px 60px -15px rgba(30, 27, 75, 0.35), 0 0 0 1px rgba(114, 47, 55, 0.12)',
                overflow: 'hidden',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Pinned Header */}
              <div
                style={{
                  padding: '22px 28px',
                  background: 'linear-gradient(135deg, #FAF8FF 0%, #FAF6F0 100%)',
                  borderBottom: '1.5px solid #F8F4EE',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexShrink: 0,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '14px',
                      background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 6px 16px rgba(114, 47, 55, 0.3)',
                      flexShrink: 0,
                    }}
                  >
                    <PackagePlus size={24} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#252C35', margin: 0, letterSpacing: '-0.02em' }}>
                        {subServiceMode === 'edit' ? 'Edit Subservice Package' : 'Register Subservice'}
                      </h2>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
                          padding: '3px 8px',
                          borderRadius: '12px',
                          background: '#F8F4EE',
                          color: '#5A232A',
                          border: '1px solid #E8E0D5',
                        }}
                      >
                        {subServiceMode === 'edit' ? 'Edit Mode' : 'Package Tier'}
                      </span>
                    </div>
                    {subServiceMode === 'edit' && (
                      <p style={{ fontSize: '13px', color: '#64748B', margin: '4px 0 0', fontWeight: 500 }}>
                        {`View and update deliverables, pricing, and media for ${subServiceName || 'this subservice'}`}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSubServiceModalOpen(false)}
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    border: '1.5px solid #E2E8F0',
                    backgroundColor: '#FFFFFF',
                    color: '#64748B',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                    flexShrink: 0,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#FEE2E2';
                    e.currentTarget.style.color = '#EF4444';
                    e.currentTarget.style.borderColor = '#FECACA';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#FFFFFF';
                    e.currentTarget.style.color = '#64748B';
                    e.currentTarget.style.borderColor = '#E2E8F0';
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form with Scrollable Body and Pinned Footer */}
              <form
                onSubmit={handleSaveSubService}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  flex: 1,
                  minHeight: 0,
                  overflow: 'hidden',
                  margin: 0,
                }}
              >
                {/* Scrollable Form Body */}
                <div
                  style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '24px 28px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px',
                  }}
                >
                  {subServiceError && (
                    <div
                      style={{
                        padding: '12px 16px',
                        borderRadius: '12px',
                        backgroundColor: '#FEF2F2',
                        border: '1.5px solid #FCA5A5',
                        color: '#DC2626',
                        fontSize: '13px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <Info size={16} />
                      <span>{subServiceError}</span>
                    </div>
                  )}

                  {/* Primary Service Selector (if multiple services exist) */}
                  {myVendors.length > 1 && (
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                        Attach to Primary Service *
                      </label>
                      <select
                        value={subServiceVendorId}
                        onChange={(e) => setSubServiceVendorId(e.target.value)}
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '12px',
                          padding: '11px 14px',
                          fontSize: '14px',
                          fontWeight: 600,
                          color: '#252C35',
                          outline: 'none',
                        }}
                      >
                        {myVendors.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name} ({v.category} - {v.location?.city || 'India'})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* 2-Column Grid: Sub Service Name & Package Price */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                      gap: '16px',
                    }}
                  >
                    {/* Subservice Name */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                        Sub Service Name *
                      </label>
                      <input
                        type="text"
                        value={subServiceName}
                        onChange={(e) => setSubServiceName(e.target.value)}
                        placeholder="e.g. Royal Deluxe Banquet Hall / Drone Shoot"
                        required
                        style={{
                          width: '100%',
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '12px',
                          padding: '11px 14px',
                          fontSize: '14px',
                          fontWeight: 600,
                          color: '#252C35',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = '#722F37';
                          e.target.style.boxShadow = '0 0 0 3px rgba(114, 47, 55, 0.12)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#E8E0D5';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                    </div>

                    {/* Price with Rupee Symbol */}
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#252C35', marginBottom: '6px' }}>
                        Package Price (₹) *
                      </label>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <span
                          style={{
                            position: 'absolute',
                            left: '14px',
                            fontSize: '15px',
                            fontWeight: 600,
                            color: '#722F37',
                            pointerEvents: 'none',
                          }}
                        >
                          ₹
                        </span>
                        <input
                          type="number"
                          value={subServicePrice}
                          onChange={(e) => setSubServicePrice(e.target.value === '' ? '' : Number(e.target.value))}
                          placeholder="e.g. 25000"
                          required
                          min={0}
                          style={{
                            width: '100%',
                            backgroundColor: '#FAF9FF',
                            border: '1.5px solid #E8E0D5',
                            borderRadius: '12px',
                            padding: '11px 14px 11px 34px',
                            fontSize: '14px',
                            fontWeight: 700,
                            color: '#252C35',
                            outline: 'none',
                            transition: 'all 0.2s ease',
                          }}
                          onFocus={(e) => {
                            e.target.style.borderColor = '#722F37';
                            e.target.style.boxShadow = '0 0 0 3px rgba(114, 47, 55, 0.12)';
                          }}
                          onBlur={(e) => {
                            e.target.style.borderColor = '#E8E0D5';
                            e.target.style.boxShadow = 'none';
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                        Description & Inclusions Overview
                      </label>
                      <span style={{ fontSize: '11.5px', color: '#94A3B8' }}>Optional</span>
                    </div>
                    <textarea
                      value={subServiceDescription}
                      onChange={(e) => setSubServiceDescription(e.target.value)}
                      placeholder="Detail what is included in this sub service package (e.g. coverage hours, team size, equipment, special perks)..."
                      rows={3}
                      style={{
                        width: '100%',
                        backgroundColor: '#FAF9FF',
                        border: '1.5px solid #E8E0D5',
                        borderRadius: '12px',
                        padding: '11px 14px',
                        fontSize: '13.5px',
                        color: '#252C35',
                        outline: 'none',
                        resize: 'vertical',
                        lineHeight: 1.5,
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.target.style.borderColor = '#722F37';
                        e.target.style.boxShadow = '0 0 0 3px rgba(114, 47, 55, 0.12)';
                      }}
                      onBlur={(e) => {
                        e.target.style.borderColor = '#E8E0D5';
                        e.target.style.boxShadow = 'none';
                      }}
                    />
                  </div>

                  {/* Media Upload Area */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                        Service Photos & Videos (from Device)
                      </label>
                      <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                        {subServiceMedia.length > 0 ? `${subServiceMedia.length} file(s) attached` : 'Images & Video Clips'}
                      </span>
                    </div>

                    <input
                      type="file"
                      ref={subServiceFileInputRef}
                      multiple
                      accept="image/*,video/*"
                      onChange={handleSubServiceFileUpload}
                      style={{ display: 'none' }}
                    />

                    {/* Dropzone */}
                    <div
                      onClick={() => subServiceFileInputRef.current?.click()}
                      style={{
                        border: '2px dashed #D8C6A2',
                        borderRadius: '14px',
                        padding: '20px 16px',
                        backgroundColor: '#FAF9FF',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.borderColor = '#722F37';
                        e.currentTarget.style.backgroundColor = '#FAF6F0';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.borderColor = '#D8C6A2';
                        e.currentTarget.style.backgroundColor = '#FAF9FF';
                      }}
                    >
                      <div
                        style={{
                          width: '46px',
                          height: '46px',
                          borderRadius: '50%',
                          backgroundColor: '#F8F4EE',
                          color: '#722F37',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 8px rgba(114, 47, 55, 0.15)',
                        }}
                      >
                        <UploadCloud size={24} />
                      </div>
                      <div>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#722F37' }}>
                          + Add Service Photos / Videos from Device
                        </span>
                        <p style={{ fontSize: '12px', color: '#64748B', margin: '4px 0 0' }}>
                          Upload HD photos (JPG, PNG, WEBP) or promotional video clips (MP4, WebM)
                        </p>
                      </div>
                    </div>

                    {/* Previews Grid */}
                    {subServiceMedia.length > 0 && (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                          gap: '10px',
                          marginTop: '12px',
                        }}
                      >
                        {subServiceMedia.map((media, idx) => (
                          <div
                            key={idx}
                            style={{
                              position: 'relative',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1.5px solid #E8E0D5',
                              backgroundColor: '#0F172A',
                              height: '82px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
                            }}
                          >
                            {media.type === 'image' ? (
                              <img
                                src={media.url}
                                alt={media.name}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  color: '#FFFFFF',
                                  backgroundColor: '#252C35',
                                  padding: '4px',
                                }}
                              >
                                <Video size={22} color="#D8C6A2" />
                                <span
                                  style={{
                                    fontSize: '10px',
                                    color: '#E8E0D5',
                                    marginTop: '4px',
                                    textAlign: 'center',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                    maxWidth: '85px',
                                  }}
                                >
                                  {media.name}
                                </span>
                              </div>
                            )}

                            <span
                              style={{
                                position: 'absolute',
                                bottom: '4px',
                                left: '4px',
                                backgroundColor: 'rgba(0, 0, 0, 0.72)',
                                color: '#FFFFFF',
                                fontSize: '9px',
                                fontWeight: 600,
                                padding: '2px 6px',
                                borderRadius: '4px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                              }}
                            >
                              {media.type}
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSubServiceMedia((prev) => prev.filter((_, i) => i !== idx));
                              }}
                              title="Remove file"
                              style={{
                                position: 'absolute',
                                top: '4px',
                                right: '4px',
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                backgroundColor: 'rgba(239, 68, 68, 0.95)',
                                color: '#FFFFFF',
                                border: 'none',
                                display: 'flex',
                                alignItems: 'center',
                                justifySelf: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                padding: 0,
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
                              }}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Key Inclusions & Features */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                        Key Inclusions & Features ({subServiceFeatures.length} added)
                      </label>
                    </div>

                    {/* Chips Display */}
                    {subServiceFeatures.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                        {subServiceFeatures.map((feat, idx) => (
                          <span
                            key={idx}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              backgroundColor: '#FAF6F0',
                              color: '#5A232A',
                              border: '1.5px solid #E8E0D5',
                              borderRadius: '20px',
                              padding: '5px 12px',
                              fontSize: '12.5px',
                              fontWeight: 700,
                              boxShadow: '0 1px 3px rgba(90, 35, 42, 0.08)',
                            }}
                          >
                            <span>✓ {feat}</span>
                            <button
                              type="button"
                              onClick={() => setSubServiceFeatures((prev) => prev.filter((_, i) => i !== idx))}
                              style={{
                                background: 'transparent',
                                border: 'none',
                                color: '#8D3A44',
                                cursor: 'pointer',
                                padding: '1px',
                                display: 'flex',
                                alignItems: 'center',
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.color = '#EF4444')}
                              onMouseLeave={(e) => (e.currentTarget.style.color = '#8D3A44')}
                            >
                              <X size={13} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Add inclusion input */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="Add an inclusion (e.g. 4K Drone Coverage, Dedicated Coordinator)..."
                        value={newSubFeatureInput}
                        onChange={(e) => setNewSubFeatureInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSubFeature();
                          }
                        }}
                        style={{
                          flex: 1,
                          backgroundColor: '#FAF9FF',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '10px',
                          padding: '10px 14px',
                          fontSize: '13px',
                          color: '#252C35',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        }}
                        onFocus={(e) => {
                          e.target.style.borderColor = '#722F37';
                          e.target.style.boxShadow = '0 0 0 3px rgba(114, 47, 55, 0.12)';
                        }}
                        onBlur={(e) => {
                          e.target.style.borderColor = '#E8E0D5';
                          e.target.style.boxShadow = 'none';
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleAddSubFeature}
                        style={{
                          backgroundColor: '#F8F4EE',
                          color: '#5A232A',
                          border: '1.5px solid #E8E0D5',
                          borderRadius: '10px',
                          padding: '10px 16px',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#E8E0D5';
                          e.currentTarget.style.color = '#5A232A';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = '#F8F4EE';
                          e.currentTarget.style.color = '#5A232A';
                        }}
                      >
                        <Plus size={15} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>



                {/* Pinned Footer Actions */}
                <div
                  style={{
                    padding: '16px 28px',
                    backgroundColor: '#FAF9FF',
                    borderTop: '1.5px solid #F8F4EE',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    flexShrink: 0,
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {subServiceMode === 'edit' && subServiceEditingPkgId && (
                      <button
                        type="button"
                        onClick={async () => {
                          await handleDeleteSubService(subServiceVendorId, subServiceEditingPkgId, subServiceName);
                          setIsSubServiceModalOpen(false);
                        }}
                        style={{
                          padding: '10px 18px',
                          borderRadius: '12px',
                          border: '1.5px solid #FECACA',
                          backgroundColor: '#FEF2F2',
                          color: '#DC2626',
                          fontSize: '13.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FEE2E2')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FEF2F2')}
                      >
                        <Trash2 size={15} />
                        <span>Delete</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsSubServiceModalOpen(false)}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '12px',
                        border: '1.5px solid #E2E8F0',
                        backgroundColor: '#FFFFFF',
                        color: '#475569',
                        fontSize: '13.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingSubService}
                      style={{
                        padding: '10px 24px',
                        borderRadius: '12px',
                        border: 'none',
                        background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                        color: '#FFFFFF',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        cursor: isSavingSubService ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        boxShadow: '0 4px 14px rgba(114, 47, 55, 0.35)',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {isSavingSubService ? (
                        <>
                          <RefreshCw size={15} className="animate-spin" />
                          <span>{subServiceMode === 'edit' ? 'Saving Changes...' : 'Registering Subservice...'}</span>
                        </>
                      ) : (
                        <>
                          <PackagePlus size={16} />
                          <span>{subServiceMode === 'edit' ? 'Save Changes' : 'Register Subservice'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {subscriptionModalVendor && (
          <VendorSubscriptionModal
            vendor={subscriptionModalVendor}
            isOpen={Boolean(subscriptionModalVendor)}
            onClose={() => setSubscriptionModalVendor(null)}
            onSuccess={(updatedVendor) => {
              setVendorsList((prev) =>
                prev.map((v) =>
                  v.id === updatedVendor.id ? { ...v, ...updatedVendor, isLive: true } : v
                )
              );
              setLiveSuccessToast(
                `🎉 "${updatedVendor.name}" is now LIVE on PlanZoo customer portal till ${updatedVendor.subscriptionExpiresAt
                  ? new Date(updatedVendor.subscriptionExpiresAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                  : 'the end of your subscription'
                }!`
              );
              setTimeout(() => setLiveSuccessToast(null), 6000);
            }}
          />
        )}
      </main>
    </div>
  );
}