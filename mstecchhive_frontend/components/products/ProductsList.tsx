'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import { productService, type Product } from '@/lib/services';
import { 
  ExternalLink, 
  Sparkles, 
  Zap,
  Loader2,
  Eye
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { logger } from '@/utils/logger';

export default function ProductsList() {
  const { t } = useLanguage();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params: any = {};
      
      // Handle category filtering
      if (selectedCategory === 'all') {
        // Show all active products
        params.status = 'active';
      } else if (selectedCategory === 'Featured Products') {
        // Show featured products
        params.featured = true;
        params.status = 'active';
      } else if (selectedCategory === 'Coming Soon') {
        // Show coming soon products
        params.status = 'coming-soon';
      } else {
        // Filter by category
        params.category = selectedCategory;
        params.status = 'active';
      }
      
      const response = await productService.getProducts(params);
      if (response && response.success && response.data) {
        setProducts(response.data);
      }
    } catch (error: any) {
      logger.error('Error fetching products:', error);
      // Handle rate limit errors gracefully
      if (error?.message?.toLowerCase().includes('rate limit')) {
        // Keep existing products if available, or show empty state
        if (products.length === 0) {
          setProducts([]);
        }
      } else {
        setProducts([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    'all',
    'Featured Products',
    'Health Softwares',
    'Billing Software',
    'Coming Soon'
  ];

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Featured Products': 'from-primary/20 to-primary/30 border-primary/40',
      'Health Softwares': 'from-green-500/20 to-emerald-500/20 border-green-500/30',
      'Billing Software': 'from-blue-500/20 to-cyan-500/20 border-blue-500/30',
      'Coming Soon': 'from-yellow-500/20 to-amber-500/20 border-yellow-500/30',
    };
    return colors[category] || colors['Featured Products'];
  };

  if (loading) {
    return (
      <div className="container mx-auto px-2 sm:px-6 py-12 sm:py-20">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-2 sm:px-6 pb-12 sm:pb-40">
      {/* Category Filters */}
      <div className="flex flex-wrap gap-3 mb-12 justify-center">
        {categories.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-6 py-3 rounded-full font-bold text-sm transition-all duration-200 ${
              selectedCategory === category
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {category === 'all' ? t('allProducts') : category}
          </button>
        ))}
      </div>

      {/* Products Grid */}
      {products.length === 0 ? (
        <div className="text-center py-20">
          <Sparkles className="w-16 h-16 text-muted-foreground mx-auto mb-6 opacity-50" />
          <h3 className="text-2xl font-bold text-foreground mb-2">{t('noProductsFound')}</h3>
          <p className="text-muted-foreground">
            {selectedCategory === 'all' 
              ? t('noProductsAvailable')
              : t('noProductsInCategory').replace('{category}', selectedCategory)}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {products.map((product, index) => (
            <motion.div
              key={product._id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group relative bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300 hover:shadow-2xl hover:shadow-primary/10"
            >
              {/* Image Container */}
              <div className="relative aspect-video overflow-hidden bg-zinc-900">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-300" />
                
                {/* Category Badge */}
                <div className={`absolute top-4 left-4 px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border ${getCategoryColor(product.category)}`}>
                  {product.category}
                </div>

                {/* Featured Badge */}
                {product.featured && (
                  <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-primary/20 border border-primary/40 backdrop-blur-md">
                    <Zap className="w-3 h-3 text-primary" />
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="p-4 sm:p-6">
                <h3 className="text-xl font-black tracking-tighter text-foreground mb-2 group-hover:text-primary transition-colors">
                  {product.name}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2 leading-relaxed">
                  {product.description}
                </p>

                {/* Price */}
                {product.price !== undefined && (
                  <div className="mb-4">
                    <span className="text-2xl font-black text-primary">
                      {product.currency || 'USD'} {product.price === 0 ? t('free') : product.price.toFixed(2)}
                    </span>
                  </div>
                )}

                {/* Features */}
                {product.features && product.features.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {product.features.slice(0, 3).map((feature, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-1 text-xs font-medium bg-muted/50 rounded-md text-muted-foreground"
                      >
                        {feature}
                      </span>
                    ))}
                    {product.features.length > 3 && (
                      <span className="px-2 py-1 text-xs font-medium bg-muted/50 rounded-md text-muted-foreground">
                        +{product.features.length - 3}
                      </span>
                    )}
                  </div>
                )}

                {/* Links */}
                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  <Link
                    href={`/products/${product._id}`}
                    className="flex items-center gap-2 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    <Eye size={16} />
                    {t('view') || 'View'}
                  </Link>
                  {product.purchaseLink && (
                    <a
                      href={product.purchaseLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink size={16} />
                      {t('purchase')}
                    </a>
                  )}
                  {product.demoLink && (
                    <a
                      href={product.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ExternalLink size={16} />
                      {t('demo')}
                    </a>
                  )}
                </div>
              </div>

              {/* Hover Effect Overlay */}
              <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/5 transition-colors duration-300 pointer-events-none" />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

