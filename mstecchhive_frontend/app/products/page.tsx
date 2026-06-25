'use client';

import React from 'react';
import ProductsHero from '@/components/products/ProductsHero';
import ProductsList from '@/components/products/ProductsList';
import { motion, AnimatePresence } from 'framer-motion';

export default function ProductsPage() {
  return (
    <main className="min-h-screen pt-12 sm:pt-20">
      <AnimatePresence mode="wait">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Section 1: Hero */}
          <ProductsHero />
          
          {/* Section 2: Products List */}
          <ProductsList />
        </motion.div>
      </AnimatePresence>
    </main>
  );
}

