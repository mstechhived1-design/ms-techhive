'use client';

import React, { useEffect, useState, useRef } from 'react';
import { employeeService } from '@/lib/services';
import type { Employee } from '@/types/employee.types';
import {
  Mail,
  Phone,
  Calendar,
  Linkedin,
  Github,
  Globe,
  Twitter,
  Instagram,
  Facebook,
  Briefcase,
  Building2,
  Share2,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  Eye
} from 'lucide-react';
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import { FileViewerModal } from '@/components/ui/FileViewerModal';

export function EmployeeProfileView({ empId, isPublicView = false }: { empId: string; isPublicView?: boolean }) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [showQR, setShowQR] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'employment' | 'personal' | 'financial' | 'attendance' | 'documents'>('overview');

  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  // Helper to resolve image URLs
  const getImageUrl = (path: string | undefined | null) => {
    if (!path) return '/images/hero-character.png';
    if (path.startsWith('http') || path.startsWith('data:')) return path;

    // In development/local, prepend backend URL for relative paths
    // We assume backend is at port 5001 based on typical setup
    if (process.env.NODE_ENV === 'development') {
      const backendBase = 'http://localhost:5001';
      const cleanPath = path.startsWith('/') ? path : `/${path}`;
      return `${backendBase}${cleanPath}`;
    }

    return path;
  };

  useEffect(() => {
    const fetchEmployee = async () => {
      if (!empId) return;

      try {
        setLoading(true);
        const data = await employeeService.getEmployeeByEmpId(empId);
        setEmployee(data);
      } catch (err: any) {
        setError(err.message || 'Employee not found');
      } finally {
        setLoading(false);
      }
    };

    fetchEmployee();
  }, [empId]);

  const handleShare = async () => {
    const url = window.location.href;
    const shareData = {
      title: `${employee?.firstName} ${employee?.lastName} - ${employee?.position}`,
      text: `Check out ${employee?.firstName} ${employee?.lastName}'s profile`,
      url: url,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        copyToClipboard(url);
      }
    } else {
      copyToClipboard(url);
    }
  };

  const copyToClipboard = (text: string) => {
    if (typeof window === 'undefined') return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => {
          alert('Profile link copied to clipboard!');
        })
        .catch(() => {
          fallbackCopyText(text);
        });
    } else {
      fallbackCopyText(text);
    }
  };

  const fallbackCopyText = (text: string) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      if (successful) {
        alert('Profile link copied to clipboard!');
      } else {
        console.warn('Fallback copy command failed');
      }
    } catch (err) {
      console.warn('Fallback copy failed', err);
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new window.Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `${employee?.empId}-qr-code.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const allImages = employee
    ? [employee.profileImage, ...(employee.galleryImages || [])].filter(Boolean) as string[]
    : [];

  const nextImage = () => {
    if (selectedImageIndex !== null && selectedImageIndex < allImages.length - 1) {
      setSelectedImageIndex(selectedImageIndex + 1);
    }
  };

  const prevImage = () => {
    if (selectedImageIndex !== null && selectedImageIndex > 0) {
      setSelectedImageIndex(selectedImageIndex - 1);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-foreground mb-4">
            Employee Not Found
          </h1>
          <p className="text-lg text-muted-foreground">
            {error || 'The employee you are looking for does not exist.'}
          </p>
        </div>
      </div>
    );
  }

  const activePrimaryColor = employee.themePreferences?.primaryColor || '#D4AF37';
  const activeBackgroundColor = employee.themePreferences?.backgroundColor;
  const fullName = `${employee.firstName} ${employee.lastName}`;
  // Build public profile URL using IP address instead of localhost so QR works across LAN devices
  const publicProfileUrl = typeof window !== 'undefined'
    ? (() => {
      let host = window.location.host;
      if (host.startsWith('localhost:') || host.startsWith('127.0.0.1:')) {
        host = host.replace(/^(localhost|127\.0\.0\.1)/, '192.168.29.79');
      }
      return `${window.location.protocol}//${host}/profile/${employee.empId}`;
    })()
    : `http://192.168.29.79:3000/profile/${employee.empId}`;
  const currentUrl = publicProfileUrl;

  return (
    <div
      className="min-h-screen bg-background relative overflow-hidden transition-colors duration-500"
      style={{ background: activeBackgroundColor }}
    >
      {/* Header */}


      {/* Cover Image Area */}
      <div className="relative w-full h-[18vh] md:h-[22vh] bg-muted/30 group">
        {employee.coverImage ? (
          <img
            src={getImageUrl(employee.coverImage)}
            alt="Cover"
            className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30 bg-gradient-to-tr from-gray-900 to-gray-800">
          </div>
        )}
        {/* Gradient Overlay for text readability at top */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
      </div>

      {/* Background Effects */}
      <div className="fixed inset-0 pointer-events-none -z-10">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(${activePrimaryColor} 1px, transparent 1px), linear-gradient(90deg, ${activePrimaryColor} 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}
        />
      </div>

      <div className="container mx-auto px-4 md:px-6 pb-6 -mt-16 relative z-10 transition-colors duration-500">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">

          {/* LEFT COLUMN: Profile & Info */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 shadow-2xl relative overflow-hidden group animate-in fade-in slide-in-from-bottom-5 duration-500"
              style={{ borderColor: `${activePrimaryColor}40` }}
            >
              {/* Profile Card Header Background */}
              <div
                className="absolute top-0 left-0 w-full h-24 opacity-20 transition-colors duration-500"
                style={{ backgroundColor: activePrimaryColor }}
              />

              <div className="relative z-10 flex flex-col items-center text-center mt-4">
                {/* Profile Picture */}
                <div className="relative mb-4">
                  <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-background shadow-2xl relative bg-muted">
                    <img
                      src={getImageUrl(employee.profileImage)}
                      alt={fullName}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        // Prevent infinite loop if default also fails (which returns same path from helper for /images)
                        if (target.src.includes('hero-character')) return;
                        target.src = '/images/hero-character.png';
                      }}
                    />
                  </div>
                </div>

                <h1 className="text-2xl font-black tracking-tight mb-1">
                  {employee.firstName} <span style={{ color: activePrimaryColor }}>{employee.lastName}</span>
                </h1>

                <p className="text-muted-foreground text-sm font-medium flex items-center gap-2 mb-3">
                  <Briefcase size={14} />
                  {employee.position}
                </p>

                <div className="flex items-center gap-3 mt-4 justify-center flex-wrap">
                  <button
                    onClick={() => setShowQR(!showQR)}
                    className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center transition-all hover:bg-muted hover:text-foreground hover:scale-105 active:scale-95"
                    title="Show QR Code"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="3" width="5" height="5" />
                      <rect x="16" y="3" width="5" height="5" />
                      <rect x="3" y="16" width="5" height="5" />
                      <path d="M8 12h8M12 8v8" />
                    </svg>
                  </button>
                  <button
                    onClick={handleShare}
                    className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center transition-all hover:bg-muted hover:text-foreground hover:scale-105 active:scale-95"
                    title="Share Profile"
                  >
                    <Share2 size={18} />
                  </button>

                  {/* Social Links */}
                  {employee.socialLinks && Object.entries(employee.socialLinks).map(([platform, url]) => {
                    if (!url) return null;
                    const getSocialIcon = (p: string) => {
                      switch (p.toLowerCase()) {
                        case 'github': return Github;
                        case 'linkedin': return Linkedin;
                        case 'twitter': return Twitter;
                        case 'instagram': return Instagram;
                        case 'facebook': return Facebook;
                        default: return Globe;
                      }
                    };
                    const Icon = getSocialIcon(platform);

                    return (
                      <a
                        key={platform}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center transition-all hover:text-white"
                        style={{ '--hover-color': activePrimaryColor } as React.CSSProperties}
                        data-platform={platform}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = activePrimaryColor}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}
                      >
                        <Icon size={18} />
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Contact Info Card */}
            <div className="bg-card border border-border rounded-2xl p-4 sm:p-5">
              <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-3 border-b border-border pb-2">
                Contact Details
              </h3>
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/70 mb-1 block">Email</span>
                  <a href={`mailto:${employee.email}`} className="text-lg font-medium block truncate hover:text-primary transition-colors">{employee.email}</a>
                </div>
                {employee.phone && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground/70 mb-1 block">Phone</span>
                    <a href={`tel:${employee.phone}`} className="text-lg font-medium block truncate hover:text-primary transition-colors">{employee.phone}</a>
                  </div>
                )}
                {employee.department && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground/70 mb-1 block">Department</span>
                    <span className="text-lg font-medium block truncate">{employee.department}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Content */}
          <div className="lg:col-span-8 space-y-5 pt-16 lg:pt-20">

            {/* Premium Tab Selection Bar */}
            <div className="flex flex-wrap gap-2 border-b border-border pb-4 overflow-x-auto scrollbar-none">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'employment', label: 'Employment' },
                { id: 'personal', label: 'Personal' },
                { id: 'financial', label: 'Financial' },
                { id: 'attendance', label: 'Attendance' },
                { id: 'documents', label: 'Documents & Sign' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className="px-5 py-2.5 rounded-full text-xs font-black uppercase tracking-widest transition-all duration-300"
                  style={{
                    backgroundColor: activeTab === tab.id ? activePrimaryColor : 'transparent',
                    color: activeTab === tab.id ? '#000000' : 'var(--muted-foreground)',
                    border: `1px solid ${activeTab === tab.id ? activePrimaryColor : 'var(--border)'}`
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab: Overview (Original core details, bio, skills, gallery, achievements) */}
            {activeTab === 'overview' && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div className="bg-card border border-border rounded-2xl p-4 sm:p-6 space-y-4">
                  {employee.birthday && (
                    <div className="flex items-center gap-3">
                      <Calendar className="text-primary" size={20} style={{ color: activePrimaryColor }} />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Birthday</p>
                        <p className="text-base font-medium text-foreground">
                          {new Date(employee.birthday).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-3">
                    <Calendar className="text-primary" size={20} style={{ color: activePrimaryColor }} />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Joined</p>
                      <p className="text-base font-medium text-foreground">
                        {new Date(employee.joinDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Briefcase className="text-primary" size={20} style={{ color: activePrimaryColor }} />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Employee ID</p>
                      <p className="text-base font-medium text-foreground">{employee.empId}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-2.5 h-2.5 rounded-full ${employee.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Status</p>
                      <p className="text-base font-medium text-foreground capitalize">{employee.status}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Employment Details */}
            {activeTab === 'employment' && (
              <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
                <h3 className="text-xl font-black mb-4">Employment & Role Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Business Role</span>
                    <span className="text-base font-medium text-foreground">{employee.businessRole || 'Employee'}</span>
                  </div>
                  {employee.department && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Department</span>
                      <span className="text-base font-medium text-foreground">{employee.department}</span>
                    </div>
                  )}
                  {employee.designation && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Designation</span>
                      <span className="text-base font-medium text-foreground">{employee.designation}</span>
                    </div>
                  )}
                  {employee.employeeId && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Secondary Employee ID</span>
                      <span className="text-base font-medium text-foreground">{employee.employeeId}</span>
                    </div>
                  )}
                  {employee.branch && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Branch</span>
                      <span className="text-base font-medium text-foreground">{employee.branch}</span>
                    </div>
                  )}
                  {employee.category && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Category</span>
                      <span className="text-base font-medium text-foreground">{employee.category}</span>
                    </div>
                  )}
                  {employee.scale && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Scale</span>
                      <span className="text-base font-medium text-foreground">{employee.scale}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Pay Mode</span>
                    <span className="text-base font-medium text-foreground">{employee.payMode || 'TRANSFER'}</span>
                  </div>
                  {employee.workLocation && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Work Location</span>
                      <span className="text-base font-medium text-foreground">{employee.workLocation}</span>
                    </div>
                  )}
                  {employee.companyAddress && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Company Address</span>
                      <span className="text-base font-medium text-foreground">{employee.companyAddress}</span>
                    </div>
                  )}
                  {employee.dateOfJoining && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Date of Joining</span>
                      <span className="text-base font-medium text-foreground">{employee.dateOfJoining}</span>
                    </div>
                  )}
                  {employee.confirmationDate && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Confirmation Date</span>
                      <span className="text-base font-medium text-foreground">{employee.confirmationDate}</span>
                    </div>
                  )}
                  {employee.resignationDate && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Resignation Date</span>
                      <span className="text-base font-medium text-foreground">{employee.resignationDate}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Work From Home</span>
                    <span className="text-base font-medium text-foreground">{(employee.isWFH || employee.canWorkFromHome) ? 'Yes' : 'No'}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Personal Info */}
            {activeTab === 'personal' && (
              <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
                <h3 className="text-xl font-black mb-4">Personal & Contact Info</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {employee.phoneNumber && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Secondary Phone</span>
                      <a href={`tel:${employee.phoneNumber}`} className="text-base font-medium text-primary hover:underline">{employee.phoneNumber}</a>
                    </div>
                  )}
                  {employee.fatherName && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Father's Name</span>
                      <span className="text-base font-medium text-foreground">{employee.fatherName}</span>
                    </div>
                  )}
                  {employee.gender && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Gender</span>
                      <span className="text-base font-medium text-foreground capitalize">{employee.gender.toLowerCase()}</span>
                    </div>
                  )}
                  {employee.birthday && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Date of Birth</span>
                      <span className="text-base font-medium text-foreground">{new Date(employee.birthday).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                    </div>
                  )}
                  {employee.aadharNumber && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Aadhar Number</span>
                      <span className="text-base font-medium text-foreground">{employee.aadharNumber}</span>
                    </div>
                  )}
                  {employee.location && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Location</span>
                      <span className="text-base font-medium text-foreground">{employee.location}</span>
                    </div>
                  )}
                  {employee.correspondenceAddress && (
                    <div className="md:col-span-2">
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Correspondence Address</span>
                      <span className="text-base font-medium text-foreground whitespace-pre-line">{employee.correspondenceAddress}</span>
                    </div>
                  )}
                  {employee.permanentAddress && (
                    <div className="md:col-span-2">
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Permanent Address</span>
                      <span className="text-base font-medium text-foreground whitespace-pre-line">{employee.permanentAddress}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab: Financial Details */}
            {activeTab === 'financial' && (
              <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
                <h3 className="text-xl font-black mb-4">Bank & Account Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {employee.bankName && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Bank Name</span>
                      <span className="text-base font-medium text-foreground">{employee.bankName}</span>
                    </div>
                  )}
                  {employee.bankAccount && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Bank Account Number</span>
                      <span className="text-base font-medium text-foreground">{employee.bankAccount}</span>
                    </div>
                  )}
                  {employee.pan && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">PAN Number</span>
                      <span className="text-base font-medium text-foreground uppercase">{employee.pan}</span>
                    </div>
                  )}
                  {employee.pfAccount && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">PF Account</span>
                      <span className="text-base font-medium text-foreground uppercase">{employee.pfAccount}</span>
                    </div>
                  )}
                  {employee.esiAccount && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">ESI Account</span>
                      <span className="text-base font-medium text-foreground uppercase">{employee.esiAccount}</span>
                    </div>
                  )}
                  {employee.uan && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">UAN</span>
                      <span className="text-base font-medium text-foreground uppercase">{employee.uan}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Basic Salary</span>
                    <span className="text-base font-black text-foreground">₹{(employee.basicSalary !== undefined ? employee.basicSalary : 20000).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Attendance Configuration */}
            {activeTab === 'attendance' && (
              <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-6 animate-in fade-in duration-300">
                <h3 className="text-xl font-black mb-4">Attendance Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {employee.weeklyOff && (
                    <div>
                      <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Weekly Off</span>
                      <span className="text-base font-medium text-foreground">{employee.weeklyOff}</span>
                    </div>
                  )}
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Days Off</span>
                    <span className="text-base font-medium text-foreground">{employee.daysOff || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Paid Holidays</span>
                    <span className="text-base font-medium text-foreground">{employee.paidHolidays || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Unpaid Holidays</span>
                    <span className="text-base font-medium text-foreground">{employee.unpaidHolidays || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Absent Days</span>
                    <span className="text-base font-medium text-foreground">{employee.absentDays || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Compensable Days</span>
                    <span className="text-base font-medium text-foreground">{employee.compensableDays || 0}</span>
                  </div>
                  <div>
                    <span className="text-xs uppercase font-bold text-muted-foreground block mb-1">Paid Leaves</span>
                    <span className="text-base font-medium text-foreground">{employee.paidLeaves || 0}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Tab: Documents & Signature */}
            {activeTab === 'documents' && (
              <div className="space-y-8 animate-in fade-in duration-300">
                {/* Digital Signature Card */}
                <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-4">
                  <h3 className="text-xl font-black mb-2">Digital Signature</h3>
                  {employee.digitalSignature ? (
                    <div className="bg-white p-4 rounded-2xl inline-block border border-border shadow-sm">
                      <img
                        src={getImageUrl(employee.digitalSignature)}
                        alt="Digital Signature"
                        className="h-24 object-contain max-w-full"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No digital signature uploaded.</p>
                  )}
                </div>

                {/* Educational Documents Card */}
                <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-4">
                  <h3 className="text-xl font-black mb-4">Educational Documents</h3>
                  {employee.educationalDocuments && employee.educationalDocuments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {employee.educationalDocuments.map((doc, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-muted/50 border border-border rounded-2xl">
                          <div className="truncate pr-4">
                            <span className="text-sm font-bold text-foreground block truncate">{doc.originalName || doc.name}</span>
                            {doc.size && (
                              <span className="text-xs text-muted-foreground">
                                {(doc.size / 1024).toFixed(1)} KB
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedDoc({
                              ...doc,
                              url: getImageUrl(doc.url)
                            })}
                            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0"
                            style={{ backgroundColor: activePrimaryColor, color: '#000000' }}
                          >
                            <Eye size={12} />
                            View
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No educational documents uploaded.</p>
                  )}
                </div>

                {/* Professional Documents Card */}
                <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-4">
                  <h3 className="text-xl font-black mb-4">Professional Documents</h3>
                  {employee.professionalDocuments && employee.professionalDocuments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {employee.professionalDocuments.map((doc, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-muted/50 border border-border rounded-2xl">
                          <div className="truncate pr-4">
                            <span className="text-sm font-bold text-foreground block truncate">{doc.originalName || doc.name}</span>
                            {doc.size && (
                              <span className="text-xs text-muted-foreground">
                                {(doc.size / 1024).toFixed(1)} KB
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedDoc({
                              ...doc,
                              url: getImageUrl(doc.url)
                            })}
                            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0"
                            style={{ backgroundColor: activePrimaryColor, color: '#000000' }}
                          >
                            <Eye size={12} />
                            View
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No professional documents uploaded.</p>
                  )}
                </div>

                {/* Personal Documents Card */}
                <div className="bg-card border border-border rounded-[2rem] p-6 sm:p-8 space-y-4">
                  <h3 className="text-xl font-black mb-4">Personal Documents</h3>
                  {employee.personalDocuments && employee.personalDocuments.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {employee.personalDocuments.map((doc, idx) => (
                        <div key={idx} className="flex items-center justify-between p-4 bg-muted/50 border border-border rounded-2xl">
                          <div className="truncate pr-4">
                            <span className="text-sm font-bold text-foreground block truncate">{doc.originalName || doc.name}</span>
                            {doc.size && (
                              <span className="text-xs text-muted-foreground">
                                {(doc.size / 1024).toFixed(1)} KB
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedDoc({
                              ...doc,
                              url: getImageUrl(doc.url)
                            })}
                            className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold uppercase tracking-widest rounded-xl hover:bg-primary/90 transition-all flex items-center gap-1.5 shrink-0"
                            style={{ backgroundColor: activePrimaryColor, color: '#000000' }}
                          >
                            <Eye size={12} />
                            View
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No personal documents uploaded.</p>
                  )}
                </div>
              </div>
            )}

            {/* Bio Section - Only if in Overview tab */}
            {activeTab === 'overview' && employee.bio && (
              <div className="bg-card border border-border rounded-[2.5rem] p-4 sm:p-8 md:p-10 shadow-sm relative animate-in fade-in slide-in-from-bottom-5 duration-600">
                <div className="absolute top-8 left-8">
                  <h3 className="text-xl font-black mb-1">About Me</h3>
                  <div className="h-1 w-10 rounded-full" style={{ backgroundColor: activePrimaryColor }} />
                </div>

                <div className="mt-12">
                  <p className="text-muted-foreground leading-relaxed text-lg whitespace-pre-line">
                    {employee.bio}
                  </p>
                </div>
              </div>
            )}

            {/* Skills & Expertise */}
            {activeTab === 'overview' && employee.skills && employee.skills.length > 0 && (
              <div className="bg-card border border-border rounded-[2.5rem] p-4 sm:p-8 md:p-10 shadow-sm animate-in fade-in slide-in-from-bottom-5 duration-700">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                  <Briefcase size={24} style={{ color: activePrimaryColor }} /> Skills & Expertise
                </h3>

                <div className="flex flex-wrap gap-2">
                  {employee.skills.map(skill => (
                    <span
                      key={skill}
                      className="px-4 py-2 bg-muted rounded-xl text-sm font-bold border border-border flex items-center gap-2 group"
                      style={{ borderColor: activePrimaryColor + '40' }}
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Gallery Section */}
            {activeTab === 'overview' && allImages.length > 0 && (
              <div className="bg-card border border-border rounded-[2.5rem] p-4 sm:p-8 md:p-10 shadow-sm animate-in fade-in slide-in-from-bottom-5 duration-800">
                <h3 className="text-xl font-black flex items-center gap-2 mb-6">
                  <Briefcase size={24} style={{ color: activePrimaryColor }} /> My Gallery
                </h3>
                <div
                  ref={galleryRef}
                  className="grid grid-cols-2 md:grid-cols-3 gap-4"
                >
                  {allImages.map((image, index) => (
                    <div
                      key={index}
                      className="relative aspect-square rounded-2xl overflow-hidden bg-muted border border-border cursor-pointer hover:border-primary/40 transition-all hover:scale-105"
                      onClick={() => setSelectedImageIndex(index)}
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <img
                        src={getImageUrl(image)}
                        alt={`${fullName} - Image ${index + 1}`}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Achievements */}
            {activeTab === 'overview' && employee.achievements && employee.achievements.length > 0 && (
              <div className="mb-12 animate-in fade-in slide-in-from-bottom-5 duration-1000">
                <h2 className="text-2xl md:text-3xl font-black tracking-tighter text-foreground mb-6">Achievements</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {employee.achievements.map((achievement, index) => (
                    <div
                      key={index}
                      className="bg-card border-l-4 border-primary border border-border rounded-2xl p-4 sm:p-6 hover:border-primary/60 transition-colors"
                    >
                      <h3 className="text-lg font-black text-foreground mb-2">
                        {achievement.title}
                      </h3>
                      <p className="text-foreground/80 mb-3 leading-relaxed">
                        {achievement.description}
                      </p>
                      {achievement.date && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar size={14} />
                          <span>
                            {new Date(achievement.date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQR && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-6 animate-in fade-in duration-300"
          onClick={() => setShowQR(false)}
        >
          <div className="bg-card border border-border rounded-2xl p-4 sm:p-8 max-w-md w-full animate-in zoom-in-90 fade-in duration-500"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-black tracking-tighter text-foreground">QR Code</h3>
              <button
                onClick={() => setShowQR(false)}
                className="w-8 h-8 rounded-lg bg-muted hover:bg-muted/80 flex items-center justify-center transition-colors"
              >
                <X size={18} className="text-foreground" />
              </button>
            </div>
            <div className="flex flex-col items-center gap-4">
              <div className="bg-background p-4 rounded-xl">
                <QRCodeSVG
                  id="qr-code-svg"
                  value={currentUrl}
                  size={200}
                  level="H"
                  includeMargin={true}
                />
              </div>
              <p className="text-sm text-muted-foreground text-center break-all">{currentUrl}</p>
              <button
                onClick={downloadQR}
                className="flex items-center gap-2 px-6 py-3 bg-foreground text-background rounded-lg font-bold text-sm hover:opacity-90 transition-opacity"
              >
                <Download size={18} />
                Download QR Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox */}
      {selectedImageIndex !== null && (
        <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-6 animate-in fade-in duration-300"
          onClick={() => setSelectedImageIndex(null)}
        >
          <button
            onClick={() => setSelectedImageIndex(null)}
            className="absolute top-6 right-6 w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
          >
            <X size={24} className="text-white" />
          </button>

          {selectedImageIndex > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                prevImage();
              }}
              className="absolute left-6 w-12 h-12 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <ChevronLeft size={24} className="text-white" />
            </button>
          )}

          {selectedImageIndex < allImages.length - 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                nextImage();
              }}
              className="absolute right-6 w-12 h-12 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <ChevronRight size={24} className="text-white" />
            </button>
          )}

          <div className="relative max-w-5xl max-h-[90vh] w-full h-full animate-in zoom-in-95 duration-500"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={getImageUrl(allImages[selectedImageIndex])}
              alt={`${fullName} - Image ${selectedImageIndex + 1}`}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
      )}

      <FileViewerModal
        isOpen={!!selectedDoc}
        onClose={() => setSelectedDoc(null)}
        fileUrl={selectedDoc?.url}
        fileName={selectedDoc?.originalName || selectedDoc?.name || ''}
        mimeType={selectedDoc?.mimeType}
        fileSize={selectedDoc?.size}
        uploadDate={selectedDoc?.uploadDate}
        publicId={selectedDoc?.publicId}
      />
    </div>
  );
}