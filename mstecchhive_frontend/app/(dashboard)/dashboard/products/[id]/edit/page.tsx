'use client';

import React, { useState, useEffect } from 'react';
import { productService, uploadService } from '@/lib/services';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Save, Upload, X, Plus, Loader2 } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { logger } from '@/utils/logger';

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formData, setFormData] = useState<{
    name: string;
    description: string;
    longDescription: string;
    image: string;
    galleryImages: string[];
    price: number | undefined;
    currency: 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED';
        category: 'Featured Products' | 'Health Softwares' | 'Billing Software' | 'Coming Soon';
    features: string[];
    tags: string[];
    purchaseLink: string;
    demoLink: string;
    documentationLink: string;
    featured: boolean;
    status: 'active' | 'inactive' | 'coming-soon';
    order: number;
  }>({
    name: '',
    description: '',
    longDescription: '',
    image: '',
    galleryImages: [],
    price: undefined,
    currency: 'USD',
    category: 'Featured Products',
    features: [''],
    tags: [''],
    purchaseLink: '',
    demoLink: '',
    documentationLink: '',
    featured: false,
    status: 'active',
    order: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchProduct();
  }, [productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const product = await productService.getProduct(productId);
      if (product) {
        setFormData({
          name: product.name || '',
          description: product.description || '',
          longDescription: product.longDescription || '',
          image: product.image || '',
          galleryImages: product.galleryImages || [],
          price: product.price,
          currency: product.currency || 'USD',
          category: product.category || 'Software',
          features: product.features && product.features.length > 0 ? product.features : [''],
          tags: product.tags && product.tags.length > 0 ? product.tags : [''],
          purchaseLink: product.purchaseLink || '',
          demoLink: product.demoLink || '',
          documentationLink: product.documentationLink || '',
          featured: product.featured || false,
          status: product.status || 'active',
          order: product.order || 0,
        });
      }
    } catch (error) {
      logger.error('Error fetching product:', error);
      alert('Failed to load product');
      router.push('/dashboard/products');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const response = await uploadService.uploadImage(file);
      if (response && response.data && response.data.url) {
        setFormData({ ...formData, image: response.data.url });
        setErrors({ ...errors, image: '' });
      }
    } catch (error: any) {
      logger.error('Error uploading image:', error);
      setErrors({ ...errors, image: 'Failed to upload image' });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      setUploadingImage(true);
      const uploadPromises = Array.from(files).map(file => uploadService.uploadImage(file));
      const responses = await Promise.all(uploadPromises);
      const urls = responses
        .map(res => res?.data?.url)
        .filter((url): url is string => Boolean(url));
      
      setFormData({
        ...formData,
        galleryImages: [...formData.galleryImages, ...urls],
      });
    } catch (error: any) {
      logger.error('Error uploading gallery images:', error);
      alert('Failed to upload some images');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.description.trim()) newErrors.description = 'Description is required';
    if (!formData.image) newErrors.image = 'Image is required';
    
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);

    try {
      const data = {
        ...formData,
        features: formData.features.filter((f) => f.trim() !== ''),
        tags: formData.tags.filter((t) => t.trim() !== ''),
        order: Number(formData.order) || 0,
        price: formData.price !== undefined ? Number(formData.price) : undefined,
      };

      await productService.updateProduct(productId, data);
      router.push('/dashboard/products');
    } catch (error: any) {
      logger.error('Error updating product:', error);
      alert(error.response?.data?.error || 'Failed to update product');
    } finally {
      setSaving(false);
    }
  };

  const addFeature = () => {
    setFormData({
      ...formData,
      features: [...formData.features, ''],
    });
  };

  const updateFeature = (index: number, value: string) => {
    const newFeatures = [...formData.features];
    newFeatures[index] = value;
    setFormData({ ...formData, features: newFeatures });
  };

  const removeFeature = (index: number) => {
    setFormData({
      ...formData,
      features: formData.features.filter((_, i) => i !== index),
    });
  };

  const addTag = () => {
    setFormData({
      ...formData,
      tags: [...formData.tags, ''],
    });
  };

  const updateTag = (index: number, value: string) => {
    const newTags = [...formData.tags];
    newTags[index] = value;
    setFormData({ ...formData, tags: newTags });
  };

  const removeTag = (index: number) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((_, i) => i !== index),
    });
  };

  const removeGalleryImage = (index: number) => {
    setFormData({
      ...formData,
      galleryImages: formData.galleryImages.filter((_, i) => i !== index),
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <Link
        href="/dashboard/products"
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors group"
      >
        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
        Back to Products
      </Link>

      <div className="bg-card border border-border rounded-3xl p-8 md:p-12">
        <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground mb-2">
          Edit Product
        </h1>
        <p className="text-muted-foreground mb-8">
          Update product information
        </p>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Name */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: '' });
              }}
              placeholder="e.g., AI Analytics Dashboard"
              className={`w-full px-5 py-4 bg-background border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                errors.name ? 'border-red-500' : 'border-border focus:border-primary'
              }`}
            />
            {errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Short Description *
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => {
                setFormData({ ...formData, description: e.target.value });
                if (errors.description) setErrors({ ...errors, description: '' });
              }}
              placeholder="Brief description of the product"
              className={`w-full px-5 py-4 bg-background border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary transition-all ${
                errors.description ? 'border-red-500' : 'border-border focus:border-primary'
              }`}
            />
            {errors.description && <p className="text-sm text-red-500 mt-1">{errors.description}</p>}
          </div>

          {/* Long Description */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Long Description
            </label>
            <textarea
              rows={6}
              value={formData.longDescription}
              onChange={(e) => setFormData({ ...formData, longDescription: e.target.value })}
              placeholder="Detailed description of the product"
              className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
            />
          </div>

          {/* Image */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Main Image *
            </label>
            {formData.image ? (
              <div className="relative w-full aspect-video rounded-xl overflow-hidden border-2 border-border mb-4">
                <Image src={formData.image} alt="Product" fill className="object-cover" />
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, image: '' })}
                  className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            ) : null}
            <label className="flex items-center justify-center gap-3 px-6 py-4 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
              <Upload size={20} className="text-muted-foreground" />
              <span className="text-muted-foreground">
                {uploadingImage ? 'Uploading...' : formData.image ? 'Change Image' : 'Upload Image'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
            {errors.image && <p className="text-sm text-red-500 mt-1">{errors.image}</p>}
          </div>

          {/* Gallery Images */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Gallery Images
            </label>
            {formData.galleryImages.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {formData.galleryImages.map((url, index) => (
                  <div key={index} className="relative aspect-square rounded-xl overflow-hidden border-2 border-border">
                    <Image src={url} alt={`Gallery ${index + 1}`} fill className="object-cover" />
                    <button
                      type="button"
                      onClick={() => removeGalleryImage(index)}
                      className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="flex items-center justify-center gap-3 px-6 py-4 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary transition-colors">
              <Upload size={20} className="text-muted-foreground" />
              <span className="text-muted-foreground">
                {uploadingImage ? 'Uploading...' : 'Add Gallery Images'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleGalleryUpload}
                disabled={uploadingImage}
                className="hidden"
              />
            </label>
          </div>

          {/* Price & Currency */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Price
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: e.target.value ? parseFloat(e.target.value) : undefined })}
                placeholder="0.00"
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Currency
              </label>
              <select
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value as any })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="INR">INR</option>
                <option value="AED">AED</option>
              </select>
            </div>
          </div>

          {/* Category & Status */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Category *
              </label>
              <select
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                <option value="Featured Products">Featured Products</option>
                <option value="Health Softwares">Health Softwares</option>
                <option value="Billing Software">Billing Software</option>
                <option value="Coming Soon">Coming Soon</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="coming-soon">Coming Soon</option>
              </select>
            </div>
          </div>

          {/* Features */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Features
            </label>
            <div className="space-y-3">
              {formData.features.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={feature}
                    onChange={(e) => updateFeature(index, e.target.value)}
                    placeholder={`Feature ${index + 1}`}
                    className="flex-1 px-5 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(index)}
                    className="px-4 py-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addFeature}
                className="flex items-center gap-2 px-4 py-3 bg-muted hover:bg-muted/80 rounded-xl transition-colors text-muted-foreground"
              >
                <Plus size={18} />
                Add Feature
              </button>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
              Tags
            </label>
            <div className="space-y-3">
              {formData.tags.map((tag, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="text"
                    value={tag}
                    onChange={(e) => updateTag(index, e.target.value)}
                    placeholder={`Tag ${index + 1}`}
                    className="flex-1 px-5 py-3 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => removeTag(index)}
                    className="px-4 py-3 bg-red-500/10 text-red-500 rounded-xl hover:bg-red-500/20 transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addTag}
                className="flex items-center gap-2 px-4 py-3 bg-muted hover:bg-muted/80 rounded-xl transition-colors text-muted-foreground"
              >
                <Plus size={18} />
                Add Tag
              </button>
            </div>
          </div>

          {/* Links */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Purchase Link
              </label>
              <input
                type="url"
                value={formData.purchaseLink}
                onChange={(e) => setFormData({ ...formData, purchaseLink: e.target.value })}
                placeholder="https://..."
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Demo Link
              </label>
              <input
                type="url"
                value={formData.demoLink}
                onChange={(e) => setFormData({ ...formData, demoLink: e.target.value })}
                placeholder="https://..."
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Documentation Link
              </label>
              <input
                type="url"
                value={formData.documentationLink}
                onChange={(e) => setFormData({ ...formData, documentationLink: e.target.value })}
                placeholder="https://..."
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Featured & Order */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="featured"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="w-5 h-5 rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="featured" className="text-sm font-bold text-foreground uppercase tracking-wider cursor-pointer">
                Featured Product
              </label>
            </div>
            <div>
              <label className="block text-sm font-bold text-foreground mb-3 uppercase tracking-wider">
                Display Order
              </label>
              <input
                type="number"
                value={formData.order}
                onChange={(e) => setFormData({ ...formData, order: parseInt(e.target.value) || 0 })}
                className="w-full px-5 py-4 bg-background border-2 border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center gap-4 pt-6 border-t border-border">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-8 py-4 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all disabled:opacity-50"
            >
              <Save size={20} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            <Link
              href="/dashboard/products"
              className="px-8 py-4 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-bold transition-all"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}


// cache bust
