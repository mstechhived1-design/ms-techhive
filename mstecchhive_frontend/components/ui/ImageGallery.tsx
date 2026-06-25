'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence, Reorder } from 'framer-motion';
import { X, Upload, Plus, GripVertical, Eye, Trash2 } from 'lucide-react';
import { Button } from './Button';
import { ImageCropper } from './ImageCropper';

interface ImageGalleryProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  onImageUpload: (file: File) => Promise<string>;
  maxImages?: number;
  title?: string;
  description?: string;
  allowReorder?: boolean;
  cropAspectRatio?: number;
}

export function ImageGallery({
  images,
  onImagesChange,
  onImageUpload,
  maxImages = 10,
  title = "Gallery Images",
  description = "Add images to showcase your work",
  allowReorder = true,
  cropAspectRatio
}: ImageGalleryProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [draggedOver, setDraggedOver] = useState(false);
  const [fileQueue, setFileQueue] = useState<File[]>([]);
  const [currentFile, setCurrentFile] = useState<File | null>(null);

  const handleFileSelect = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const validFiles: File[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file.type.startsWith('image/')) {
        alert(`Skipped non-image file: ${file.name}`);
        continue;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert(`Skipped ${file.name}: must be less than 10MB`);
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length > 0) {
      setFileQueue(validFiles);
      setCurrentFile(validFiles[0]);
      setShowCropper(true);
    }
  }, []);

  const handleCrop = useCallback(async (croppedFile: File) => {
    if (images.length >= maxImages) {
      alert(`Maximum ${maxImages} images allowed`);
      setFileQueue([]);
      setCurrentFile(null);
      setShowCropper(false);
      return;
    }

    setIsUploading(true);
    let updatedImages = [...images];
    try {
      const imageUrl = await onImageUpload(croppedFile);
      updatedImages = [...images, imageUrl];
      onImagesChange(updatedImages);
    } catch (error) {
      console.error('Error uploading image:', error);
      alert('Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
    }

    // Process next file in queue
    setFileQueue((prevQueue) => {
      const nextQueue = prevQueue.slice(1);
      if (nextQueue.length > 0 && updatedImages.length < maxImages) {
        setCurrentFile(nextQueue[0]);
        setShowCropper(true);
      } else {
        setCurrentFile(null);
        setShowCropper(false);
      }
      return nextQueue;
    });
  }, [images, maxImages, onImageUpload, onImagesChange]);

  const handleRemoveImage = useCallback((index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
  }, [images, onImagesChange]);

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

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-2">
          {title}
        </label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>

      {/* Upload Area */}
      {images.length < maxImages && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
            draggedOver
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/30'
          }`}
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.multiple = true;
            input.accept = 'image/*';
            input.onchange = (e) => {
              const target = e.target as HTMLInputElement;
              handleFileSelect(target.files);
            };
            input.click();
          }}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              {isUploading ? (
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              ) : (
                <Upload className="text-primary" size={24} />
              )}
            </div>
            <div>
              <p className="font-bold text-foreground mb-1">
                {isUploading ? 'Uploading...' : 'Add Gallery Image'}
              </p>
              <p className="text-sm text-muted-foreground">
                Drop image here or click to browse ({images.length}/{maxImages})
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Image Grid */}
      {images.length > 0 && (
        <div className="space-y-4">
          {allowReorder ? (
            <Reorder.Group
              axis="y"
              values={images}
              onReorder={onImagesChange}
              className="space-y-3"
            >
              {images.map((image, index) => (
                <Reorder.Item
                  key={image}
                  value={image}
                  className="bg-muted/50 border border-border rounded-xl p-4 cursor-grab active:cursor-grabbing"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3">
                      <GripVertical className="text-muted-foreground" size={16} />
                      <div className="w-16 h-16 rounded-lg overflow-hidden border border-border bg-background">
                        <img
                          src={image}
                          alt={`Gallery ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    
                    <div className="flex-1">
                      <p className="font-medium text-foreground">Image {index + 1}</p>
                      <p className="text-sm text-muted-foreground">Gallery image</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setPreviewImage(image)}
                      >
                        <Eye size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRemoveImage(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {images.map((image, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative group aspect-square rounded-xl overflow-hidden border border-border bg-background"
                >
                  <img
                    src={image}
                    alt={`Gallery ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setPreviewImage(image)}
                      className="bg-background/90 hover:bg-background"
                    >
                      <Eye size={16} />
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRemoveImage(index)}
                      className="bg-background/90 hover:bg-background text-destructive hover:text-destructive"
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Image Cropper Modal */}
      <ImageCropper
        isOpen={showCropper}
        onClose={() => {
          setShowCropper(false);
          setFileQueue([]);
          setCurrentFile(null);
        }}
        onCrop={handleCrop}
        aspectRatio={cropAspectRatio}
        title="Crop Gallery Image"
        initialFile={currentFile}
      />

      {/* Image Preview Modal */}
      <AnimatePresence>
        {previewImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setPreviewImage(null)}
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="relative max-w-4xl max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={previewImage}
                alt="Preview"
                className="w-full h-full object-contain rounded-2xl"
              />
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center transition-colors"
              >
                <X size={20} />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}