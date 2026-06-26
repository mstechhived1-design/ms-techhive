'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/hooks/useAuth';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  Briefcase, 
  FileText, 
  Mail, 
  LogOut,
  Home,
  Settings,
  Menu,
  X,
  Sparkles,
  Key,
  ChevronDown,
  Package,
  Building2,
  Activity,
  Clock
} from 'lucide-react';
import Image from 'next/image';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { LogoutConfirmModal } from '@/components/ui/LogoutConfirmModal';
import { NotificationPrompt } from '@/components/ui/NotificationPrompt';
import { NotificationPanel, NotificationBell } from '@/components/ui/NotificationPanel';
import { NotificationProvider, useNotifications } from '@/contexts/NotificationContext';
import { useSocket } from '@/contexts/SocketContext';
import { usePermissions } from '@/hooks/usePermissions';

const navItems = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/jobs', label: 'Jobs', icon: Briefcase },
  { href: '/dashboard/applications', label: 'Applications', icon: FileText },
  { href: '/dashboard/projects', label: 'Projects', icon: Sparkles },
  { href: '/dashboard/products', label: 'Products', icon: Package },
  { href: '/dashboard/contact', label: 'Contact', icon: Mail },
  { href: '/dashboard/employees', label: 'Employees', icon: Users },
  { href: '/dashboard/departments', label: 'Departments', icon: Building2 },
  { href: '/dashboard/tracker', label: 'MS Tracker', icon: Activity },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <NotificationProvider userId={user?.id || 'admin'} role="admin">
      <DashboardLayoutInner>{children}</DashboardLayoutInner>
    </NotificationProvider>
  );
}

function DashboardLayoutInner({ children }: { children: React.ReactNode }) {
  usePermissions();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { socket } = useSocket();

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
    setProfileDropdownOpen(false);
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    logout();
    router.push('/login');
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  const { addNotification } = useNotifications();

  useEffect(() => {
    if (!socket) return;

    const handleNewApplication = (data?: any) => {
      addNotification({
        title: 'New Job Application',
        message: data?.title ? `For position: ${data.title}` : 'A new job application has been submitted.',
        type: 'task',
        senderName: data?.applicantName || 'Applicant',
      });
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('New Job Application Received', {
          body: data?.title ? `For position: ${data.title}` : 'A new job application has been submitted.',
          icon: '/logo/tortoise.svg'
        });
      }
    };

    const handleNewContact = (data?: any) => {
      addNotification({
        title: 'New Contact Inquiry',
        message: data?.subject ? `Subject: ${data.subject}` : 'A new contact message has been received.',
        type: 'info',
        senderName: data?.name || 'Visitor',
      });
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('New Contact Inquiry', {
          body: data?.subject ? `Subject: ${data.subject}` : 'A new contact message has been received.',
          icon: '/logo/tortoise.svg'
        });
      }
    };

    const handleAttendanceTaken = (data?: any) => {
      if (!data) return;
      const isCheckIn = data.status === 'Check-In';
      const timeStr = new Date(data.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const checkInStr = data.checkInTime ? new Date(data.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const checkOutStr = data.checkOutTime ? new Date(data.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      const dateStr = new Date(data.date).toLocaleDateString();

      let msg = '';
      if (isCheckIn) {
        msg = `${data.employeeName} checked in at ${timeStr} on ${dateStr}. Shift: ${data.shiftName || 'No Shift'}. Location: ${data.location || 'Not Available'}`;
      } else {
        msg = `${data.employeeName} checked out at ${timeStr} (Checked in: ${checkInStr}) on ${dateStr}. Shift: ${data.shiftName || 'No Shift'}. Location: ${data.location || 'Not Available'}`;
      }

      addNotification({
        title: `Attendance: ${data.status}`,
        message: msg,
        type: 'info',
        senderName: data.employeeName || 'Employee',
      });

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(`Attendance: ${data.status}`, {
          body: msg,
          icon: '/logo/tortoise.svg'
        });
      }
    };

    socket.on('application:new', handleNewApplication);
    socket.on('contact:new', handleNewContact);
    socket.on('attendanceTaken', handleAttendanceTaken);

    return () => {
      socket.off('application:new', handleNewApplication);
      socket.off('contact:new', handleNewContact);
      socket.off('attendanceTaken', handleAttendanceTaken);
    };
  }, [socket, addNotification]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };

    if (profileDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [profileDropdownOpen]);

  return (
    <ProtectedRoute>
      {/* Logout Confirmation Toast */}
      <LogoutConfirmModal 
        isOpen={showLogoutConfirm}
        onConfirm={handleConfirmLogout}
        onCancel={handleCancelLogout}
        userName={user?.name}
      />

      <NotificationPrompt userId={user?.id || 'admin'} />
      <NotificationPanel />

      <div className="h-screen flex overflow-hidden bg-background">
        {/* Fixed Sidebar */}
        <aside 
          className={`
            fixed lg:static top-0 left-0 h-full z-50
            w-64 bg-card border-r border-border flex flex-col
            ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          {/* Sidebar Header - Fixed */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-border flex-shrink-0">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                <Image 
                  src="/logo/tortoise.svg" 
                  alt="MS Tech Hive" 
                  width={40} 
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-base font-bold text-foreground">
                  MS TECH <span className="text-primary">HIVE</span>
                </h1>
                <p className="text-xs text-muted-foreground">Admin Panel</p>
              </div>
            </Link>
            
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-2 hover:bg-muted rounded-lg"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Items - Scrollable */}
          <nav className="flex-1 overflow-y-auto p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === '/dashboard' 
                ? pathname === '/dashboard'
                : pathname === item.href || pathname?.startsWith(item.href + '/');
              
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg font-medium
                    ${isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }
                  `}
                >
                  <Icon size={20} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Menu Overlay */}
        {mobileMenuOpen && (
          <div 
            className="fixed inset-0 bg-background/80 z-40 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Fixed Top Bar */}
          <header className="h-16 bg-card border-b border-border flex-shrink-0">
            <div className="h-full flex items-center justify-between px-6">
              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 hover:bg-muted rounded-lg"
              >
                <Menu size={20} />
              </button>
              
              {/* Page Title */}
              <div className="flex-1">
                <h2 className="text-xl font-bold text-foreground">
                  {navItems.find(item => 
                    pathname === item.href || pathname?.startsWith(item.href + '/')
                  )?.label || 'Dashboard'}
                </h2>
              </div>

              {/* Right Actions */}
              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  className="p-2 hover:bg-muted rounded-lg"
                  title="Go to Home"
                >
                  <Home size={20} className="text-muted-foreground" />
                </Link>
                
                <NotificationBell iconSize={20} />
                
                {/* Profile Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-muted"
                  >
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20">
                      <span className="text-primary font-semibold">
                        {user?.name?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div className="hidden md:block text-left">
                      <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                      <p className="text-xs text-muted-foreground">Administrator</p>
                    </div>
                    <ChevronDown size={16} className="text-muted-foreground" />
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-card border border-border rounded-lg shadow-lg z-50">
                      {/* Profile Header */}
                      <div className="px-4 py-3 border-b border-border">
                        <p className="font-semibold text-foreground">{user?.name}</p>
                        <p className="text-sm text-muted-foreground">{user?.email}</p>
                      </div>

                      {/* Settings Menu */}
                      <div className="py-2">
                        <p className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
                          Settings
                        </p>
                        
                        <button
                          onClick={() => {
                            setShowChangePasswordModal(true);
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-3 px-4 py-2 text-foreground hover:bg-muted"
                        >
                          <Key size={18} />
                          <span>Change Password</span>
                        </button>

                        <button
                          onClick={() => setProfileDropdownOpen(false)}
                          className="w-full flex items-center gap-3 px-4 py-2 text-foreground hover:bg-muted"
                        >
                          <Settings size={18} />
                          <span>General Settings</span>
                        </button>
                      </div>

                      {/* Logout */}
                      <div className="border-t border-border py-2">
                        <button 
                          onClick={handleLogoutClick}
                          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-md transition-colors"
                        >
                          <LogOut size={18} />
                          <span>Logout</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Scrollable Content Area */}
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto p-2 sm:p-4 md:p-6">
              {children}
            </div>
          </main>
        </div>

        {/* Change Password Modal */}
        {showChangePasswordModal && (
          <ChangePasswordModal
            onClose={() => setShowChangePasswordModal(false)}
          />
        )}
      </div>
    </ProtectedRoute>
  );
}

// Change Password Modal Component
function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const { changePassword } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    if (!formData.newPassword) {
      newErrors.newPassword = 'New password is required';
    } else if (formData.newPassword.length < 6) {
      newErrors.newPassword = 'Password must be at least 6 characters';
    }

    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (formData.currentPassword === formData.newPassword) {
      newErrors.newPassword = 'New password must be different from current password';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSuccess(false);

    if (!validate()) {
      return;
    }

    setIsLoading(true);
    try {
      await changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setFormData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setSuccess(false);
      }, 2000);
    } catch (err: any) {
      setErrors({ submit: err.message || 'Failed to change password' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80">
      <div className="bg-card border border-border rounded-lg shadow-lg w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-foreground">
            Change Password
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded-lg"
          >
            <X size={20} />
          </button>
        </div>

        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Key className="text-primary" size={32} />
            </div>
            <p className="text-lg font-bold text-foreground mb-2">Password Changed!</p>
            <p className="text-muted-foreground">Your password has been updated successfully.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {errors.submit && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive px-4 py-3 rounded-lg text-sm">
                {errors.submit}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Current Password
              </label>
              <Input
                type="password"
                name="currentPassword"
                value={formData.currentPassword}
                onChange={handleChange}
                error={errors.currentPassword}
                placeholder="Enter current password"
                showPasswordToggle={true}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                New Password
              </label>
              <Input
                type="password"
                name="newPassword"
                value={formData.newPassword}
                onChange={handleChange}
                error={errors.newPassword}
                placeholder="Enter new password"
                showPasswordToggle={true}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Confirm New Password
              </label>
              <Input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                error={errors.confirmPassword}
                placeholder="Confirm new password"
                showPasswordToggle={true}
                required
              />
            </div>

            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                className="flex-1"
                isLoading={isLoading}
              >
                Change Password
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// cache bust
