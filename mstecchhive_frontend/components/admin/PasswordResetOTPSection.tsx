'use client';

import React, { useEffect, useState } from 'react';
import { employeeService } from '@/lib/services';
import { motion } from 'framer-motion';
import { Shield, Clock, Mail, User, Copy, CheckCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface PasswordResetOTP {
  empId: string;
  name: string;
  email: string;
  otp: string;
  expiresAt: string;
}

export function PasswordResetOTPSection() {
  const [otps, setOtps] = useState<PasswordResetOTP[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedOTP, setCopiedOTP] = useState<string | null>(null);

  const fetchOTPs = async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await employeeService.getPasswordResetOTPs();
      setOtps(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load password reset OTPs');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOTPs();
    // Refresh every 30 seconds
    const interval = setInterval(fetchOTPs, 30000);
    return () => clearInterval(interval);
  }, []);

  const copyToClipboard = async (otp: string) => {
    try {
      await navigator.clipboard.writeText(otp);
      setCopiedOTP(otp);
      setTimeout(() => setCopiedOTP(null), 2000);
    } catch (err) {
      console.error('Failed to copy OTP:', err);
    }
  };

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date().getTime();
    const expires = new Date(expiresAt).getTime();
    const diff = expires - now;

    if (diff <= 0) return 'Expired';

    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    return `${minutes}m ${seconds}s`;
  };

  const [timeRemaining, setTimeRemaining] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    const updateTimers = () => {
      const newTimeRemaining: { [key: string]: string } = {};
      otps.forEach((otp) => {
        newTimeRemaining[otp.otp] = getTimeRemaining(otp.expiresAt);
      });
      setTimeRemaining(newTimeRemaining);
    };

    updateTimers();
    const interval = setInterval(updateTimers, 1000);
    return () => clearInterval(interval);
  }, [otps]);

  if (isLoading && otps.length === 0) {
    return (
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-8">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 md:p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
            <Shield className="text-primary" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-foreground">Password Reset OTPs</h2>
            <p className="text-sm text-muted-foreground">Active one-time passwords for employees</p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={fetchOTPs}
          className="flex items-center gap-2"
          disabled={isLoading}
        >
          <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-xl text-sm mb-6">
          {error}
        </div>
      )}

      {otps.length === 0 ? (
        <div className="text-center py-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
            <Shield className="text-muted-foreground" size={32} />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Active OTPs</h3>
          <p className="text-muted-foreground">
            There are no active password reset OTPs at the moment
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {otps.map((otp, index) => (
            <motion.div
              key={otp.otp}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-background border border-border rounded-xl p-4 sm:p-6 hover:border-primary/50 transition-colors"
            >
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <User size={16} className="text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Employee</p>
                      <p className="text-sm font-semibold text-foreground">
                        {otp.name} ({otp.empId})
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Mail size={16} className="text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Email</p>
                      <p className="text-sm font-medium text-foreground">{otp.email}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <p className="text-xs text-muted-foreground mb-2">OTP Code</p>
                    <div className="flex items-center justify-between gap-2">
                      <code className="text-3xl font-mono font-bold text-primary tracking-wider">
                        {otp.otp}
                      </code>
                      <button
                        onClick={() => copyToClipboard(otp.otp)}
                        className="p-2 rounded-lg hover:bg-primary/10 transition-colors"
                        title="Copy OTP"
                      >
                        {copiedOTP === otp.otp ? (
                          <CheckCircle size={20} className="text-green-500" />
                        ) : (
                          <Copy size={20} className="text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-muted-foreground" />
                    <div>
                      <p className="text-xs text-muted-foreground">Expires in</p>
                      <p className="text-sm font-semibold text-orange-500">
                        {timeRemaining[otp.otp] || 'Calculating...'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-6 p-4 bg-muted/50 rounded-xl">
        <p className="text-xs text-muted-foreground">
          <strong>Note:</strong> OTPs expire after 15 minutes. Employees can request a new OTP if theirs has expired.
          Share the OTP securely with the employee who requested it.
        </p>
      </div>
    </div>
  );
}
