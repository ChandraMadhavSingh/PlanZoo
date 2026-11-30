'use client';

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Trash2,
  Check,
  Eye,
  ExternalLink,
  UploadCloud,
  Video,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Layers,
  Save,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Vendor, VendorPackage } from '@/lib/types';
import { safeDecodeURIComponent } from '@/lib/safe-browser';

function EditSubserviceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const vendorIdParam = searchParams.get('vendorId') || '';
  const pkgIdParam = searchParams.get('pkgId') || '';
  const fromParam = searchParams.get('from') || '';
  const returnUrl = fromParam === 'dashboard' ? '/vendor-dashboard' : '/vendor-dashboard/subservices';

  const [isLoading, setIsLoading] = useState(true);
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [packageId, setPackageId] = useState(pkgIdParam);

  // Form Fields
  const [subServiceName, setSubServiceName] = useState('');
  const [subServicePrice, setSubServicePrice] = useState<number>(15000);
  const [subServiceDescription, setSubServiceDescription] = useState('');
  const [subServiceFeatures, setSubServiceFeatures] = useState<string[]>([]);
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [subServiceMedia, setSubServiceMedia] = useState<Array<{ type: 'image' | 'video'; url: string; name: string }>>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  useEffect(() => {
    loadPackageData();
  }, [vendorIdParam, pkgIdParam]);

  const loadPackageData = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      let targetVendor: Vendor | null = null;
      if (vendorIdParam) {
        targetVendor = await api.getVendorById(vendorIdParam);
      }

      if (!targetVendor) {
        // Fallback: search across all vendors
        const allVendors = await api.getVendors().catch(() => []);
        if (vendorIdParam) {
          targetVendor = allVendors.find((v) => v.id === vendorIdParam) || null;
        }
        if (!targetVendor && allVendors.length > 0) {
          targetVendor = allVendors[0];
        }
      }

      if (!targetVendor) {
        setErrorMessage('Service not found.');
        setIsLoading(false);
        return;
      }

      setVendor(targetVendor);

      // Find the specific package
      const packagesList: VendorPackage[] = Array.isArray(targetVendor.packages) ? targetVendor.packages : [];
      let targetPkg = packagesList.find((p) => p.id === pkgIdParam);
      if (!targetPkg && pkgIdParam) {
        targetPkg = packagesList.find(
          (p) =>
            p.name.trim().toLowerCase() === safeDecodeURIComponent(pkgIdParam).trim().toLowerCase()
        );
      }
      if (!targetPkg && packagesList.length > 0) {
        targetPkg = packagesList[0];
      }

      if (targetPkg) {
        setPackageId(targetPkg.id);
        setSubServiceName(targetPkg.name || '');
        setSubServicePrice(targetPkg.price || 10000);
        setSubServiceDescription(targetPkg.description || '');
        setSubServiceFeatures(
          Array.isArray(targetPkg.features) && targetPkg.features.length > 0
            ? [...targetPkg.features]
            : ['Dedicated Event Coordinator', 'Customized Deliverables Checklist', 'On-site Execution']
        );

        const mediaList: Array<{ type: 'image' | 'video'; url: string; name: string }> = [];
        if (Array.isArray(targetPkg.media) && targetPkg.media.length > 0) {
          targetPkg.media.forEach((m) => {
            if (m && m.url) {
              mediaList.push({ type: m.type || 'image', url: m.url, name: m.name || targetPkg!.name || 'Media' });
            }
          });
        } else {
          if (Array.isArray(targetPkg.images)) {
            targetPkg.images.forEach((url) => {
              if (url) mediaList.push({ type: 'image', url, name: targetPkg!.name });
            });
          }
          if (targetPkg.video) {
            mediaList.push({ type: 'video', url: targetPkg.video, name: `${targetPkg.name} Video` });
          }
        }
        setSubServiceMedia(mediaList);
      } else {
        setErrorMessage('Subservice package not found in this service.');
      }
    } catch (err: any) {
      console.error('Failed to load subservice package:', err);
      setErrorMessage(err.message || 'Failed to load subservice package data.');
    } finally {
      setIsLoading(false);
    }
  };

  // File Upload Handler (Canvas compression for images)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      const isVideo = file.type.startsWith('video');

      if (isVideo && file.size > 50 * 1024 * 1024) {
        setErrorMessage(`Video file "${file.name}" exceeds 50MB. Please upload a smaller video clip.`);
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
              setSubServiceMedia((prev) => [
                ...prev,
                { type: 'image', url: compressedUrl, name: file.name },
              ]);
            } else {
              setSubServiceMedia((prev) => [
                ...prev,
                { type: 'image', url: rawResult, name: file.name },
              ]);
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

  // Save / Update Sub Service Package
  const handleSaveChanges = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor) return;

    if (!subServiceName.trim()) {
      setErrorMessage('Please enter a subservice package title.');
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);

    try {
      const existingPackages = Array.isArray(vendor.packages) ? [...vendor.packages] : [];
      const imagesOnly = subServiceMedia.filter((m) => m.type === 'image').map((m) => m.url);
      const videoItem = subServiceMedia.find((m) => m.type === 'video');

      const updatedPackage: VendorPackage = {
        id: packageId || `pkg-${Date.now()}`,
        name: subServiceName.trim(),
        price: Number(subServicePrice) || 10000,
        description: subServiceDescription.trim() || 'Customized subservice package tier with verified deliverables.',
        popular: false,
        features: subServiceFeatures.filter((f) => f.trim().length > 0),
        image: imagesOnly[0] || (subServiceMedia[0] ? subServiceMedia[0].url : undefined),
        images: imagesOnly,
        video: videoItem ? videoItem.url : '',
        media: subServiceMedia,
      };

      const updatedPackages = existingPackages.map((p) =>
        p.id === packageId ? updatedPackage : p
      );

      // If package wasn't in existingPackages, add it
      if (!updatedPackages.some((p) => p.id === updatedPackage.id)) {
        updatedPackages.push(updatedPackage);
      }

      await api.updateVendor(vendor.id, {
        packages: updatedPackages,
        services: updatedPackages.map((p) => p.name),
      });

      setSuccessToast(`Subservice package "${updatedPackage.name}" saved successfully!`);

      // Redirect back after short delay
      setTimeout(() => {
        router.push(returnUrl);
      }, 900);
    } catch (err: any) {
      console.error('Update subservice error:', err);
      setErrorMessage(err.message || 'Failed to save changes. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Sub Service Package
  const handleDeletePackage = async () => {
    if (!vendor) return;

    if (
      confirm(
        `Are you sure you want to permanently delete the subservice package "${subServiceName}"? This will remove its content and live screen view.`
      )
    ) {
      setIsDeleting(true);
      setErrorMessage(null);

      try {
        const existingPackages = Array.isArray(vendor.packages) ? vendor.packages : [];
        const updatedPackages = existingPackages.filter((p) => p.id !== packageId);

        await api.updateVendor(vendor.id, {
          packages: updatedPackages,
          services: updatedPackages.map((p) => p.name),
        });

        alert(`Subservice package "${subServiceName}" was deleted successfully.`);
        router.push(returnUrl);
      } catch (err: any) {
        console.error('Delete subservice error:', err);
        setErrorMessage(err.message || 'Failed to delete subservice package.');
        setIsDeleting(false);
      }
    }
  };

  const publicScreenUrl = vendor && packageId ? `/vendors/${vendor.id}/sub-services/${packageId}` : '#';

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '100px 20px', color: '#64748B' }}>
        <RefreshCw size={32} className="animate-spin" color="#722F37" style={{ margin: '0 auto 16px' }} />
        <span style={{ fontSize: '15px', fontWeight: 600 }}>Loading subservice package details...</span>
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
        paddingBottom: '80px',
      }}
    >
      {/* SUCCESS TOAST */}
      {successToast && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: '#10B981',
            color: '#FFFFFF',
            padding: '14px 22px',
            borderRadius: '12px',
            boxShadow: '0 10px 25px rgba(16, 185, 129, 0.35)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            fontWeight: 700,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{successToast}</span>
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
        <Link
          href={returnUrl}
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
          <span>← Back to {fromParam === 'dashboard' ? 'Dashboard' : 'Subservice Packages'}</span>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {vendor && (
            <Link
              href={publicScreenUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                backgroundColor: '#10B981',
                color: '#FFFFFF',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '12.5px',
                fontWeight: 600,
                textDecoration: 'none',
                boxShadow: '0 2px 10px rgba(16, 185, 129, 0.25)',
              }}
            >
              <Eye size={14} />
              <span>Preview Live Screen</span>
              <ExternalLink size={12} />
            </Link>
          )}

          <button
            type="button"
            onClick={handleDeletePackage}
            disabled={isDeleting || isSaving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              border: '1.5px solid #FECACA',
              padding: '8px 16px',
              borderRadius: '8px',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: isDeleting ? 'not-allowed' : 'pointer',
            }}
          >
            <Trash2 size={14} />
            <span>{isDeleting ? 'Deleting...' : 'Delete Package'}</span>
          </button>
        </div>
      </header>

      {/* MAIN FORM CONTAINER */}
      <main style={{ maxWidth: '840px', margin: '32px auto', padding: '0 24px' }}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '24px',
            border: '1.5px solid #F8F4EE',
            boxShadow: '0 8px 30px -4px rgba(114, 47, 55, 0.08)',
            overflow: 'hidden',
          }}
        >
          {/* Header Banner */}
          <div
            style={{
              padding: '24px 30px',
              backgroundColor: '#FAF9FF',
              borderBottom: '1.5px solid #F8F4EE',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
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
                  }}
                >
                  {vendor?.subcategory || vendor?.category || 'Subcategory Service'}
                </span>
                <span style={{ fontSize: '13px', color: '#64748B' }}>
                  • Service: <strong>{vendor?.name}</strong>
                </span>
              </div>
              <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#252C35', margin: 0 }}>
                Edit Subservice Package &amp; Content
              </h1>
            </div>

            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: '#FEF3C7',
                color: '#D97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Layers size={22} />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSaveChanges} style={{ padding: '30px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {errorMessage && (
              <div
                style={{
                  backgroundColor: '#FEE2E2',
                  border: '1px solid #FCA5A5',
                  color: '#B91C1C',
                  padding: '12px 16px',
                  borderRadius: '10px',
                  fontSize: '13.5px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Title & Price */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
                  Sub Service Title *
                </label>
                <input
                  type="text"
                  required
                  value={subServiceName}
                  onChange={(e) => setSubServiceName(e.target.value)}
                  placeholder="e.g. Candid Photography & Cinematic Teaser"
                  style={{
                    width: '100%',
                    backgroundColor: '#FAF9FF',
                    border: '1.5px solid #E8E0D5',
                    borderRadius: '10px',
                    padding: '11px 14px',
                    fontSize: '14px',
                    color: '#252C35',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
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
                    padding: '11px 14px',
                    fontSize: '14px',
                    color: '#252C35',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* Description (Prominent Section as Requested) */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                  Package Description &amp; Content *
                </label>
                <span style={{ fontSize: '11.5px', color: '#64748B' }}>
                  Displayed on the customer live screen view
                </span>
              </div>
              <textarea
                rows={4}
                required
                value={subServiceDescription}
                onChange={(e) => setSubServiceDescription(e.target.value)}
                placeholder="Detail what is included, special provisions, turnaround time, equipment used, and service highlights..."
                style={{
                  width: '100%',
                  backgroundColor: '#FAF9FF',
                  border: '1.5px solid #E8E0D5',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  fontSize: '13.5px',
                  color: '#252C35',
                  outline: 'none',
                  resize: 'vertical',
                  lineHeight: 1.5,
                }}
              />
            </div>

            {/* Photos & Videos from Device */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>
                  Subservice Showcase Photos &amp; Video Clips
                </label>
                <span style={{ fontSize: '12px', color: '#64748B' }}>
                  {subServiceMedia.length} file(s) attached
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
                  padding: '20px',
                  backgroundColor: '#FAF9FF',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                <UploadCloud size={26} color="#722F37" style={{ margin: '0 auto 6px' }} />
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#252C35' }}>
                  Upload Photos &amp; Video Clip for this Subservice
                </div>
                <div style={{ fontSize: '11.5px', color: '#64748B', marginTop: '2px' }}>
                  Supports JPG, PNG, WEBP, and MP4 / MOV videos from your device (up to 50MB)
                </div>
              </div>

              {/* Thumbnails Preview */}
              {subServiceMedia.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                  {subServiceMedia.map((media, mIdx) => (
                    <div
                      key={mIdx}
                      style={{
                        width: '90px',
                        height: '68px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        position: 'relative',
                        backgroundColor: '#0F172A',
                        border: '1.5px solid #E8E0D5',
                      }}
                    >
                      {media.type === 'video' ? (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF' }}>
                          <Video size={22} />
                        </div>
                      ) : (
                        <img
                          src={media.url}
                          alt={`Media ${mIdx + 1}`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setSubServiceMedia((prev) => prev.filter((_, i) => i !== mIdx))}
                        style={{
                          position: 'absolute',
                          top: '3px',
                          right: '3px',
                          backgroundColor: 'rgba(0,0,0,0.7)',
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

            {/* Deliverables Checklist */}
            <div>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' }}>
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
                    padding: '9px 12px',
                    fontSize: '13.5px',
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
                    padding: '9px 16px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Add Item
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
                      padding: '8px 12px',
                      backgroundColor: '#FAF9FF',
                      borderRadius: '8px',
                      border: '1px solid #F8F4EE',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Check size={14} color="#10B981" />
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

            {/* Form Actions Bottom Bar */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTop: '1.5px solid #F8F4EE',
                paddingTop: '20px',
                marginTop: '10px',
              }}
            >
              <button
                type="button"
                onClick={handleDeletePackage}
                disabled={isDeleting || isSaving}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#FEE2E2',
                  color: '#DC2626',
                  border: '1.5px solid #FECACA',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: isDeleting ? 'not-allowed' : 'pointer',
                }}
              >
                <Trash2 size={15} />
                <span>Delete Subservice</span>
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Link
                  href="/vendor-dashboard/subservices"
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1.5px solid #E8E0D5',
                    color: '#64748B',
                    padding: '10px 20px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isSaving || isDeleting}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: 'linear-gradient(135deg, #8D3A44 0%, #722F37 100%)',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '10px 26px',
                    borderRadius: '10px',
                    fontSize: '13.5px',
                    fontWeight: 600,
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    boxShadow: '0 4px 14px rgba(114, 47, 55, 0.25)',
                  }}
                >
                  {isSaving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
                  <span>{isSaving ? 'Saving Changes...' : 'Save Changes'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function EditSubservicePage() {
  return (
    <Suspense
      fallback={
        <div style={{ textAlign: 'center', padding: '100px 20px', color: '#64748B' }}>
          <RefreshCw size={32} className="animate-spin" color="#722F37" style={{ margin: '0 auto 16px' }} />
          <span style={{ fontSize: '15px', fontWeight: 600 }}>Loading edit page...</span>
        </div>
      }
    >
      <EditSubserviceContent />
    </Suspense>
  );
}
