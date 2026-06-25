'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { employeeAuthService } from '@/lib/services/employeeAuth.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export default function UnifiedLoginPage() {
  const router = useRouter();
  const { login: adminLogin } = useAuth();
  const toast = useToast();
  
  // Auto-login if already authenticated
  useEffect(() => {
    const adminToken = localStorage.getItem('token');
    const employeeToken = localStorage.getItem('tracker_token') || localStorage.getItem('employeeToken');
    
    if (adminToken) {
      router.push('/dashboard');
    } else if (employeeToken) {
      router.push('/tracker/dashboard');
    }
  }, [router]);

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
    if (error) setError('');
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validate()) {
      return;
    }

    setIsLoading(true);
    try {
      // 1. Try admin login first
      let adminSuccess = false;
      try {
        await adminLogin(formData);
        adminSuccess = true;
      } catch (adminErr: any) {
        // If it's a database timeout, we might still want to try employee login as backup,
        // but if it's 401 Unauthorized, we proceed to employee login.
        console.warn('Admin authentication returned error, trying employee backend...', adminErr);
      }

      if (adminSuccess) {
        toast.success('Access Granted', 'Redirecting to dashboard...');
        router.push('/dashboard');
        return;
      }

      // 2. Try employee login fallback
      const res = await employeeAuthService.login(formData);
      if (res.success) {
        if (res.token) {
          localStorage.setItem('tracker_token', res.token);
          localStorage.setItem('tracker_user', JSON.stringify(res.data));
        }
        
        // If employee has admin role, redirect to admin dashboard, else to tracker dashboard
        if (res.data && (res.data as any).role === 'admin') {
          // Sync token as admin token as well
          if (res.token) {
            localStorage.setItem('token', res.token);
            localStorage.setItem('user', JSON.stringify(res.data));
          }
          toast.success('Access Granted', 'Redirecting to admin dashboard...');
          router.push('/dashboard');
        } else {
          toast.success('Access Granted', 'Redirecting to tracker dashboard...');
          router.push('/tracker/dashboard');
        }
      } else {
        setError((res as any).error || 'Invalid credentials');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-black py-8 sm:py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="bg-zinc-900/50 border border-yellow-500/20 rounded-3xl shadow-2xl p-6 sm:p-8 md:p-10 backdrop-blur-sm">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-yellow-500 mb-1">MS Tech Hive</h1>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-red-500/10 border border-red-500/20 text-red-500 px-4 py-3 rounded-2xl text-sm font-medium"
              >
                {error}
              </motion.div>
            )}

            <div>
              <Input
                label="Email Address"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                error={errors.email}
                placeholder="your@email.com"
                required
                className="bg-zinc-800 border-zinc-700 text-white placeholder-zinc-500 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
              />
            </div>

            <div>
              <Input
                label="Password"
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                error={errors.password}
                placeholder="Enter password"
                showPasswordToggle={true}
                required
                className="bg-zinc-800 border-zinc-700 text-white placeholder-zinc-500 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              className="w-full py-3.5 bg-yellow-500 text-black rounded-2xl font-bold text-base uppercase tracking-wider transition-all duration-200 hover:bg-yellow-400 active:scale-[0.98] disabled:opacity-50"
              isLoading={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In'}
            </Button>
          </form>

          {/* Links Footer */}
          <div className="mt-6 text-center flex flex-col gap-2">
            <Link
              href="/employee/forgot-password"
              className="text-xs font-semibold text-zinc-400 hover:text-yellow-500 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
}