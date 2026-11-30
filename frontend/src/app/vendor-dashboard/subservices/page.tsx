'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Layers,
  ArrowLeft,
  PlusCircle,
  ExternalLink,
  Trash2,
  Edit3,
  Eye,
  Check,
  Video,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  UploadCloud,
} from 'lucide-react';
import { api } from '@/lib/api';
import { SubscriptionPlan, Vendor, VendorPackage } from '@/lib/types';
import { derivePlanLimits } from '@/lib/subscriptionPlans';
import { safeSetLocalStorage } from '@/lib/safe-browser';
import {
  shouldVendorLogoutDueToCustomer,
  isSameContact,
  clearVendorSession,
} from '@/lib/auth-sync';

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

export default function VendorSubservicesPage() {
  const router = useRouter();

  const [vendorsList, setVendorsList] = useState<Vendor[]>([]);
  const [dbSubscriptionPlans, setDbSubscriptionPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [vendorUser, setVendorUser] = useState<any>(null);
  const [myVendorIds, setMyVendorIds] = useState<string[]>([]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [targetVendorId, setTargetVendorId] = useState('');
  const [editingPackageId, setEditingPackageId] = useState('');

  // Form Fields
  const [subServiceName, setSubServiceName] = useState('');
  const [subServicePrice, setSubServicePrice] = useState<number>(15000);
  const [subServiceDescription, setSubServiceDescription] = useState('');
  const [subServiceFeatures, setSubServiceFeatures] = useState<string[]>([
    'Dedicated Event Coordinator',
    'Customized Deliverables Checklist',
    'On-site Execution & Setup',
  ]);
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [subServiceMedia, setSubServiceMedia] = useState<Array<{ type: 'image' | 'video'; url: string; name: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Load Vendor User and Data with database existence verification
  useEffect(() => {
    let isMounted = true;

    const verifyVendor = async () => {
      if (typeof window === 'undefined') return;

      const stored = localStorage.getItem('planzoo_vendor_user');
      let parsed: any = null;
      if (stored) {
        try {
          parsed = JSON.parse(stored);
        } catch {}
      }

      const vendorToken = localStorage.getItem('planzoo_vendor_token') || localStorage.getItem('planzo_vendor_token');
      if (!parsed || !parsed.id || !vendorToken || !vendorToken.includes('.')) {
        // No authenticated vendor session -> redirect to vendor login
        clearVendorSession();
        router.push('/vendor/login');
        return;
      }

      // Mutual exclusion check: If current customer session is active for the same person
      if (shouldVendorLogoutDueToCustomer(parsed)) {
        console.warn(`[PlanZoo Auth] Vendor session ${parsed.name} invalidated because customer session with same contact is active.`);
        clearVendorSession();
        if (isMounted) setVendorUser(null);
        router.push('/vendor/login?error=switched_to_customer');
        return;
      }

      // Strictly verify vendor existence in MySQL database
      try {
        const liveVendor = await api.getUserProfile(parsed.id);
        if (!liveVendor || !liveVendor.id) {
          // Account was deleted from database
          console.warn(`Vendor ${parsed.id} not found in database. Invaliding session.`);
          clearVendorSession();
          if (isMounted) setVendorUser(null);
          router.push('/vendor/login?error=account_deleted');
          return;
        }

        // Mutual exclusion check on database profile
        if (shouldVendorLogoutDueToCustomer(liveVendor)) {
          console.warn(`[PlanZoo Auth] Vendor ${liveVendor.name} active on Customer Portal with same contact. Automatically logging out.`);
          clearVendorSession();
          if (isMounted) setVendorUser(null);
          router.push('/vendor/login?error=switched_to_customer');
          return;
        }

        parsed = liveVendor;
        safeSetLocalStorage('planzoo_vendor_user', JSON.stringify(liveVendor));
      } catch (err) {
        clearVendorSession();
        if (isMounted) setVendorUser(null);
        router.push('/vendor/login?error=account_deleted');
        return;
      }

      if (!isMounted) return;

      setVendorUser(parsed);

      // Load registered vendor IDs for this vendor account
      const allLoadedIds = new Set<string>();
      const userKey = `planzoo_my_vendor_ids_${parsed.id || 'default'}`;
      const userStored = localStorage.getItem(userKey);
      if (userStored) {
        try {
          (JSON.parse(userStored) as string[]).forEach((id) => allLoadedIds.add(id));
        } catch {}
      }
      setMyVendorIds(Array.from(allLoadedIds));

      await loadData();
    };

    verifyVendor();

    // Cross-tab and real-time portal switch listeners
    const handlePortalSwitch = (e: any) => {
      const detail = e?.detail;
      if (detail?.portal === 'customer') {
        const stored = localStorage.getItem('planzoo_vendor_user');
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (isSameContact(parsed, detail.user)) {
              clearVendorSession();
              setVendorUser(null);
              router.push('/vendor/login?error=switched_to_customer');
            }
          } catch {}
        }
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'planzoo_portal_switch_event' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          if (data.portal === 'customer') {
            const stored = localStorage.getItem('planzoo_vendor_user');
            if (stored) {
              const parsed = JSON.parse(stored);
              if (isSameContact(parsed, data)) {
                clearVendorSession();
                setVendorUser(null);
                router.push('/vendor/login?error=switched_to_customer');
              }
            }
          }
        } catch {}
      }
    };

    window.addEventListener('planzoo_portal_switch', handlePortalSwitch);
    window.addEventListener('planzoo_vendor_auth_changed', verifyVendor);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      isMounted = false;
      window.removeEventListener('planzoo_portal_switch', handlePortalSwitch);
      window.removeEventListener('planzoo_vendor_auth_changed', verifyVendor);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [router]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [list, plans] = await Promise.all([
        api.getVendors().catch(() => []),
        api.getSubscriptionPlans().catch(() => []),
      ]);
      setVendorsList(list);
      if (Array.isArray(plans) && plans.length > 0) {
        setDbSubscriptionPlans(plans);
      }
    } catch (err) {
      console.error('Failed to load vendors:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Toast auto-dismiss
  useEffect(() => {
    if (successToast) {
      const timer = setTimeout(() => setSuccessToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [successToast]);

  // Registered services belonging strictly to this vendor account
  const myVendors = useMemo(() => {
    if (!vendorUser && myVendorIds.length === 0) {
      return [];
    }

    const matched = vendorsList.filter((v) => {
      // 1. Matches tracked registered IDs for this vendor account
      if (myVendorIds.includes(v.id)) return true;

      // 2. Matches business owner name (strictly matches registered owner)
      const vOwner = ((v.businessOwner || (v as any).business_owner || '') as string).trim().toLowerCase();
      const uName = (vendorUser?.name || '').trim().toLowerCase();
      if (vOwner && uName) {
        if (vOwner === uName) return true;
        const cleanVOwner = vOwner.replace(/[^a-z0-9]/g, '');
        const cleanUName = uName.replace(/[^a-z0-9]/g, '');
        if (cleanVOwner && cleanUName && cleanVOwner === cleanUName) return true;
        // Transliteration equivalence: e.g. "singhaniya" <-> "singhania"
        const normVOwner = cleanVOwner.replace(/iya/g, 'ia').replace(/ya/g, 'ia');
        const normUName = cleanUName.replace(/iya/g, 'ia').replace(/ya/g, 'ia');
        if (normVOwner && normUName && normVOwner === normUName) return true;
      }

      // 3. Matches vendor user email (strictly case-insensitive)
      if (vendorUser?.email && v.contactEmail) {
        const uEmail = vendorUser.email.toLowerCase().trim();
        const vEmail = v.contactEmail.toLowerCase().trim();
        if (uEmail === vEmail) return true;
        const uEmailPrefix = uEmail.split('@')[0].split('.')[0];
        const vEmailPrefix = vEmail.split('@')[0].split('.')[0];
        if (uEmailPrefix && vEmailPrefix && uEmailPrefix.length >= 5 && uEmailPrefix === vEmailPrefix) return true;
      }

      // 4. Matches vendor registered businessName
      if (
        vendorUser?.preferences?.businessName &&
        v.name &&
        v.name.toLowerCase().trim() === vendorUser.preferences.businessName.toLowerCase().trim()
      ) return true;

      // 5. Matches vendor user phone (only if non-empty valid 10-digit number matches)
      if (vendorUser?.phone && v.contactPhone) {
        const uPhoneDigits = vendorUser.phone.replace(/\D/g, '');
        const vPhoneDigits = v.contactPhone.replace(/\D/g, '');
        if (
          uPhoneDigits.length >= 10 &&
          vPhoneDigits.length >= 10 &&
          uPhoneDigits.slice(-10) === vPhoneDigits.slice(-10)
        ) {
          return true;
        }
      }

      return false;
    });

    // ONLY return services registered by this vendor - NEVER leak other vendors' services
    return matched;
  }, [vendorsList, myVendorIds, vendorUser]);

  // Total packages count
  const totalPackagesCount = useMemo(() => {
    return myVendors.reduce((acc, v) => acc + (Array.isArray(v.packages) ? v.packages.length : 0), 0);
  }, [myVendors]);

  // Subscription Plan Rules Enforcement
  // Starter: 1 service/package, up to 5 photos
  // Growth: up to 3 services/packages, up to 15 photos
  // Premium: up to 10 services/packages, up to 30 photos
  const activeSubscriptionVendor = useMemo(() => {
    return myVendors.find(
      (v) =>
        v.subscriptionStatus === 'active' &&
        v.subscriptionExpiresAt &&
        new Date(v.subscriptionExpiresAt).getTime() > Date.now()
    );
  }, [myVendors]);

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

  // Open Modal to Add Sub Service
  const handleOpenAddModal = (vendorId?: string) => {
    const target = vendorId || (myVendors[0] ? myVendors[0].id : '');
    const targetVendor = myVendors.find((v) => v.id === target);
    const existingCount = Array.isArray(targetVendor?.packages) ? targetVendor.packages.length : 0;
    if (existingCount >= activePlanLimits.maxSubServices) {
      alert(
        `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service(s) for "${targetVendor?.name || 'this service'}". Please upgrade your subscription plan to Growth or Premium to add more.`
      );
      return;
    }
    setTargetVendorId(target);
    setModalMode('add');
    setEditingPackageId('');
    setSubServiceName('');
    setSubServicePrice(15000);
    setSubServiceDescription('');
    setSubServiceFeatures([
      'Dedicated Event Coordinator',
      'Customized Deliverables Checklist',
      'On-site Execution & Setup',
    ]);
    setSubServiceMedia([]);
    setFormError(null);
    setIsModalOpen(true);
  };

  // Open Modal to Edit Existing Sub Service
  const handleOpenEditModal = (vendorId: string, pkg: VendorPackage) => {
    setTargetVendorId(vendorId);
    setModalMode('edit');
    setEditingPackageId(pkg.id);
    setSubServiceName(pkg.name || '');
    setSubServicePrice(pkg.price || 10000);
    setSubServiceDescription(pkg.description || '');
    setSubServiceFeatures(Array.isArray(pkg.features) && pkg.features.length > 0 ? [...pkg.features] : ['Standard Package Inclusions']);

    const mediaList: Array<{ type: 'image' | 'video'; url: string; name: string }> = [];
    if (Array.isArray(pkg.media) && pkg.media.length > 0) {
      pkg.media.forEach((m) => {
        if (m && m.url) mediaList.push({ type: m.type || 'image', url: m.url, name: m.name || pkg.name || 'Media' });
      });
    } else {
      if (Array.isArray(pkg.images)) {
        pkg.images.forEach((url) => {
          if (url) mediaList.push({ type: 'image', url, name: pkg.name });
        });
      }
      if (pkg.video) {
        mediaList.push({ type: 'video', url: pkg.video, name: `${pkg.name} Video` });
      }
    }
    setSubServiceMedia(mediaList);
    setFormError(null);
    setIsModalOpen(true);
  };

  // File Upload Handler (Canvas compression for images)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const currentImages = subServiceMedia.filter((m) => m.type === 'image');
    const remainingPhotos = Math.max(0, activePlanLimits.maxPhotos - currentImages.length);
    if (remainingPhotos <= 0) {
      setFormError(
        `Photo limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxPhotos} photos. Please upgrade your subscription plan to upload more photos.`
      );
      if (e.target) e.target.value = '';
      return;
    }

    Array.from(files).forEach((file) => {
      const isVideo = file.type.startsWith('video');

      if (isVideo && file.size > 50 * 1024 * 1024) {
        setFormError(`Video file "${file.name}" is too large (max 50MB). Please select a smaller video.`);
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const rawResult = event.target?.result as string;
        if (!rawResult) return;

        if (!isVideo) {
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
              const compressedUrl = canvas.toDataURL('image/jpeg', 0.82);
              setSubServiceMedia((prev) => {
                const imgCount = prev.filter((m) => m.type === 'image').length;
                if (imgCount >= activePlanLimits.maxPhotos) return prev;
                return [...prev, { type: 'image', url: compressedUrl, name: file.name }];
              });
            } else {
              setSubServiceMedia((prev) => {
                const imgCount = prev.filter((m) => m.type === 'image').length;
                if (imgCount >= activePlanLimits.maxPhotos) return prev;
                return [...prev, { type: 'image', url: rawResult, name: file.name }];
              });
            }
          };
          img.src = rawResult;
        } else {
          setSubServiceMedia((prev) => [
            ...prev,
            { type: 'video', url: rawResult, name: file.name },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  // Save (Add or Edit) Sub Service
  const handleSaveSubService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetVendorId) {
      setFormError('Please select a service for this subservice.');
      return;
    }
    if (!subServiceName.trim()) {
      setFormError('Please enter a subservice package title.');
      return;
    }

    const targetVendor = vendorsList.find((v) => v.id === targetVendorId);
    if (!targetVendor) {
      setFormError('Target service not found.');
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      const existingPackages = Array.isArray(targetVendor.packages) ? [...targetVendor.packages] : [];
      if (modalMode === 'add' && existingPackages.length >= activePlanLimits.maxSubServices) {
        setFormError(
          `Sub-service limit reached! Under your ${activePlanLimits.label}, you are allowed a maximum of ${activePlanLimits.maxSubServices} sub-service listing(s) for "${targetVendor.name}". Please upgrade your subscription plan to add more.`
        );
        setIsSaving(false);
        return;
      }
      const imagesOnly = subServiceMedia.filter((m) => m.type === 'image').map((m) => m.url);
      const videoItem = subServiceMedia.find((m) => m.type === 'video');

      const packageData: VendorPackage = {
        id: modalMode === 'edit' && editingPackageId ? editingPackageId : `pkg-${Date.now()}`,
        name: subServiceName.trim(),
        price: Number(subServicePrice) || 10000,
        description:
          subServiceDescription.trim() ||
          'Tailored subservice package tier with verified quality and guaranteed client satisfaction.',
        popular: false,
        features: subServiceFeatures.filter((f) => f.trim().length > 0),
        image: imagesOnly[0] || (subServiceMedia[0] ? subServiceMedia[0].url : undefined),
        images: imagesOnly,
        video: videoItem ? videoItem.url : '',
        media: subServiceMedia,
      };

      let updatedPackages: VendorPackage[] = [];
      if (modalMode === 'add') {
        updatedPackages = [...existingPackages, packageData].slice(0, activePlanLimits.maxSubServices);
      } else {
        updatedPackages = existingPackages.map((p) => (p.id === editingPackageId ? packageData : p));
      }

      await api.updateVendor(targetVendorId, {
        packages: updatedPackages,
        services: updatedPackages.map((p) => p.name),
      });

      // Update state locally
      setVendorsList((prev) =>
        prev.map((v) =>
          v.id === targetVendorId
            ? {
                ...v,
                packages: updatedPackages,
                services: updatedPackages.map((p) => p.name),
              }
            : v
        )
      );

      setIsModalOpen(false);
      setSuccessToast(
        modalMode === 'add'
          ? `Subservice package "${packageData.name}" successfully added to ${targetVendor.name}!`
          : `Subservice package "${packageData.name}" successfully updated!`
      );
    } catch (err: any) {
      console.error('Error saving subservice:', err);
      setFormError(err.message || 'Failed to save subservice package.');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Sub Service
  const handleDeleteSubService = async (vendorId: string, pkgId: string, pkgName: string) => {
    if (confirm(`Are you sure you want to remove the subservice package "${pkgName}"?`)) {
      const targetVendor = vendorsList.find((v) => v.id === vendorId);
      if (!targetVendor) return;

      const existingPackages = Array.isArray(targetVendor.packages) ? targetVendor.packages : [];
      const updatedPackages = existingPackages.filter((p) => p.id !== pkgId);

      try {
        await api.updateVendor(vendorId, {
          packages: updatedPackages,
          services: updatedPackages.map((p) => p.name),
        });

        setVendorsList((prev) =>
          prev.map((v) =>
            v.id === vendorId
              ? {
                  ...v,
                  packages: updatedPackages,
                  services: updatedPackages.map((p) => p.name),
                }
              : v
          )
        );

        setSuccessToast(`Subservice package "${pkgName}" has been removed.`);
      } catch (err: any) {
        console.error('Delete subservice error:', err);
        alert(err.message || 'Failed to delete subservice package.');
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#FAF6F0',
        color: '#252C35',
        fontFamily: 'var(--font-sans)',
        position: 'relative',
        overflowX: 'hidden',
        paddingBottom: '80px',
      }}
    >
      {/* Background Ambient Glows */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: '15%',
          width: '550px',
          height: '350px',
          background: 'radial-gradient(circle, rgba(167, 139, 250, 0.2) 0%, rgba(248, 247, 255, 0) 70%)',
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
          background: 'radial-gradient(circle, rgba(254, 243, 199, 0.3) 0%, rgba(248, 247, 255, 0) 70%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* SUCCESS TOAST NOTIFICATION */}
      {successToast && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: '#10B981',
            color: '#FFFFFF',
            padding: '14px 20px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(16, 185, 129, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13.5px',
            fontWeight: 700,
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <CheckCircle2 size={18} />
          <span>{successToast}</span>
          <button
            type="button"
            onClick={() => setSuccessToast(null)}
            style={{
              background: 'none',
              border: 'none',
              color: '#FFFFFF',
              cursor: 'pointer',
              marginLeft: '8px',
              padding: 0,
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* TOP NAVIGATION BAR */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 40,
          backgroundColor: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #F8F4EE',
          padding: '14px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <Link
            href="/vendor-dashboard"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#F8F4EE',
              color: '#5A232A',
              border: '1px solid #E8E0D5',
              padding: '8px 16px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 600,
              textDecoration: 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <ArrowLeft size={16} />
            <span>Back to Vendor Dashboard</span>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                backgroundColor: '#FEF3C7',
                color: '#D97706',
                border: '1px solid #FDE68A',
                padding: '4px 10px',
                borderRadius: '6px',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
              }}
            >
              <Layers size={13} />
              Subservice Packages
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
              color: '#FFFFFF',
              border: 'none',
              padding: '9px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
            }}
          >
            <PlusCircle size={16} />
            <span>+ Add Sub Service</span>
          </button>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main style={{ maxWidth: '1280px', margin: '0 auto', padding: '32px 24px', position: 'relative' }}>
        {/* LOADING STATE */}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', color: '#64748B' }}>
            <RefreshCw size={28} className="animate-spin" color="#722F37" style={{ margin: '0 auto 14px' }} />
            <span style={{ fontSize: '14px', fontWeight: 600 }}>Loading subcategory packages...</span>
          </div>
        ) : totalPackagesCount === 0 ? (
          /* EMPTY STATE */
          <div
            style={{
              textAlign: 'center',
              padding: '60px 24px',
              backgroundColor: '#FFFFFF',
              borderRadius: '20px',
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
              <Layers size={30} />
            </div>
            <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', marginBottom: '8px' }}>
              No Subservice Packages Configured Yet
            </h3>
            <p style={{ fontSize: '13.5px', color: '#64748B', lineHeight: 1.5, marginBottom: '20px' }}>
              Create custom packages with pricing and deliverables to offer tiered options to your clients.
            </p>
            <button
              type="button"
              onClick={() => handleOpenAddModal()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                color: '#FFFFFF',
                border: 'none',
                padding: '10px 22px',
                borderRadius: '10px',
                fontSize: '13.5px',
                fontWeight: 600,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
              }}
            >
              <PlusCircle size={16} />
              <span>+ Add Sub Service</span>
            </button>
          </div>
        ) : (
          /* DIRECT CLEAN SUBSERVICE PACKAGES GRID */
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '24px' }}>
            {myVendors.flatMap((vendor) => {
              const packagesList = Array.isArray(vendor.packages) ? vendor.packages : [];

              return packagesList.map((pkg, pIdx) => {
                const pkgMediaList = Array.isArray(pkg.media) && pkg.media.length > 0 ? pkg.media : [];
                const pkgImagesList = Array.isArray(pkg.images) ? pkg.images : [];
                const coverMedia =
                  pkgMediaList[0]?.url ||
                  pkgImagesList[0] ||
                  pkg.image ||
                  vendor.coverImage ||
                  'https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=600&q=80';

                const targetPublicScreenUrl = `/vendors/${vendor.id}/sub-services/${pkg.id || encodeURIComponent(pkg.name)}`;

                return (
                  <div
                    key={`${vendor.id}-${pkg.id || pIdx}`}
                    onClick={() => router.push(`/vendor-dashboard/subservices/edit?vendorId=${vendor.id}&pkgId=${pkg.id}`)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      border: '1.5px solid #F8F4EE',
                      borderRadius: '18px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 4px 16px -2px rgba(114, 47, 55, 0.05)',
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#D8C6A2';
                      e.currentTarget.style.boxShadow = '0 8px 24px -2px rgba(114, 47, 55, 0.12)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#F8F4EE';
                      e.currentTarget.style.boxShadow = '0 4px 16px -2px rgba(114, 47, 55, 0.05)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                    title="Click to edit content, description, deliverables, or delete this subservice"
                  >
                    {/* Subservice Media Preview Header */}
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '16 / 9',
                        backgroundColor: '#F1F5F9',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={coverMedia}
                        alt={pkg.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <div
                        style={{
                          position: 'absolute',
                          top: '10px',
                          left: '10px',
                          backgroundColor: 'rgba(30, 27, 75, 0.85)',
                          color: '#FFFFFF',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 600,
                          backdropFilter: 'blur(4px)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <Layers size={11} color="#FDE68A" />
                        <span>Package {pIdx + 1}</span>
                      </div>

                      <div
                        style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          backgroundColor: '#10B981',
                          color: '#FFFFFF',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          boxShadow: '0 2px 8px rgba(16, 185, 129, 0.4)',
                        }}
                      >
                        ₹{pkg.price ? pkg.price.toLocaleString() : '15,000'}
                      </div>
                    </div>

                    {/* Card Content */}
                    <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                      {/* Subcategory & Service context tag */}
                      <div style={{ marginBottom: '8px' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #FDE68A',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            textTransform: 'uppercase',
                            letterSpacing: '0.03em',
                            display: 'inline-block',
                            marginBottom: '6px',
                          }}
                        >
                          {hasValidSubcategory(vendor.subcategory) ? vendor.subcategory : vendor.category}
                        </span>
                        <h4 style={{ fontSize: '17px', fontWeight: 600, color: '#252C35', margin: '0 0 6px' }}>
                          {pkg.name}
                        </h4>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: '#5A232A' }}>
                          Service: {vendor.name}
                        </div>
                      </div>

                      {/* Inclusions / Deliverables List */}
                      <div style={{ borderTop: '1px solid #F1F5F9', paddingTop: '12px', marginBottom: '16px', flex: 1 }}>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#94A3B8', textTransform: 'uppercase', marginBottom: '6px' }}>
                          Deliverables &amp; Inclusions:
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {(pkg.features && pkg.features.length > 0
                            ? pkg.features.slice(0, 3)
                            : ['Dedicated Specialist Support', 'Standard Event Setup']
                          ).map((feat, fIdx) => (
                            <div key={fIdx} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#334155' }}>
                              <Check size={13} color="#10B981" />
                              <span>{feat}</span>
                            </div>
                          ))}
                          {pkg.features && pkg.features.length > 3 && (
                            <div style={{ fontSize: '11.5px', color: '#722F37', fontWeight: 700 }}>
                              +{pkg.features.length - 3} more deliverables
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Actions Row */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', borderTop: '1px solid #F8F4EE', paddingTop: '14px' }}>
                        {/* GREEN LIVE SCREEN VIEW BUTTON */}
                        <Link
                          href={targetPublicScreenUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{
                            flex: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            backgroundColor: '#10B981',
                            color: '#FFFFFF',
                            padding: '9px 12px',
                            borderRadius: '8px',
                            fontSize: '12.5px',
                            fontWeight: 600,
                            textDecoration: 'none',
                            boxShadow: '0 2px 10px rgba(16, 185, 129, 0.25)',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Eye size={14} />
                          <span>Live Screen View</span>
                          <ExternalLink size={12} />
                        </Link>

                        {/* Edit & Delete Action Link */}
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#722F37',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          Edit &amp; Delete →
                        </span>
                      </div>
                    </div>
                  </div>
                );
              });
            })}
          </div>
        )}
      </main>

      {/* ADD / EDIT SUB SERVICE MODAL */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 10000,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px 20px',
          }}
          onClick={() => setIsModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1.5px solid #E8E0D5',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid #F8F4EE',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#FAF9FF',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    backgroundColor: '#FEF3C7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#D97706',
                  }}
                >
                  <Layers size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                    {modalMode === 'add' ? 'Add New Sub Service Package' : 'Edit Sub Service Package'}
                  </h3>
                  <p style={{ fontSize: '12px', color: '#64748B', margin: '2px 0 0' }}>
                    Configure pricing, deliverables, and media for this subcategory tier
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveSubService} style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {formError && (
                <div
                  style={{
                    backgroundColor: '#FEE2E2',
                    border: '1px solid #FCA5A5',
                    color: '#B91C1C',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Service Selection */}
              {myVendors.length > 1 && (
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Attach to Service *
                  </label>
                  <select
                    value={targetVendorId}
                    onChange={(e) => setTargetVendorId(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#FAF9FF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      fontSize: '13.5px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  >
                    {myVendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.category}{hasValidSubcategory(v.subcategory) ? ` • ${v.subcategory}` : ''})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Subservice Package Title & Price */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Sub Service Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Candid Photography & Cinematic Teaser"
                    value={subServiceName}
                    onChange={(e) => setSubServiceName(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: '#FAF9FF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      fontSize: '13.5px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                    Package Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    value={subServicePrice}
                    onChange={(e) => setSubServicePrice(Number(e.target.value))}
                    style={{
                      width: '100%',
                      backgroundColor: '#FAF9FF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      fontSize: '13.5px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  Description &amp; Package Overview
                </label>
                <textarea
                  rows={3}
                  placeholder="Detail what is included in this subservice package for your clients..."
                  value={subServiceDescription}
                  onChange={(e) => setSubServiceDescription(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#FAF9FF',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '10px',
                    padding: '10px 14px',
                    fontSize: '13px',
                    color: '#252C35',
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
              </div>

              {/* Photos & Videos from Device */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}>
                    Subservice Photos &amp; Video Clips
                  </label>
                  <span style={{ fontSize: '11.5px', color: '#64748B' }}>
                    {subServiceMedia.filter((m) => m.type === 'image').length} / {activePlanLimits.maxPhotos} photos ({activePlanLimits.label})
                  </span>
                </div>

                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '1.5px dashed #D8C6A2',
                    borderRadius: '12px',
                    padding: '18px',
                    backgroundColor: '#FAF9FF',
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <UploadCloud size={24} color="#722F37" style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#252C35' }}>
                    Upload Photos &amp; Video Clip for this Subservice
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                    Support JPG, PNG, WEBP and MP4 / MOV videos (up to 50MB)
                  </div>
                </div>

                {/* Media Thumbnails Preview */}
                {subServiceMedia.length > 0 && (
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                    {subServiceMedia.map((media, mIdx) => (
                      <div
                        key={mIdx}
                        style={{
                          width: '80px',
                          height: '60px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          position: 'relative',
                          backgroundColor: '#0F172A',
                          border: '1px solid #E8E0D5',
                        }}
                      >
                        {media.type === 'video' ? (
                          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
                            <Video size={20} />
                          </div>
                        ) : (
                          <img
                            src={media.url}
                            alt={`Subservice media ${mIdx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setSubServiceMedia((prev) => prev.filter((_, i) => i !== mIdx))}
                          style={{
                            position: 'absolute',
                            top: '2px',
                            right: '2px',
                            backgroundColor: 'rgba(0,0,0,0.65)',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '50%',
                            width: '18px',
                            height: '18px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Deliverables / Features List */}
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  Deliverables &amp; Inclusions Checklist
                </label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <input
                    type="text"
                    placeholder="e.g. 2 Professional Candid Photographers"
                    value={newFeatureInput}
                    onChange={(e) => setNewFeatureInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (newFeatureInput.trim()) {
                          setSubServiceFeatures((prev) => [...prev, newFeatureInput.trim()]);
                          setNewFeatureInput('');
                        }
                      }
                    }}
                    style={{
                      flex: 1,
                      backgroundColor: '#FAF9FF',
                      border: '1.5px solid #E8E0D5',
                      borderRadius: '8px',
                      padding: '8px 12px',
                      fontSize: '13px',
                      color: '#252C35',
                      outline: 'none',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newFeatureInput.trim()) {
                        setSubServiceFeatures((prev) => [...prev, newFeatureInput.trim()]);
                        setNewFeatureInput('');
                      }
                    }}
                    style={{
                      backgroundColor: '#F8F4EE',
                      color: '#5A232A',
                      border: 'none',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Add
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {subServiceFeatures.map((feat, fIdx) => (
                    <div
                      key={fIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '6px 12px',
                        backgroundColor: '#FAF9FF',
                        borderRadius: '6px',
                        border: '1px solid #F8F4EE',
                        fontSize: '12.5px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Check size={13} color="#10B981" />
                        <span>{feat}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSubServiceFeatures((prev) => prev.filter((_, i) => i !== fIdx))}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#DC2626',
                          cursor: 'pointer',
                          padding: '2px',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px', borderTop: '1px solid #F8F4EE', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #E8E0D5',
                    color: '#64748B',
                    padding: '9px 18px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '9px 24px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {isSaving && <RefreshCw size={14} className="animate-spin" />}
                  <span>{isSaving ? 'Saving...' : modalMode === 'add' ? 'Save Sub Service' : 'Update Sub Service'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
