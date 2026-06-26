'use client';

import React, { useState, useRef, useCallback, useEffect, useMemo, memo } from 'react';
import { X, RotateCw, ZoomIn, ZoomOut, Check, Upload, Crop } from 'lucide-react';
import { Button } from './Button';

interface ImageCropperProps {
  isOpen: boolean;
  onClose: () => void;
  onCrop: (croppedFile: File) => void;
  aspectRatio?: number; // width/height ratio, e.g., 1 for square, 16/9 for landscape
  title?: string;
  initialFile?: File | null; // Optional initial file to crop
  triggerRef?: React.RefObject<HTMLElement | null>; // Ref of the triggering element to align horizontally
}

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageBounds {
  width: number;
  height: number;
  left: number;
  top: number;
}

export function ImageCropperComponent({ 
  isOpen, 
  onClose, 
  onCrop, 
  aspectRatio, 
  title = "Crop Image",
  initialFile = null,
  triggerRef
}: ImageCropperProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 200, height: 200 });
  const [imageBounds, setImageBounds] = useState<ImageBounds>({ width: 0, height: 0, left: 0, top: 0 });
  
  const [modalLeft, setModalLeft] = useState<string | number>('50%');
  const [modalTop, setModalTop] = useState<string | number>('50%');

  useEffect(() => {
    if (isOpen && triggerRef?.current) {
      const updatePosition = () => {
        const rect = triggerRef.current!.getBoundingClientRect();
        const modalWidth = 576; // max-w-xl is 576px
        const modalHeight = 520; // Approximate height of the modal card
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        
        // Center horizontally on the trigger element
        const triggerCenter = rect.left + rect.width / 2;
        let left = triggerCenter - modalWidth / 2;
        
        const minLeft = 16;
        const maxLeft = viewportWidth - modalWidth - 16;
        left = Math.max(minLeft, Math.min(left, maxLeft));
        
        // Center vertically on the trigger element
        const triggerMiddle = rect.top + rect.height / 2;
        let top = triggerMiddle - modalHeight / 2;
        
        // Clamp top position to stay inside viewport (below navbar, e.g. 70px)
        const minTop = 70;
        const maxTop = viewportHeight - modalHeight - 16;
        top = Math.max(minTop, Math.min(top, maxTop));
        
        if (viewportWidth < modalWidth + 32 || viewportHeight < modalHeight + 32) {
          setModalLeft('50%');
          setModalTop('50%');
        } else {
          setModalLeft(`${left}px`);
          setModalTop(`${top}px`);
        }
      };
      
      updatePosition();
      window.addEventListener('resize', updatePosition);
      return () => window.removeEventListener('resize', updatePosition);
    } else {
      setModalLeft('50%');
      setModalTop('50%');
    }
  }, [isOpen, triggerRef]);
  
  const [dragState, setDragState] = useState<{
    type: 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | null;
    startX: number;
    startY: number;
    startCrop: CropArea;
  }>({ type: null, startX: 0, startY: 0, startCrop: { x: 0, y: 0, width: 0, height: 0 } });

  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const calculateImageBounds = useCallback(() => {
    if (!imageRef.current) return null;
    const img = imageRef.current;
    const parent = img.parentElement;
    if (!parent) return null;
    const containerRect = parent.getBoundingClientRect();
    
    const imgWidth = img.naturalWidth;
    const imgHeight = img.naturalHeight;
    if (!imgWidth || !imgHeight) return null;

    const naturalRatio = imgWidth / imgHeight;
    const containerRatio = containerRect.width / containerRect.height;

    let width = 0;
    let height = 0;
    let left = 0;
    let top = 0;

    if (naturalRatio > containerRatio) {
      width = containerRect.width;
      height = containerRect.width / naturalRatio;
      left = 0;
      top = (containerRect.height - height) / 2;
    } else {
      height = containerRect.height;
      width = containerRect.height * naturalRatio;
      left = (containerRect.width - width) / 2;
      top = 0;
    }

    const bounds = { width, height, left, top };
    setImageBounds(bounds);
    return bounds;
  }, []);

  const handleFileSelect = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    
    // Reset crop settings
    setCropArea({ x: 0, y: 0, width: 200, height: 200 });
    setScale(1);
    setRotation(0);
  }, []);

  // Effect to handle initialFile when modal opens
  useEffect(() => {
    if (isOpen && initialFile) {
      handleFileSelect(initialFile);
    }
  }, [isOpen, initialFile, handleFileSelect]);

  const handleImageLoad = () => {
    const bounds = calculateImageBounds();
    if (bounds) {
      if (aspectRatio) {
        let w = bounds.width;
        let h = w / aspectRatio;
        if (h > bounds.height) {
          h = bounds.height;
          w = h * aspectRatio;
        }
        const x = (bounds.width - w) / 2;
        const y = (bounds.height - h) / 2;
        setCropArea({ x, y, width: w, height: h });
      } else {
        // 100% full image dimensions
        setCropArea({ x: 0, y: 0, width: bounds.width, height: bounds.height });
      }
    }
  };

  useEffect(() => {
    if (isOpen && imageUrl) {
      // Small timeout to let DOM render before calculation
      const timer = setTimeout(() => {
        calculateImageBounds();
      }, 100);
      window.addEventListener('resize', calculateImageBounds);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('resize', calculateImageBounds);
      };
    }
  }, [isOpen, imageUrl, calculateImageBounds]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
  }, []);

  const handleDragStart = useCallback((e: React.MouseEvent, type: 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw') => {
    e.preventDefault();
    setDragState({
      type,
      startX: e.clientX,
      startY: e.clientY,
      startCrop: { ...cropArea }
    });
  }, [cropArea]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragState.type || !imageBounds.width) return;

      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const sc = dragState.startCrop;
      const bounds = imageBounds;

      let newX = sc.x;
      let newY = sc.y;
      let newW = sc.width;
      let newH = sc.height;
      
      const minW = 40;
      const minH = aspectRatio ? minW / aspectRatio : 40;

      if (dragState.type === 'move') {
        newX = Math.max(0, Math.min(sc.x + dx, bounds.width - sc.width));
        newY = Math.max(0, Math.min(sc.y + dy, bounds.height - sc.height));
      } else {
        // Horizontal resizing
        if (dragState.type.includes('e')) {
          newW = Math.min(bounds.width - sc.x, Math.max(minW, sc.width + dx));
        }
        if (dragState.type.includes('w')) {
          const possibleX = sc.x + dx;
          const maxPossibleX = sc.x + sc.width - minW;
          newX = Math.max(0, Math.min(possibleX, maxPossibleX));
          newW = sc.width + (sc.x - newX);
        }

        // Vertical resizing
        if (dragState.type.includes('s')) {
          newH = Math.min(bounds.height - sc.y, Math.max(minH, sc.height + dy));
        }
        if (dragState.type.includes('n')) {
          const possibleY = sc.y + dy;
          const maxPossibleY = sc.y + sc.height - minH;
          newY = Math.max(0, Math.min(possibleY, maxPossibleY));
          newH = sc.height + (sc.y - newY);
        }

        // Aspect ratio locking calculations
        if (aspectRatio) {
          if (dragState.type === 'e' || dragState.type === 'w') {
            newH = newW / aspectRatio;
            if (newY + newH > bounds.height) {
              newH = bounds.height - newY;
              newW = newH * aspectRatio;
              if (dragState.type === 'w') {
                newX = sc.x + sc.width - newW;
              }
            }
          } else if (dragState.type === 'n' || dragState.type === 's') {
            newW = newH * aspectRatio;
            if (newX + newW > bounds.width) {
              newW = bounds.width - newX;
              newH = newW / aspectRatio;
              if (dragState.type === 'n') {
                newY = sc.y + sc.height - newH;
              }
            }
          } else {
            // Corners NW, NE, SW, SE
            const currentRatio = newW / newH;
            if (currentRatio > aspectRatio) {
              newW = newH * aspectRatio;
              if (dragState.type.includes('w')) {
                newX = sc.x + sc.width - newW;
              }
            } else {
              newH = newW / aspectRatio;
              if (dragState.type.includes('n')) {
                newY = sc.y + sc.height - newH;
              }
            }
          }
        }
      }

      setCropArea({ x: newX, y: newY, width: newW, height: newH });
    };

    const handleMouseUp = () => {
      setDragState(prev => ({ ...prev, type: null }));
    };

    if (dragState.type) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState, imageBounds, aspectRatio]);

  const adjustCropSize = useCallback((delta: number) => {
    if (!imageRef.current || !imageBounds.width) return;
    
    const newWidth = Math.max(50, Math.min(cropArea.width + delta, imageBounds.width - cropArea.x));
    const newHeight = aspectRatio ? newWidth / aspectRatio : Math.max(50, Math.min(cropArea.height + delta, imageBounds.height - cropArea.y));
    
    setCropArea(prev => ({ ...prev, width: newWidth, height: newHeight }));
  }, [cropArea, aspectRatio, imageBounds]);

  const handleCrop = useCallback(async () => {
    if (!selectedFile || !imageRef.current || !canvasRef.current || !imageBounds.width) return;
    
    setIsProcessing(true);
    
    try {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.onload = () => {
        // Calculate the actual crop area relative to the original image
        const scaleX = img.naturalWidth / imageBounds.width;
        const scaleY = img.naturalHeight / imageBounds.height;
        
        const actualCropArea = {
          x: cropArea.x * scaleX,
          y: cropArea.y * scaleY,
          width: cropArea.width * scaleX,
          height: cropArea.height * scaleY
        };

        // Set canvas size to crop area
        canvas.width = actualCropArea.width;
        canvas.height = actualCropArea.height;
        
        // Draw the cropped image
        ctx.drawImage(
          img,
          actualCropArea.x,
          actualCropArea.y,
          actualCropArea.width,
          actualCropArea.height,
          0,
          0,
          actualCropArea.width,
          actualCropArea.height
        );

        // Convert canvas to blob and create file
        canvas.toBlob((blob) => {
          if (blob) {
            const croppedFile = new File([blob], selectedFile.name, {
              type: selectedFile.type,
              lastModified: Date.now()
            });
            onCrop(croppedFile);
            handleClose();
          }
        }, selectedFile.type, 0.9);
      };
      
      img.src = imageUrl;
    } catch (error) {
      console.error('Error cropping image:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [selectedFile, imageUrl, cropArea, imageBounds, onCrop]);

  const handleClose = useCallback(() => {
    setSelectedFile(null);
    setImageUrl('');
    setCropArea({ x: 0, y: 0, width: 200, height: 200 });
    setImageBounds({ width: 0, height: 0, left: 0, top: 0 });
    setScale(1);
    setRotation(0);
    if (imageUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    onClose();
  }, [imageUrl, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999]" onClick={handleClose}>
      <div 
        className="bg-zinc-950 border border-zinc-800 rounded-3xl p-6 w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl animate-in fade-in zoom-in-95 duration-200 fixed"
        onClick={(e) => e.stopPropagation()}
        style={{
          left: modalLeft,
          top: modalTop,
          transform: triggerRef?.current ? 'none' : 'translate(-50%, -50%)',
        }}
      >
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                <Crop className="text-yellow-500" size={16} />
              </div>
              <h2 className="text-base font-black text-white">{title}</h2>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center transition-colors text-zinc-400 hover:text-white"
            >
              <X size={14} />
            </button>
          </div>

          {/* Content */}
          <div className="space-y-4 flex-1 overflow-y-auto pr-1">
            {!selectedFile ? (
              /* File Upload Area */
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className="border-2 border-dashed border-zinc-800 hover:border-yellow-500/50 rounded-2xl p-8 text-center transition-colors cursor-pointer bg-zinc-900/30"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="text-zinc-500 mx-auto mb-3" size={32} />
                <h3 className="text-sm font-bold text-zinc-300 mb-1">
                  Drop image here or click to browse
                </h3>
                <p className="text-zinc-500 text-[10px]">
                  JPG, PNG up to 10MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
                  className="hidden"
                />
              </div>
            ) : (
              /* Crop Interface */
              <div className="space-y-4">
                {/* Image Container */}
                <div className="relative bg-zinc-900 rounded-2xl overflow-hidden flex items-center justify-center" style={{ height: '300px' }}>
                  <img
                    ref={imageRef}
                    src={imageUrl}
                    alt="Crop preview"
                    className="max-w-full max-h-full object-contain"
                    onLoad={handleImageLoad}
                    style={{
                      transform: `scale(${scale}) rotate(${rotation}deg)`,
                      transformOrigin: 'center',
                    }}
                  />
                  
                  {/* Crop Overlay Container - fits EXACTLY over the rendered image */}
                  {imageBounds.width > 0 && (
                    <div
                      style={{
                        position: 'absolute',
                        left: `${imageBounds.left}px`,
                        top: `${imageBounds.top}px`,
                        width: `${imageBounds.width}px`,
                        height: `${imageBounds.height}px`,
                      }}
                    >
                      {/* Darkened overlay outside the crop box */}
                      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: `${cropArea.y}px`, background: 'rgba(0,0,0,0.6)' }} />
                      <div style={{ position: 'absolute', left: 0, bottom: 0, right: 0, height: `${imageBounds.height - (cropArea.y + cropArea.height)}px`, background: 'rgba(0,0,0,0.6)' }} />
                      <div style={{ position: 'absolute', left: 0, top: `${cropArea.y}px`, width: `${cropArea.x}px`, height: `${cropArea.height}px`, background: 'rgba(0,0,0,0.6)' }} />
                      <div style={{ position: 'absolute', right: 0, top: `${cropArea.y}px`, width: `${imageBounds.width - (cropArea.x + cropArea.width)}px`, height: `${cropArea.height}px`, background: 'rgba(0,0,0,0.6)' }} />

                      {/* The Crop Box */}
                      <div
                        className="absolute border border-yellow-500 cursor-move"
                        style={{
                          left: `${cropArea.x}px`,
                          top: `${cropArea.y}px`,
                          width: `${cropArea.width}px`,
                          height: `${cropArea.height}px`,
                          boxShadow: '0 0 0 4000px rgba(0,0,0,0.1)',
                        }}
                        onMouseDown={(e) => handleDragStart(e, 'move')}
                      >
                        {/* 3x3 Grid lines inside */}
                        <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                          <div className="border-r border-dashed border-white border-b" />
                          <div className="border-r border-dashed border-white border-b" />
                          <div className="border-b border-white" />
                          <div className="border-r border-dashed border-white border-b" />
                          <div className="border-r border-dashed border-white border-b" />
                          <div className="border-b border-white" />
                          <div className="border-r border-dashed border-white" />
                          <div className="border-r border-dashed border-white" />
                          <div />
                        </div>

                        {/* Edge resize lines */}
                        <div className="absolute -top-1 left-2 right-2 h-2.5 cursor-n-resize" onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'n'); }} />
                        <div className="absolute -bottom-1.5 left-2 right-2 h-2.5 cursor-s-resize" onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 's'); }} />
                        <div className="absolute -left-1 top-2 bottom-2 w-2.5 cursor-w-resize" onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'w'); }} />
                        <div className="absolute -right-1.5 top-2 bottom-2 w-2.5 cursor-e-resize" onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'e'); }} />

                        {/* Corner handles (L-shaped visual indicators) */}
                        <div 
                          className="absolute -top-1.5 -left-1.5 w-4 h-4 cursor-nw-resize flex"
                          onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'nw'); }}
                        >
                          <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-yellow-500" />
                        </div>
                        <div 
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 cursor-ne-resize"
                          onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'ne'); }}
                        >
                          <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-yellow-500" />
                        </div>
                        <div 
                          className="absolute -bottom-1.5 -left-1.5 w-4 h-4 cursor-sw-resize"
                          onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'sw'); }}
                        >
                          <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-yellow-500" />
                        </div>
                        <div 
                          className="absolute -bottom-1.5 -right-1.5 w-4 h-4 cursor-se-resize"
                          onMouseDown={(e) => { e.stopPropagation(); handleDragStart(e, 'se'); }}
                        >
                          <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-yellow-500" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setScale(Math.max(0.5, scale - 0.1))}
                    >
                      <ZoomOut size={16} />
                    </Button>
                    <span className="text-sm font-semibold text-zinc-300 min-w-[50px] text-center">
                      {Math.round(scale * 100)}%
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setScale(Math.min(3, scale + 0.1))}
                    >
                      <ZoomIn size={16} />
                    </Button>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setRotation((rotation + 90) % 360)}
                      className="flex items-center gap-1 text-xs"
                    >
                      <RotateCw size={14} />
                      Rotate
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => adjustCropSize(-25)}
                      className="text-xs"
                    >
                      Smaller
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => adjustCropSize(25)}
                      className="text-xs"
                    >
                      Larger
                    </Button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setSelectedFile(null)}
                    className="flex-1"
                  >
                    Choose Different Image
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={handleCrop}
                    isLoading={isProcessing}
                    className="flex-1 flex items-center justify-center gap-2 bg-yellow-500 hover:bg-yellow-400 text-black font-bold"
                  >
                    <Check size={18} />
                    Apply Crop
                  </Button>
                </div>
              </div>
            )}
          </div>
          <canvas ref={canvasRef} className="hidden" />
      </div>
    </div>
  );
}

export const ImageCropper = memo(ImageCropperComponent);