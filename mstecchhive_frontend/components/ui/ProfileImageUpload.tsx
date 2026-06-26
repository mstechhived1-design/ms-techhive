'use client';

import React, { useState, useRef, useCallback, useMemo, memo } from 'react';
import { Upload, Camera, User, Edit3 } from 'lucide-react';
import { Button } from './Button';
import { ImageCropper } from './ImageCropper';

interface ProfileImageUploadProps {
  currentImage?: string;
  onImageChange: (file: File) => Promise<void>;
  isUploading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  error?: string;
}

const sizeClasses = {
  sm: 'w-20 h-20',
  md: 'w-32 h-32',
  lg: 'w-40 h-40'
};

function ProfileImageUploadComponent({
  currentImage,
  onImageChange,
  isUploading = false,
  size = 'md',
  label = "Profile Photo",
  error
}: ProfileImageUploadProps) {
  const [showCropper, setShowCropper] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [draggedOver, setDraggedOver] = useState(false);

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert('Image size must be less than 5MB');
      return;
    }

    // Set the file and show cropper immediately
    setSelectedFile(file);
    setShowCropper(true);
  }, []);

  const handleCrop = useCallback(async (croppedFile: File) => {
    try {
      await onImageChange(croppedFile);
      setShowCropper(false);
      setSelectedFile(null);
    } catch (error) {
      console.error('Error uploading profile image:', error);
      alert('Failed to upload image. Please try again.');
    }
  }, [onImageChange]);

  const handleCloseCropper = useCallback(() => {
    setShowCropper(false);
    setSelectedFile(null);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(false);
    const files = e.dataTransfer.files;
    handleFileSelect(files);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDraggedOver(false);
  }, []);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const triggerFileSelect = useCallback(() => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    fileInputRef.current?.click();
  }, []);

  return (
    <div ref={containerRef} className="space-y-4 relative">
      {/* Label */}
      <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground">
        {label}
      </label>

      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />

      <div className="flex items-start gap-6">
        {/* Profile Image Preview */}
        <div className="relative group">
          <div
            className={`${sizeClasses[size]} rounded-2xl overflow-hidden border-2 border-primary/30 ring-4 ring-primary/10 group-hover:ring-primary/20 transition-all relative ${
              draggedOver ? 'ring-primary/40 border-primary/60' : ''
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            {currentImage ? (
              <img
                src={currentImage}
                alt="Profile"
                className="w-full h-full object-cover"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (target.src !== `${window.location.origin}/images/hero-character.png`) {
                    target.src = '/images/hero-character.png';
                  }
                }}
              />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <User className="text-muted-foreground" size={size === 'sm' ? 24 : size === 'md' ? 32 : 40} />
              </div>
            )}

            {/* Upload Overlay */}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <button
                type="button"
                onClick={triggerFileSelect}
                disabled={isUploading}
                className="w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground flex items-center justify-center transition-colors disabled:opacity-50"
              >
                {isUploading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>
                ) : (
                  <Camera size={18} />
                )}
              </button>
            </div>

            {/* Drag Overlay */}
            {draggedOver && (
              <div className="absolute inset-0 bg-primary/20 border-2 border-dashed border-primary flex items-center justify-center">
                <Upload className="text-primary" size={24} />
              </div>
            )}
          </div>
        </div>

        {/* Upload Controls */}
        <div className="flex-1 space-y-3">
          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              onClick={triggerFileSelect}
              disabled={isUploading}
              className="flex items-center gap-2"
            >
              {isUploading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                  Uploading...
                </>
              ) : (
                <>
                  <Upload size={18} />
                  {currentImage ? 'Change Photo' : 'Upload Photo'}
                </>
              )}
            </Button>
            
            <p className="text-xs text-muted-foreground">
              Drag and drop or click to upload. JPG, PNG up to 5MB.
            </p>
          </div>

          {/* Tips */}
          <div className="bg-muted/50 border border-border rounded-xl p-3">
            <div className="flex items-start gap-2">
              <Edit3 className="text-primary shrink-0 mt-0.5" size={14} />
              <div className="text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Photo Tips:</p>
                <ul className="space-y-1">
                  <li>• Use a clear, well-lit photo</li>
                  <li>• Face should be clearly visible</li>
                  <li>• Square aspect ratio works best</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div
          className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-xl text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {error}
        </div>
      )}

      {/* Image Cropper Modal */}
      <ImageCropper
        isOpen={showCropper}
        onClose={handleCloseCropper}
        onCrop={handleCrop}
        aspectRatio={1}
        title="Crop Profile Photo"
        initialFile={selectedFile}
        triggerRef={containerRef}
      />
    </div>
  );
}

// Memoize component to prevent unnecessary re-renders
export const ProfileImageUpload = memo(ProfileImageUploadComponent);