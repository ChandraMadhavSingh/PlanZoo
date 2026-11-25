'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Check,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Move,
  Crop,
  Sliders,
} from 'lucide-react';

interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void | Promise<void>;
  title?: string;
  subtitle?: string;
}

export default function ImageCropModal({
  isOpen,
  imageSrc,
  onClose,
  onCropComplete,
  title = 'Frame & Adjust Profile Photo',
  subtitle = 'Drag to position and use the slider to zoom into the important part of your photo',
}: ImageCropModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Canvas display dimensions
  const CANVAS_SIZE = 360;
  const FRAME_DIAMETER = 280; // Cropping circle diameter
  const FRAME_RADIUS = FRAME_DIAMETER / 2;
  const CENTER = CANVAS_SIZE / 2;

  const [zoom, setZoom] = useState<number>(1.0);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);

  // Load image whenever imageSrc changes
  useEffect(() => {
    if (!isOpen || !imageSrc) return;

    setImageLoaded(false);
    setZoom(1.0);
    setOffset({ x: 0, y: 0 });
    setRotation(0);
    setIsProcessing(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImageLoaded(true);
    };
    img.src = imageSrc;

    return () => {
      imgRef.current = null;
    };
  }, [isOpen, imageSrc]);

  // Clamp offsets so the framed circle never shows blank space outside image
  const getClampedOffset = useCallback(
    (currentOffset: { x: number; y: number }, currentZoom: number, currentRotation: number) => {
      const img = imgRef.current;
      if (!img) return currentOffset;

      const isRotated90 = currentRotation % 180 !== 0;
      const nw = isRotated90 ? img.naturalHeight : img.naturalWidth;
      const nh = isRotated90 ? img.naturalWidth : img.naturalHeight;

      if (!nw || !nh) return currentOffset;

      const baseScale = Math.max(FRAME_DIAMETER / nw, FRAME_DIAMETER / nh);
      const scale = baseScale * currentZoom;
      const rw = nw * scale;
      const rh = nh * scale;

      const maxOffsetX = Math.max(0, (rw - FRAME_DIAMETER) / 2);
      const maxOffsetY = Math.max(0, (rh - FRAME_DIAMETER) / 2);

      return {
        x: Math.min(maxOffsetX, Math.max(-maxOffsetX, currentOffset.x)),
        y: Math.min(maxOffsetY, Math.max(-maxOffsetY, currentOffset.y)),
      };
    },
    [FRAME_DIAMETER]
  );

  // Redraw canvas whenever zoom, offset, rotation, or loaded state changes
  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imageLoaded) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const isRotated90 = rotation % 180 !== 0;
    const nw = isRotated90 ? img.naturalHeight : img.naturalWidth;
    const nh = isRotated90 ? img.naturalWidth : img.naturalHeight;

    const baseScale = Math.max(FRAME_DIAMETER / nw, FRAME_DIAMETER / nh);
    const scale = baseScale * zoom;
    const rw = img.naturalWidth * scale;
    const rh = img.naturalHeight * scale;

    const clamped = getClampedOffset(offset, zoom, rotation);

    // 1. Draw transformed image
    ctx.save();
    ctx.translate(CENTER + clamped.x, CENTER + clamped.y);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
    ctx.restore();

    // 2. Draw darkened backdrop outside circular frame
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Cut out circular viewport
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, FRAME_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Draw circular frame border
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, FRAME_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // 4. Subtle rule-of-thirds grid lines inside frame to help center photo
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, FRAME_RADIUS, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);

    const line1 = CENTER - FRAME_RADIUS + FRAME_DIAMETER / 3;
    const line2 = CENTER - FRAME_RADIUS + (2 * FRAME_DIAMETER) / 3;

    ctx.beginPath();
    // Vertical grid lines
    ctx.moveTo(line1, CENTER - FRAME_RADIUS);
    ctx.lineTo(line1, CENTER + FRAME_RADIUS);
    ctx.moveTo(line2, CENTER - FRAME_RADIUS);
    ctx.lineTo(line2, CENTER + FRAME_RADIUS);
    // Horizontal grid lines
    ctx.moveTo(CENTER - FRAME_RADIUS, line1);
    ctx.lineTo(CENTER + FRAME_RADIUS, line1);
    ctx.moveTo(CENTER - FRAME_RADIUS, line2);
    ctx.lineTo(CENTER + FRAME_RADIUS, line2);
    ctx.stroke();

    ctx.restore();
  }, [imageLoaded, zoom, offset, rotation, getClampedOffset]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  // Mouse / Touch handlers for dragging/repositioning
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const newOffset = {
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    };
    setOffset(getClampedOffset(newOffset, zoom, rotation));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Touch handlers for mobile
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({
        x: e.touches[0].clientX - offset.x,
        y: e.touches[0].clientY - offset.y,
      });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const newOffset = {
      x: e.touches[0].clientX - dragStart.x,
      y: e.touches[0].clientY - dragStart.y,
    };
    setOffset(getClampedOffset(newOffset, zoom, rotation));
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Wheel zoom
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    setZoom((prev) => {
      const nextZoom = Math.min(3.5, Math.max(1.0, +(prev + delta).toFixed(2)));
      setOffset((prevOffset) => getClampedOffset(prevOffset, nextZoom, rotation));
      return nextZoom;
    });
  };

  const handleZoomChange = (newZoom: number) => {
    const clampedZoom = Math.min(3.5, Math.max(1.0, newZoom));
    setZoom(clampedZoom);
    setOffset((prevOffset) => getClampedOffset(prevOffset, clampedZoom, rotation));
  };

  const handleRotate = () => {
    const nextRotation = (rotation + 90) % 360;
    setRotation(nextRotation);
    setOffset((prevOffset) => getClampedOffset(prevOffset, zoom, nextRotation));
  };

  const handleReset = () => {
    setZoom(1.0);
    setOffset({ x: 0, y: 0 });
    setRotation(0);
  };

  // Generate cropped HD image
  const handleApplyCrop = async () => {
    const img = imgRef.current;
    if (!img) return;

    try {
      setIsProcessing(true);

      const OUTPUT_SIZE = 500; // 500x500 high-resolution crop
      const factor = OUTPUT_SIZE / FRAME_DIAMETER;
      const outCanvas = document.createElement('canvas');
      outCanvas.width = OUTPUT_SIZE;
      outCanvas.height = OUTPUT_SIZE;
      const outCtx = outCanvas.getContext('2d');

      if (!outCtx) {
        throw new Error('Canvas context unavailable');
      }

      const isRotated90 = rotation % 180 !== 0;
      const nw = isRotated90 ? img.naturalHeight : img.naturalWidth;
      const nh = isRotated90 ? img.naturalWidth : img.naturalHeight;

      const baseScale = Math.max(FRAME_DIAMETER / nw, FRAME_DIAMETER / nh);
      const scale = baseScale * zoom;
      const rw = img.naturalWidth * scale * factor;
      const rh = img.naturalHeight * scale * factor;

      const clamped = getClampedOffset(offset, zoom, rotation);
      const outCenterX = OUTPUT_SIZE / 2 + clamped.x * factor;
      const outCenterY = OUTPUT_SIZE / 2 + clamped.y * factor;

      // Draw transformed crop on output canvas
      outCtx.save();
      outCtx.translate(outCenterX, outCenterY);
      outCtx.rotate((rotation * Math.PI) / 180);
      outCtx.drawImage(img, -rw / 2, -rh / 2, rw, rh);
      outCtx.restore();

      const croppedDataUrl = outCanvas.toDataURL('image/jpeg', 0.90);
      await onCropComplete(croppedDataUrl);
      onClose();
    } catch (err) {
      console.error('Failed to crop image:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.78)',
        backdropFilter: 'blur(6px)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fadeIn 0.2s ease-out',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing) onClose();
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: '#FFFFFF',
          borderRadius: '20px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.45)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid #F8F4EE',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 22px',
            borderBottom: '1px solid #F1F5F9',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FAF5FF',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: '#F8F4EE',
                color: '#722F37',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Crop size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#1E1B4B' }}>
                {title}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748B' }}>
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: 'none',
              backgroundColor: '#F1F5F9',
              color: '#64748B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isProcessing ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Framing Canvas Viewport */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px 20px 10px',
            backgroundColor: '#0F172A',
          }}
        >
          <div
            style={{
              position: 'relative',
              width: `${CANVAS_SIZE}px`,
              maxWidth: '100%',
              aspectRatio: '1 / 1',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 8px 30px rgba(0, 0, 0, 0.4)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              backgroundColor: '#020617',
              touchAction: 'none',
            }}
          >
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onWheel={handleWheel}
              style={{
                width: '100%',
                height: '100%',
                display: 'block',
                cursor: isDragging ? 'grabbing' : 'grab',
              }}
            />

            {/* Reposition Hint Pill */}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '50%',
                transform: 'translateX(-50%)',
                backgroundColor: 'rgba(15, 23, 42, 0.75)',
                backdropFilter: 'blur(4px)',
                color: '#E2E8F0',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '11px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                pointerEvents: 'none',
                border: '1px solid rgba(255, 255, 255, 0.15)',
              }}
            >
              <Move size={12} color="#A78BFA" />
              <span>Drag to move • Scroll to zoom</span>
            </div>
          </div>
        </div>

        {/* Controls Section */}
        <div style={{ padding: '16px 24px', backgroundColor: '#FFFFFF' }}>
          {/* Zoom Slider */}
          <div style={{ marginBottom: '16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
              }}
            >
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 600,
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <Sliders size={13} color="#722F37" />
                Zoom Level
              </span>
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#722F37',
                  backgroundColor: '#F8F4EE',
                  padding: '2px 8px',
                  borderRadius: '12px',
                }}
              >
                {Math.round(zoom * 100)}%
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleZoomChange(zoom - 0.15)}
                disabled={zoom <= 1.0}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: zoom <= 1.0 ? '#F8FAFC' : '#FFFFFF',
                  color: zoom <= 1.0 ? '#CBD5E1' : '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: zoom <= 1.0 ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                }}
                title="Zoom Out"
              >
                <ZoomOut size={15} />
              </button>

              <input
                type="range"
                min="1.0"
                max="3.5"
                step="0.05"
                value={zoom}
                onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                style={{
                  flex: 1,
                  accentColor: '#722F37',
                  cursor: 'pointer',
                  height: '6px',
                }}
              />

              <button
                type="button"
                onClick={() => handleZoomChange(zoom + 0.15)}
                disabled={zoom >= 3.5}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: zoom >= 3.5 ? '#F8FAFC' : '#FFFFFF',
                  color: zoom >= 3.5 ? '#CBD5E1' : '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: zoom >= 3.5 ? 'not-allowed' : 'pointer',
                  flexShrink: 0,
                }}
                title="Zoom In"
              >
                <ZoomIn size={15} />
              </button>
            </div>
          </div>

          {/* Quick Action Tools: Rotate & Reset */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              paddingTop: '10px',
              borderTop: '1px solid #F1F5F9',
            }}
          >
            <button
              type="button"
              onClick={handleRotate}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                color: '#475569',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RotateCw size={13} />
              <span>Rotate 90°</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '8px',
                border: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                color: '#475569',
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <RotateCcw size={13} />
              <span>Reset Frame</span>
            </button>
          </div>
        </div>

        {/* Footer Buttons */}
        <div
          style={{
            padding: '16px 24px',
            backgroundColor: '#F8FAFC',
            borderTop: '1px solid #F8F4EE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#475569',
              fontSize: '13px',
              fontWeight: 600,
              cursor: isProcessing ? 'not-allowed' : 'pointer',
            }}
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleApplyCrop}
            disabled={isProcessing || !imageLoaded}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 22px',
              borderRadius: '10px',
              border: 'none',
              background: 'linear-gradient(135deg, #722F37 0%, #8D3A44 100%)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              cursor: isProcessing || !imageLoaded ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.3)',
              opacity: isProcessing || !imageLoaded ? 0.7 : 1,
            }}
          >
            {isProcessing ? (
              <>
                <span
                  style={{
                    width: '14px',
                    height: '14px',
                    border: '2px solid #FFFFFF',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                    display: 'inline-block',
                  }}
                />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <Check size={15} />
                <span>Apply & Save Photo</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

