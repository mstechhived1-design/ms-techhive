'use client';

import React, { useState } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { motion } from 'framer-motion';
import { Settings, Lock, Bell, User, Shield, CheckCircle } from 'lucide-react';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { employeeAuthService } from '@/lib/services';

export default function GeneralSettingsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Error', 'Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      await employeeAuthService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      toast.success('Success', 'Password updated successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      toast.error('Error', error.message || 'Failed to update password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background relative overflow-hidden">
        {/* Background Elements */}
        <div className="absolute top-1/4 right-1/4 w-[600px] h-[600px] bg-primary/5 blur-[150px] rounded-full -z-10 pointer-events-none" />
        
        <div className="container mx-auto px-4 sm:px-6 md:px-12 py-6 sm:py-8 md:py-12 relative z-10">
          <div className="mb-8 md:mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 font-bold text-[10px] text-primary uppercase tracking-[0.2em] mb-4">
              <Settings size={14} />
              Account Settings
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight text-foreground mb-3">
              General Settings
            </h1>
            <p className="text-lg text-muted-foreground font-medium">
              Manage your profile, notifications, and security
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
            {/* Sidebar Navigation */}
            <div className="space-y-2">
              <div className="p-4 bg-primary/10 border border-primary/20 rounded-2xl flex items-center gap-3 text-primary">
                <User size={20} />
                <span className="font-bold">Security & Password</span>
              </div>
              <div className="p-4 hover:bg-muted/50 rounded-2xl flex items-center gap-3 text-muted-foreground transition-colors cursor-pointer opacity-50">
                <Shield size={20} />
                <span className="font-bold">Privacy</span>
              </div>
              <div className="p-4 hover:bg-muted/50 rounded-2xl flex items-center gap-3 text-muted-foreground transition-colors cursor-pointer opacity-50">
                <Bell size={20} />
                <span className="font-bold">Notifications</span>
              </div>
            </div>

            {/* Content Area */}
            <div className="lg:col-span-2 space-y-8">
              {/* Change Password Section */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-border rounded-3xl p-6 md:p-8 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                    <Lock className="text-primary" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-foreground">Change Password</h2>
                    <p className="text-sm text-muted-foreground">Update your security credentials</p>
                  </div>
                </div>

                <form onSubmit={handlePasswordChange} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <Input
                        label="Current Password"
                        type="password"
                        value={passwordData.currentPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                        required
                        placeholder="Enter current password"
                        className="bg-background/50 border-border/50"
                      />
                    </div>
                    <div>
                      <Input
                        label="New Password"
                        type="password"
                        value={passwordData.newPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                        required
                        placeholder="Enter new password"
                        className="bg-background/50 border-border/50"
                      />
                    </div>
                    <div>
                      <Input
                        label="Confirm New Password"
                        type="password"
                        value={passwordData.confirmPassword}
                        onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                        required
                        placeholder="Confirm new password"
                        className="bg-background/50 border-border/50"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <Button
                      type="submit"
                      variant="primary"
                      isLoading={isLoading}
                      className="px-8"
                    >
                      Update Password
                    </Button>
                  </div>
                </form>
              </motion.div>

              {/* Mock Notification Settings */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-card border border-border rounded-3xl p-6 md:p-8 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                    <Bell className="text-primary" size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-foreground">Notifications</h2>
                    <p className="text-sm text-muted-foreground">Manage how you receive updates</p>
                  </div>
                </div>

                <div className="space-y-4">
                  {[
                    { title: 'Email Notifications', desc: 'Receive daily updates via email', enabled: true },
                    { title: 'Desktop Alerts', desc: 'Real-time browser notifications', enabled: false },
                    { title: 'OTP Alerts', desc: 'Notify when a password reset is requested', enabled: true }
                  ].map((item, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-background/50 border border-border/50 rounded-2xl">
                      <div>
                        <p className="font-bold text-foreground">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.desc}</p>
                      </div>
                      <div className={`w-12 h-6 rounded-full relative transition-colors ${item.enabled ? 'bg-primary' : 'bg-muted'}`}>
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${item.enabled ? 'left-7' : 'left-1'}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
        <ToastContainer toasts={toast.toasts} onClose={toast.removeToast} />
      </div>
    </ProtectedRoute>
  );
}

// cache bust
