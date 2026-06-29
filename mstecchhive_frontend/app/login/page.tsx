'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth';
import { employeeAuthService } from '@/lib/services/employeeAuth.service';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { motion } from 'framer-motion';
import { useToast } from '@/components/ui/Toast';

export default function UnifiedLoginPage() {
  const router = useRouter();
  const { login: adminLogin, checkAuth } = useAuth();
  const toast = useToast();

  // Auto-login if already authenticated
  useEffect(() => {
    const adminToken = localStorage.getItem('token');
    const trackerToken = localStorage.getItem('tracker_token');
    const trackerUser = localStorage.getItem('tracker_user');

    if (adminToken) {
      router.push('/dashboard');
    } else if (trackerToken && trackerUser) {
      router.push('/tracker/dashboard');
    } else {
      // Clear orphaned tokens/users to prevent redirect loops
      if (trackerToken || trackerUser) {
        localStorage.removeItem('tracker_token');
        localStorage.removeItem('tracker_user');
        localStorage.removeItem('employeeToken');
        localStorage.removeItem('employee');
      }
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
      // Use unified employee/admin login endpoint
      const res = await employeeAuthService.login(formData);
      if (res.success) {
        if (res.token) {
          localStorage.setItem('tracker_token', res.token);
          localStorage.setItem('tracker_user', JSON.stringify(res.data));
        }

        if (res.data && (res.data as any).role === 'admin') {
          if (res.token) {
            localStorage.setItem('token', res.token);
            localStorage.setItem('user', JSON.stringify(res.data));
          }
          // Sync auth context state to prevent route flickers
          await checkAuth();
          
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
    <div className="min-h-screen flex items-center justify-center bg-black py-8 px-4 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-yellow-500/5 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="w-full max-w-[980px] relative z-10"
      >
        {/* Outer card */}
        <div className="flex flex-col md:flex-row rounded-3xl overflow-hidden shadow-[0_0_80px_rgba(0,0,0,0.9)] border border-white/5">

          {/* ── LEFT PANEL: Logo & Branding ── */}
          <div className="hidden md:flex md:w-[45%] flex-col items-center justify-center bg-gradient-to-br from-[#111111] via-[#161616] to-[#0d0d0d] px-10 py-20 relative overflow-hidden">
            {/* Decorative rings */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] h-[320px] rounded-full border border-yellow-500/10 pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[220px] h-[220px] rounded-full border border-yellow-500/8 pointer-events-none" />
            {/* Corner glows */}
            <div className="absolute -top-16 -left-16 w-56 h-56 bg-yellow-500/6 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-16 -right-16 w-56 h-56 bg-yellow-500/6 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col items-center text-center z-10">
              {/* Company Logo */}
              <motion.div
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
                className="mb-7 drop-shadow-[0_0_40px_rgba(212,175,55,0.3)]"
              >
                <Image
                  src="/payslip_logo.png"
                  alt="MS Tech Hive"
                  width={210}
                  height={140}
                  className="object-contain w-[170px] md:w-[210px] h-auto"
                  priority
                />
              </motion.div>

              {/* Divider */}
              <div className="w-14 h-px bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent mb-5" />

              {/* Welcome heading */}
              <h2 className="text-white text-xl md:text-2xl font-semibold tracking-wide mb-2">
                Welcome to MS Tech Hive
              </h2>
              <p className="text-zinc-400 text-sm max-w-[200px] leading-relaxed">
                Manage your attendance and profile efficiently.
              </p>

              {/* Tagline */}
              <div className="mt-6 px-4 py-1.5 rounded-full border border-yellow-500/25 bg-yellow-500/5">
                <span className="text-yellow-500/70 text-[10px] tracking-widest uppercase font-medium">
                  Automate Work. Accelerate Growth
                </span>
              </div>
            </div>
          </div>

          {/* ── RIGHT PANEL: Login Form ── */}
          <div className="flex-1 bg-[#1e1e1e] flex flex-col justify-center px-8 sm:px-12 py-12">
            <div className="w-full max-w-sm mx-auto">

              {/* Mobile-only logo (shown when left panel is hidden) */}
              <div className="flex md:hidden justify-center mb-8">
                <Image
                  src="/payslip_logo.png"
                  alt="MS Tech Hive"
                  width={140}
                  height={93}
                  className="object-contain"
                  priority
                />
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-1">
                Sign In
              </h1>
              <p className="text-zinc-500 text-sm mb-8">
                Enter your credentials to access your account
              </p>

              {/* Error message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-xl text-sm font-medium mb-6"
                >
                  {error}
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Dummy inputs to prevent Chrome autofill */}
                <input type="text" name="prevent_autofill_email" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />
                <input type="password" name="prevent_autofill_password" style={{ display: 'none' }} tabIndex={-1} aria-hidden="true" />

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
                    autoComplete="new-password"
                    className="bg-zinc-800/70 border-zinc-700 text-white placeholder-zinc-500 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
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
                    autoComplete="new-password"
                    className="bg-zinc-800/70 border-zinc-700 text-white placeholder-zinc-500 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500"
                  />
                </div>

                {/* Forgot password */}
                <div className="flex justify-end -mt-2">
                  <Link
                    href="/employee/forgot-password"
                    className="text-xs text-zinc-500 hover:text-yellow-500 transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full py-3.5 bg-yellow-500 text-black rounded-xl font-bold text-sm uppercase tracking-wider transition-all duration-200 hover:bg-yellow-400 active:scale-[0.98] disabled:opacity-50 mt-2"
                  isLoading={isLoading}
                >
                  {isLoading ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}