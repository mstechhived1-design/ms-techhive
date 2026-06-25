'use client';

import React, { useEffect, useState } from 'react';
import { productService, type Product } from '@/lib/services';
import { Plus, Edit, Trash2, Package, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { logger } from '@/utils/logger';

import { Skeleton } from '@/components/ui/skeleton';

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, [filter]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filter !== 'all') {
        params.status = filter;
      }
      const response = await productService.getProducts(params);
      if (response && response.success && response.data) {
        setProducts(response.data);
      }
    } catch (error) {
      logger.error('Error fetching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await productService.deleteProduct(id);
      fetchProducts();
      setDeleteConfirm(null);
    } catch (error) {
      logger.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'Software': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
      'SaaS': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
      'Mobile App': 'bg-teal-500/10 text-teal-500 border-teal-500/20',
      'Web App': 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20',
      'API': 'bg-orange-500/10 text-orange-500 border-orange-500/20',
      'Plugin': 'bg-green-500/10 text-green-500 border-green-500/20',
      'Template': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
      'Tool': 'bg-pink-500/10 text-pink-500 border-pink-500/20',
      'Other': 'bg-gray-500/10 text-gray-500 border-gray-500/20',
    };
    return colors[category] || colors['Other'];
  };

  const LoadingSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="bg-card border border-border rounded-2xl overflow-hidden space-y-4 pb-6">
          <Skeleton className="aspect-video w-full" />
          <div className="px-6 space-y-3">
            <Skeleton className="h-6 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-full rounded-md" />
            <Skeleton className="h-5 w-24 rounded-md" />
            <div className="pt-4 border-t border-border flex gap-2">
              <Skeleton className="h-10 flex-1 rounded-lg" />
              <Skeleton className="h-10 flex-1 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Products
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage your products and offerings
          </p>
        </div>
        <Link
          href="/dashboard/products/new"
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-colors"
        >
          <Plus size={16} />
          <span>Add New Product</span>
        </Link>
      </div>

        {/* Filters */}
        <div className="flex gap-2 flex-wrap">
          {(['all', 'active', 'inactive', 'coming-soon'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                filter === status
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
            </button>
          ))}
        </div>


      {/* Products Grid */}
      {loading ? (
        <LoadingSkeleton />
      ) : products.length === 0 ? (
        <div className="text-center py-12 bg-card border border-border rounded-2xl">
          <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No products found</p>
          <Link
            href="/dashboard/products/new"
            className="inline-flex items-center gap-2 mt-4 text-primary hover:underline"
          >
            <Plus size={16} />
            Create your first product
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <div
              key={product._id}
              className="bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 transition-all duration-300 group"
            >
              {/* Image */}
              <div className="relative aspect-video overflow-hidden bg-zinc-900">
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" />
                
                {/* Badges */}
                <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${getCategoryColor(product.category)}`}>
                    {product.category}
                  </span>
                  {product.featured && (
                    <span className="px-3 py-1 rounded-full bg-primary/20 border border-primary/40 backdrop-blur-md text-xs font-bold text-primary">
                      Featured
                    </span>
                  )}
                </div>

                {/* Status Badge */}
                <div className="absolute bottom-3 right-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border backdrop-blur-md ${
                    product.status === 'active' 
                      ? 'bg-green-500/20 text-green-500 border-green-500/40'
                      : product.status === 'coming-soon'
                      ? 'bg-yellow-500/20 text-yellow-500 border-yellow-500/40'
                      : 'bg-gray-500/20 text-gray-500 border-gray-500/40'
                  }`}>
                    {product.status}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-xl font-black tracking-tighter text-foreground mb-2 line-clamp-1">
                  {product.name}
                </h3>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                  {product.description}
                </p>

                {/* Price */}
                {product.price !== undefined && (
                  <div className="mb-4">
                    <span className="text-lg font-black text-primary">
                      {product.currency || 'USD'} {product.price === 0 ? 'Free' : product.price.toFixed(2)}
                    </span>
                  </div>
                )}

                {/* Links */}
                <div className="flex items-center gap-2 mb-4">
                  {product.purchaseLink && (
                    <a
                      href={product.purchaseLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                      title="Purchase Link"
                    >
                      <ExternalLink size={16} className="text-muted-foreground" />
                    </a>
                  )}
                  {product.demoLink && (
                    <a
                      href={product.demoLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                      title="Demo Link"
                    >
                      <ExternalLink size={16} className="text-muted-foreground" />
                    </a>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-4 border-t border-border">
                  <Link
                    href={`/dashboard/products/${product._id}/edit`}
                    className="flex-1 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <Edit size={16} />
                    Edit
                  </Link>
                  <button
                    onClick={() => setDeleteConfirm(product._id)}
                    className="px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-foreground mb-4">Delete Product?</h3>
            <p className="text-muted-foreground mb-6">
              Are you sure you want to delete this product? This action cannot be undone.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2 bg-muted hover:bg-muted/80 text-foreground rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-medium transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// cache bust
