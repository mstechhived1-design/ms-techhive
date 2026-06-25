'use client';

import React from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { PasswordResetOTPSection } from '@/components/admin/PasswordResetOTPSection';
import { Shield, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function SecurityOTPPage() {
  return (
    <ProtectedRoute>
      <div className="max-w-7xl mx-auto space-y-8 px-4 md:px-6 py-8">
        {/* Navigation & Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-4">
            <Link
              href="/dashboard/employees"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group mb-4"
            >
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              Back to Team Management
            </Link>
            <div className="flex items-center gap-4">
              <div className="p-4 rounded-3xl bg-primary/10 border border-primary/20 shadow-xl shadow-primary/5">
                <Shield className="text-primary w-8 h-8 md:w-10 md:h-10" />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground mb-2">
                  Security Hub
                </h1>
                <p className="text-muted-foreground text-lg font-medium">
                  Active authentication codes and administrative resets
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="relative">
          {/* Decorative background element */}
          <div className="absolute top-0 right-0 -z-10 w-96 h-96 bg-primary/5 blur-[100px] rounded-full pointer-events-none" />
          
          <PasswordResetOTPSection />
        </div>
      </div>
    </ProtectedRoute>
  );
}

// cache bust
