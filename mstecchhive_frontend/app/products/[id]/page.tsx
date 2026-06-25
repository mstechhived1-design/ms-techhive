'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { productService, type Product } from '@/lib/services';
import { ArrowLeft, ExternalLink, Calendar, Package, Sparkles, Share2, QrCode, X } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useLanguage } from '@/contexts/LanguageContext';
import { logger } from '@/utils/logger';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useLanguage();
  const productId = params.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const data = await productService.getProduct(productId);
      setProduct(data);
    } catch (error: any) {
      logger.error('Error fetching product:', error);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product?.name || 'Product',
          text: product?.description || '',
          url: url,
        });
      } catch (error) {
        // User cancelled or error occurred
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(url);
        alert('Link copied to clipboard!');
      } catch (error) {
        logger.error('Failed to copy link:', error);
      }
    }
  };

  const generateQRCode = () => {
    const url = window.location.href;
    // Using a QR code API service
    return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;
  };

  const downloadQRCode = () => {
    const qrUrl = generateQRCode();
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `${product?.name || 'product'}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">{t('loading')}</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">{t('productNotFound') || 'Product not found'}</p>
          <Link
            href="/products"
            className="text-primary hover:underline"
          >
            {t('backToProducts') || 'Back to Products'}
          </Link>
        </div>
      </div>
    );
  }

  const allImages = [product.image, ...(product.galleryImages || [])].filter(Boolean);

  const bottomSection = (
    <>
      {/* Tags */}
      {product.tags && product.tags.length > 0 && (
        <div>
          <h3 className="text-xl font-bold text-foreground mb-4">{t('tags') || 'Tags'}</h3>
          <div className="flex flex-wrap gap-2">
            {product.tags.map((tag, index) => (
              <span
                key={index}
                className="px-3 py-1.5 text-sm font-medium bg-muted/50 rounded-lg text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border">
        {product.purchaseLink && (
          <a
            href={product.purchaseLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all"
          >
            <ExternalLink size={18} />
            {t('purchase')}
          </a>
        )}
        {product.demoLink && (
          <a
            href={product.demoLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-bold transition-all"
          >
            <ExternalLink size={18} />
            {t('demo')}
          </a>
        )}
        {product.documentationLink && (
          <a
            href={product.documentationLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-bold transition-all"
          >
            <ExternalLink size={18} />
            {t('documentation') || 'Documentation'}
          </a>
        )}
      </div>

      {/* Additional Info */}
      <div className="pt-6 border-t border-border space-y-4">
        <div className="flex items-center gap-3 text-sm">
          <Package size={18} className="text-muted-foreground" />
          <div>
            <p className="text-muted-foreground">{t('category') || 'Category'}</p>
            <p className="font-medium text-foreground">{product.category}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Calendar size={18} className="text-muted-foreground" />
          <div>
            <p className="text-muted-foreground">{t('createdAt') || 'Created'}</p>
            <p className="font-medium text-foreground">
              {new Date(product.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border sticky top-0 z-40 backdrop-blur-md bg-card/95 pt-20 sm:pt-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/products"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
            >
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              {t('backToProducts') || 'Back to Products'}
            </Link>
            <div className="flex items-center gap-3">
              <button
                onClick={handleShare}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                title={t('share') || 'Share'}
              >
                <Share2 size={18} className="text-muted-foreground" />
              </button>
              <button
                onClick={() => setShowQRCode(true)}
                className="p-2 hover:bg-muted rounded-lg transition-colors"
                title={t('qrCode') || 'QR Code'}
              >
                <QrCode size={18} className="text-muted-foreground" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="relative aspect-video rounded-2xl overflow-hidden bg-zinc-900 border border-border">
              <Image
                src={selectedImageIndex !== null ? allImages[selectedImageIndex] : product.image}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
              />
              {product.featured && (
                <div className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/40 backdrop-blur-md">
                  <Sparkles className="w-4 h-4 text-primary" />
                </div>
              )}
              {product.status === 'coming-soon' && (
                <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-yellow-500/20 border border-yellow-500/40 backdrop-blur-md text-xs font-bold text-yellow-500">
                  {t('comingSoon') || 'Coming Soon'}
                </div>
              )}
            </div>

            {/* Gallery Thumbnails */}
            {allImages.length > 1 && (
              <div className="grid grid-cols-4 gap-3">
                {allImages.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                      (selectedImageIndex ?? 0) === index
                        ? 'border-primary'
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      fill
                      className="object-cover"
                      sizes="(max-width: 1024px) 25vw, 12.5vw"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Section for Desktop */}
            <div className="hidden lg:flex flex-col space-y-6 pt-6">
              {bottomSection}
            </div>
          </div>

          {/* Product Details */}
          <div className="space-y-6">
            {/* Category & Status */}
            <div className="flex items-center gap-3 flex-wrap">
              <span className="px-3 py-1.5 rounded-full text-xs font-bold border bg-primary/10 text-primary border-primary/30">
                {product.category}
              </span>
              {product.status === 'coming-soon' && (
                <span className="px-3 py-1.5 rounded-full text-xs font-bold border bg-yellow-500/10 text-yellow-500 border-yellow-500/30">
                  {t('comingSoon') || 'Coming Soon'}
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground">
              {product.name}
            </h1>

            {/* Description */}
            <p className="text-lg text-muted-foreground leading-relaxed">
              {product.description}
            </p>

            {/* Long Description */}
            {product.longDescription && (
              <div className="prose prose-invert max-w-none">
                <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                  {product.longDescription}
                </p>
              </div>
            )}

            {/* Price */}
            {product.price !== undefined && (
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-primary">
                  {product.currency || 'USD'} {product.price === 0 ? t('free') : product.price.toFixed(2)}
                </span>
              </div>
            )}

            {/* Features */}
            {product.features && product.features.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-foreground mb-4">{t('features') || 'Features'}</h3>
                <ul className="space-y-2">
                  {product.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bottom Section for Mobile */}
            <div className="flex lg:hidden flex-col space-y-6">
              {bottomSection}
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      <AnimatePresence>
        {showQRCode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowQRCode(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-card border border-border rounded-2xl p-6 max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-foreground">{t('qrCode') || 'QR Code'}</h3>
                <button
                  onClick={() => setShowQRCode(false)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors"
                >
                  <X size={20} className="text-muted-foreground" />
                </button>
              </div>
              <div className="flex flex-col items-center gap-4">
                <img
                  src={generateQRCode()}
                  alt="QR Code"
                  className="w-64 h-64 border border-border rounded-lg"
                />
                <p className="text-sm text-muted-foreground text-center">
                  {t('qrCodeDescription') || 'Scan to view this product'}
                </p>
                <button
                  onClick={downloadQRCode}
                  className="px-6 py-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg font-medium transition-colors"
                >
                  {t('downloadQR') || 'Download QR Code'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

