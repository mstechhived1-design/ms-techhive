'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Save, Github, Linkedin, Twitter, Instagram, Facebook,
  Calendar, Briefcase, Phone, Globe, User, Image as ImageIcon, Palette, Upload, FileText,
} from 'lucide-react';
import { employeeAuthService } from '@/lib/services/employeeAuth.service';
import { uploadService } from '@/lib/services/upload.service';
import { departmentService, type Department } from '@/lib/services';
import type { Employee } from '@/types/employee.types';
import { getDetailedLocation } from '@/lib/utils/location';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { ValidatedField } from '@/components/ui/ValidatedField';
import { DocumentPreviewModal } from '@/components/ui/DocumentPreviewModal';
import { FileViewerModal } from '@/components/ui/FileViewerModal';
import { ImageCropper } from '@/components/ui/ImageCropper';
import { ImageGallery } from '@/components/ui/ImageGallery';

const CACHE_KEY_PREFIX = 'editProfileDraft_';

function buildInitialState(employee: Employee) {
  return {
    firstName: employee.firstName || '',
    lastName: employee.lastName || '',
    phone: employee.phone || '',
    bio: employee.bio || '',
    profileImage: employee.profileImage || '',
    coverImage: employee.coverImage || '',
    birthday: employee.birthday ? new Date(employee.birthday).toISOString().split('T')[0] : '',
    themePreferences: {
      primaryColor: employee.themePreferences?.primaryColor || '#D4AF37',
      backgroundColor: employee.themePreferences?.backgroundColor || '#000000',
      textColor: employee.themePreferences?.textColor || '#FFFFFF',
    },
    socialLinks: {
      github: employee.socialLinks?.github || '',
      linkedin: employee.socialLinks?.linkedin || '',
      twitter: employee.socialLinks?.twitter || '',
      instagram: employee.socialLinks?.instagram || '',
      facebook: employee.socialLinks?.facebook || '',
      portfolio: employee.socialLinks?.portfolio || '',
    },
    skills: employee.skills?.join(', ') || '',
    phoneNumber: employee.phoneNumber || '',
    fatherName: employee.fatherName || '',
    gender: employee.gender || '',
    aadharNumber: employee.aadharNumber || '',
    location: employee.location || '',
    correspondenceAddress: employee.correspondenceAddress || '',
    permanentAddress: employee.permanentAddress || '',
    bankName: employee.bankName || '',
    bankAccount: employee.bankAccount || '',
    pan: employee.pan || '',
    pfAccount: employee.pfAccount || '',
    esiAccount: employee.esiAccount || '',
    uan: employee.uan || '',
    digitalSignature: employee.digitalSignature || '',
    businessRole: employee.businessRole || 'Employee',
    designation: employee.designation || '',
    department: employee.department || '',
    payMode: employee.payMode || 'TRANSFER',
    educationalDocuments: employee.educationalDocuments || [],
    professionalDocuments: employee.professionalDocuments || [],
    personalDocuments: employee.personalDocuments || [],
    galleryImages: employee.galleryImages || [],
  };
}

export default function EditProfilePage() {
  const router = useRouter();
  const toast = useToast();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [employee, setEmployee] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await departmentService.getDepartments({ status: 'active' });
        setDepartments(response.data || []);
      } catch (error) {
        console.error('Error fetching departments:', error);
      }
    };
    fetchDepartments();
  }, []);
  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);
  const [isUploadingEdu, setIsUploadingEdu] = useState(false);
  const [isUploadingProf, setIsUploadingProf] = useState(false);
  const [isUploadingPersonal, setIsUploadingPersonal] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewType, setPreviewType] = useState<'educational' | 'professional' | 'personal' | null>(null);
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [locationFetchError, setLocationFetchError] = useState<string>('');

  const [cropperOpen, setCropperOpen] = useState(false);
  const [cropperTarget, setCropperTarget] = useState<'profile' | 'cover' | null>(null);
  const [cropperFile, setCropperFile] = useState<File | null>(null);

  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  const profileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const eduDocsInputRef = useRef<HTMLInputElement>(null);
  const profDocsInputRef = useRef<HTMLInputElement>(null);
  const personalDocsInputRef = useRef<HTMLInputElement>(null);

  // Load employee from localStorage on mount, then fetch fresh copy from server
  useEffect(() => {
    const userData = localStorage.getItem('tracker_user');
    const token = localStorage.getItem('tracker_token');
    if (!token || !userData) {
      router.push('/login');
      return;
    }
    try {
      const localUser = JSON.parse(userData);
      setEmployee(localUser);
      
      const fetchFreshProfile = async () => {
        try {
          const res = await employeeAuthService.getMe();
          if (res && res.success && res.data) {
            setEmployee(res.data);
            localStorage.setItem('tracker_user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.error('Failed to fetch fresh profile:', err);
        }
      };
      fetchFreshProfile();
    } catch {
      router.push('/login');
    }
  }, [router]);

  const CACHE_KEY = employee ? `${CACHE_KEY_PREFIX}${employee._id}` : '';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [formData, setFormData] = useState<any>(null);

  // Initialize form data once employee loads
  useEffect(() => {
    if (!employee) return;
    const key = `${CACHE_KEY_PREFIX}${employee._id}`;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        setFormData(JSON.parse(saved));
        return;
      } catch { /* fall through */ }
    }
    setFormData(buildInitialState(employee));
  }, [employee]);

  // Auto-fetch location via browser Geolocation + smart reverse geocoding
  const fetchCurrentLocation = async () => {
    setFetchingLocation(true);
    setLocationFetchError('');
    try {
      const locationDetails = await getDetailedLocation();
      const resolved = [locationDetails.placeName, locationDetails.locality, locationDetails.state, locationDetails.country].filter(Boolean).join(', ');
      console.log('[EditProfile] Location details:', locationDetails);
      setFormData((prev: any) => {
        const updated = { ...prev, location: resolved };
        if (employee) {
          const key = `${CACHE_KEY_PREFIX}${employee._id}`;
          localStorage.setItem(key, JSON.stringify(updated));
        }
        return updated;
      });
    } catch (err: any) {
      if (err?.code === 1) {
        setLocationFetchError('Location permission denied. Please enable it in your browser settings.');
      } else {
        setLocationFetchError('Unable to acquire location. Please try again.');
      }
    } finally {
      setFetchingLocation(false);
    }
  };

  // Auto-trigger once form data is first loaded (and location is empty)
  useEffect(() => {
    if (formData && !formData.location) {
      fetchCurrentLocation();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!formData]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateFormData = (newData: any) => {
    setFormData(newData);
    if (CACHE_KEY) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(newData));
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    if (name.startsWith('social.')) {
      const platform = name.split('.')[1];
      updateFormData({ ...formData, socialLinks: { ...formData.socialLinks, [platform]: value } });
    } else if (name.startsWith('theme.')) {
      const themeKey = name.split('.')[1];
      updateFormData({ ...formData, themePreferences: { ...formData.themePreferences, [themeKey]: value } });
    } else {
      updateFormData({ ...formData, [name]: value });
    }
  };

  const handleProfileImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropperFile(file);
    setCropperTarget('profile');
    setCropperOpen(true);
  };

  const handleCoverImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropperFile(file);
    setCropperTarget('cover');
    setCropperOpen(true);
  };

  const handleCropperApply = async (croppedFile: File) => {
    if (cropperTarget === 'profile') {
      setIsUploadingProfile(true);
      try {
        const response = await uploadService.uploadImage(croppedFile);
        if (response.success && response.data) {
          updateFormData({ ...formData, profileImage: response.data.url });
          toast.success('Uploaded', 'Profile image uploaded successfully');
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to upload profile image';
        toast.error('Upload Failed', message);
      } finally {
        setIsUploadingProfile(false);
      }
    } else if (cropperTarget === 'cover') {
      setIsUploadingCover(true);
      try {
        const response = await uploadService.uploadImage(croppedFile);
        if (response.success && response.data) {
          updateFormData({ ...formData, coverImage: response.data.url });
          toast.success('Uploaded', 'Cover image uploaded successfully');
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to upload cover image';
        toast.error('Upload Failed', message);
      } finally {
        setIsUploadingCover(false);
      }
    }
    setCropperOpen(false);
    setCropperTarget(null);
    setCropperFile(null);
    if (profileInputRef.current) profileInputRef.current.value = '';
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingSignature(true);
    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        updateFormData({ ...formData, digitalSignature: response.data.url });
        toast.success('Uploaded', 'Signature image uploaded successfully');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to upload signature image';
      toast.error('Upload Failed', message);
    } finally {
      setIsUploadingSignature(false);
    }
  };

  const handleEduDocsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const file = files[0];
    const isAllowed = file.type.startsWith('image/') || file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isAllowed) {
      toast.error('Invalid File Type', 'Only image and PDF files are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File Too Large', 'This file exceeds the 5MB limit. Please upload files below 5MB.');
      e.target.value = '';
      return;
    }

    setPendingFile(file);
    setPreviewType('educational');
    setPreviewOpen(true);
  };

  const handleRemoveEduDoc = (index: number) => {
    const filtered = (formData.educationalDocuments || []).filter((_: any, i: number) => i !== index);
    updateFormData({ ...formData, educationalDocuments: filtered });
  };

  const handleProfDocsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const isAllowed = file.type.startsWith('image/') || file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isAllowed) {
      toast.error('Invalid File Type', 'Only image and PDF files are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File Too Large', 'This file exceeds the 5MB limit. Please upload files below 5MB.');
      e.target.value = '';
      return;
    }

    setPendingFile(file);
    setPreviewType('professional');
    setPreviewOpen(true);
  };

  const handlePersonalDocsUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    const isAllowed = file.type.startsWith('image/') || file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isAllowed) {
      toast.error('Invalid File Type', 'Only image and PDF files are allowed.');
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File Too Large', 'This file exceeds the 5MB limit. Please upload files below 5MB.');
      e.target.value = '';
      return;
    }

    setPendingFile(file);
    setPreviewType('personal');
    setPreviewOpen(true);
  };

  const handleProceedUpload = async () => {
    if (!pendingFile || !previewType) return;
    
    if (previewType === 'educational') {
      setIsUploadingEdu(true);
    } else if (previewType === 'professional') {
      setIsUploadingProf(true);
    } else {
      setIsUploadingPersonal(true);
    }

    try {
      const response = await uploadService.uploadDocument(pendingFile);
      if (response.success && response.data) {
        const newDoc = {
          name: pendingFile.name.split('.')[0] || 'Document',
          originalName: pendingFile.name,
          url: response.data.url,
          size: pendingFile.size,
          mimeType: pendingFile.type,
          uploadDate: new Date().toISOString()
        };

        if (previewType === 'educational') {
          const updated = [...(formData.educationalDocuments || []), newDoc];
          updateFormData({ ...formData, educationalDocuments: updated });
          toast.success('Uploaded', 'Educational document uploaded successfully');
        } else if (previewType === 'professional') {
          const updated = [...(formData.professionalDocuments || []), newDoc];
          updateFormData({ ...formData, professionalDocuments: updated });
          toast.success('Uploaded', 'Professional document uploaded successfully');
        } else {
          const updated = [...(formData.personalDocuments || []), newDoc];
          updateFormData({ ...formData, personalDocuments: updated });
          toast.success('Uploaded', 'Personal document uploaded successfully');
        }
      }
      // Reset pending state
      setPendingFile(null);
      setPreviewOpen(false);
      setPreviewType(null);
      
      // Reset inputs so change handler fires again on same file if needed
      if (eduDocsInputRef.current) eduDocsInputRef.current.value = '';
      if (profDocsInputRef.current) profDocsInputRef.current.value = '';
      if (personalDocsInputRef.current) personalDocsInputRef.current.value = '';
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to upload document';
      toast.error('Upload Failed', message);
    } finally {
      setIsUploadingEdu(false);
      setIsUploadingProf(false);
      setIsUploadingPersonal(false);
    }
  };

  const handleChangeFile = () => {
    if (previewType === 'educational') {
      eduDocsInputRef.current?.click();
    } else if (previewType === 'professional') {
      profDocsInputRef.current?.click();
    } else {
      personalDocsInputRef.current?.click();
    }
  };

  const handleCancelUpload = () => {
    setPendingFile(null);
    setPreviewOpen(false);
    setPreviewType(null);
    if (eduDocsInputRef.current) eduDocsInputRef.current.value = '';
    if (profDocsInputRef.current) profDocsInputRef.current.value = '';
    if (personalDocsInputRef.current) personalDocsInputRef.current.value = '';
  };

  const handleRemoveProfDoc = (index: number) => {
    const filtered = (formData.professionalDocuments || []).filter((_: any, i: number) => i !== index);
    updateFormData({ ...formData, professionalDocuments: filtered });
  };

  const handleRemovePersonalDoc = (index: number) => {
    const filtered = (formData.personalDocuments || []).filter((_: any, i: number) => i !== index);
    updateFormData({ ...formData, personalDocuments: filtered });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload: Record<string, any> = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        bio: formData.bio || undefined,
        profileImage: formData.profileImage || undefined,
        coverImage: formData.coverImage || undefined,
        themePreferences: formData.themePreferences,
        socialLinks: formData.socialLinks,
        phoneNumber: formData.phoneNumber || undefined,
        fatherName: formData.fatherName || undefined,
        gender: formData.gender || undefined,
        aadharNumber: formData.aadharNumber || undefined,
        location: formData.location || undefined,
        correspondenceAddress: formData.correspondenceAddress || undefined,
        permanentAddress: formData.permanentAddress || undefined,
        bankName: formData.bankName || undefined,
        bankAccount: formData.bankAccount || undefined,
        pan: formData.pan ? formData.pan.toUpperCase() : undefined,
        pfAccount: formData.pfAccount || undefined,
        esiAccount: formData.esiAccount || undefined,
        uan: formData.uan || undefined,
        digitalSignature: formData.digitalSignature || undefined,
        businessRole: formData.businessRole || undefined,
        designation: formData.designation || undefined,
        department: formData.department || undefined,
        payMode: formData.payMode || undefined,
        educationalDocuments: formData.educationalDocuments || [],
        professionalDocuments: formData.professionalDocuments || [],
        personalDocuments: formData.personalDocuments || [],
        galleryImages: formData.galleryImages || [],
      };

      if (formData.birthday) payload.birthday = new Date(formData.birthday);
      if (formData.skills) {
        payload.skills = formData.skills.split(',').map((s: string) => s.trim()).filter(Boolean);
      }

      const response = await employeeAuthService.updateProfile(payload) as any;
      toast.success('Profile Updated', 'Your profile details have been successfully saved.');
      localStorage.removeItem(CACHE_KEY);

      // Update stored user robustly
      let userToSave = employee;
      if (response && response.success) {
        if (response.data) {
          if (response.data.data) {
            userToSave = response.data.data;
          } else {
            userToSave = response.data;
          }
        }
      } else if (response && !response.success && (response as any).empId) {
        userToSave = response;
      } else {
        userToSave = {
          ...employee,
          ...payload,
          socialLinks: { ...employee.socialLinks, ...payload.socialLinks },
          themePreferences: { ...employee.themePreferences, ...payload.themePreferences },
        };
      }
      localStorage.setItem('tracker_user', JSON.stringify(userToSave));

      // Navigate back to dashboard profile tab
      localStorage.setItem('employeeTrackerTab', 'Profile');
      router.push('/tracker/dashboard');
    } catch (err: unknown) {
      console.error('Failed to update profile', err);
      const message = err instanceof Error ? err.message : 'There was an error updating your profile.';
      toast.error('Update Failed', message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/tracker/dashboard');
  };

  // Section header helper
  const sectionHeader = (icon: React.ReactNode, title: string) => (
    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 pb-2 border-b border-border/50 mb-4">
      {icon} {title}
    </h3>
  );

  // Loading / guard state
  if (!employee || !formData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-yellow-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="min-h-screen p-1 sm:p-4 md:p-8 bg-black">
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-8">

        {/* ── Dashboard-style Header ── */}
        <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-yellow-500">Welcome, {employee.firstName}</h1>
            <p className="text-xs sm:text-sm md:text-base text-zinc-400">Manage your attendance, tasks, and daily reports.</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
            <button
              onClick={() => { localStorage.setItem('employeeTrackerTab', 'Profile'); router.push('/tracker/dashboard'); }}
              className="flex-1 sm:flex-none bg-zinc-800 text-white px-3 sm:px-4 py-2 rounded-md font-semibold hover:bg-zinc-700 text-sm md:text-base"
            >
              Profile
            </button>
            <button
              onClick={() => {
                localStorage.removeItem('tracker_token');
                localStorage.removeItem('tracker_user');
                router.push('/login');
              }}
              className="flex-1 sm:flex-none bg-zinc-800 text-white px-3 sm:px-4 py-2 rounded-md font-semibold hover:bg-zinc-700 text-sm md:text-base"
            >
              Logout
            </button>
          </div>
        </div>

        {/* ── Tab Bar ── */}
        <div className="flex space-x-2 border-b border-zinc-800 pb-2 mb-6 overflow-x-auto hide-scrollbar">
          {['Overview', 'Profile', 'Work Updates', 'Salary & Advances', 'Overtime', 'Leaves', 'Tasks', 'Messaging'].map(tab => (
            <button
              key={tab}
              onClick={() => {
                localStorage.setItem('employeeTrackerTab', tab);
                router.push('/tracker/dashboard');
              }}
              className={`px-4 py-2 rounded-md font-medium text-sm whitespace-nowrap transition-colors ${tab === 'Profile' ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── Edit Profile Header ── */}
        <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-3 mb-2">
          <div className="flex items-center gap-3">
            <button
              onClick={handleCancel}
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <ArrowLeft size={20} className="text-zinc-400 hover:text-white" />
            </button>
            <div>
              <h2 className="text-lg font-bold text-white">Edit Profile</h2>
              <p className="text-xs text-zinc-500">Update your personal and professional details</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={handleCancel} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={isLoading}
              className="flex items-center gap-2"
              onClick={() => {
                const form = document.getElementById('edit-profile-form') as HTMLFormElement;
                form?.requestSubmit();
              }}
            >
              <Save size={14} /> Save Changes
            </Button>
          </div>
        </div>

      {/* Main Form */}
      <div>
        <form id="edit-profile-form" onSubmit={handleSubmit} className="space-y-10">

          {/* ── Basic Identity ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<User size={14} />, 'Basic Identity')}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ValidatedField
                as="input"
                fieldName="firstName"
                label="First Name"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="First Name"
                required
              />
              <ValidatedField
                as="input"
                fieldName="lastName"
                label="Last Name"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Last Name"
                required
              />
            </div>
          </div>

          {/* ── Employment & Role Details ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Briefcase size={14} />, 'Employment & Role Details')}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ValidatedField
                as="select"
                label="Business Role"
                name="businessRole"
                value={formData.businessRole}
                onChange={handleChange}
                hideCounter
              >
                <option value="Employee">Employee</option>
                <option value="Super Admin">Super Admin</option>
                <option value="Founder & CEO">Founder & CEO</option>
                <option value="CMO">CMO</option>
                <option value="Chief Financial Officer (CFO)">Chief Financial Officer (CFO)</option>
                <option value="Marketing Manager">Marketing Manager</option>
                <option value="HR Manager">HR Manager</option>
                <option value="Sales Manager">Sales Manager</option>
                <option value="Trainer">Trainer</option>
                <option value="Developer">Developer</option>
                <option value="Accounts">Accounts</option>
                <option value="BPO Executive">BPO Executive</option>
                <option value="Intern">Intern</option>
                <option value="Hospital Visit Teams">Hospital Visit Teams</option>
              </ValidatedField>
              <ValidatedField
                as="select"
                label="Department"
                name="department"
                value={formData.department}
                onChange={handleChange}
                hideCounter
              >
                <option value="">Select Department</option>
                {departments.map((dept) => (
                  <option key={dept._id} value={dept.name}>
                    {dept.name}
                  </option>
                ))}
              </ValidatedField>
              <ValidatedField
                as="input"
                fieldName="designation"
                label="Designation"
                name="designation"
                value={formData.designation}
                onChange={handleChange}
                placeholder="e.g. Senior Software Engineer"
              />
              <ValidatedField
                as="select"
                label="Pay Mode"
                name="payMode"
                value={formData.payMode}
                onChange={handleChange}
                hideCounter
              >
                <option value="TRANSFER">Transfer</option>
                <option value="CASH">Cash</option>
                <option value="CHEQUE">Cheque</option>
              </ValidatedField>
            </div>
          </div>

          {/* ── Contact & Details ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Phone size={14} />, 'Contact & Details')}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Phone size={14} className="absolute left-3 top-[2.3rem] text-muted-foreground z-10" />
                <ValidatedField
                  as="input"
                  fieldName="phone"
                  label="Primary Phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className="pl-9"
                />
              </div>
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-[2.3rem] text-muted-foreground z-10" />
                <ValidatedField
                  as="input"
                  label="Birthday"
                  name="birthday"
                  type="date"
                  value={formData.birthday}
                  onChange={handleChange}
                  hideCounter
                  className="pl-9"
                />
              </div>
            </div>

            <div className="mt-4">
              <ValidatedField
                as="textarea"
                fieldName="bio"
                label="Bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                placeholder="Tell us a little about yourself…"
              />
            </div>

            <div className="mt-4">
              <ValidatedField
                as="input"
                fieldName="skills"
                label="Skills (comma separated)"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                placeholder="React, Node.js, Design…"
              />
            </div>
          </div>

          {/* ── Personal Details ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Briefcase size={14} />, 'Personal Details')}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ValidatedField
                as="input"
                fieldName="phoneNumber"
                label="Secondary Phone"
                name="phoneNumber"
                value={formData.phoneNumber}
                onChange={handleChange}
                placeholder="+91 98765 43210"
              />
              <ValidatedField
                as="input"
                fieldName="fatherName"
                label="Father's Name"
                name="fatherName"
                value={formData.fatherName}
                onChange={handleChange}
                placeholder="Father's full name"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <ValidatedField
                as="select"
                label="Gender"
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                hideCounter
              >
                <option value="">Select Gender</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </ValidatedField>

              <ValidatedField
                as="input"
                fieldName="aadharNumber"
                label="Aadhar Number"
                name="aadharNumber"
                value={formData.aadharNumber}
                onChange={handleChange}
                placeholder="123456789012"
                inputMode="numeric"
              />
            </div>

            <div className="mt-4">
              <label className="text-sm font-medium text-zinc-400 block mb-1">Location</label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    readOnly
                    placeholder={fetchingLocation ? 'Acquiring location...' : 'Auto-detected from browser'}
                    className="w-full px-4 py-2 bg-zinc-800/50 border border-zinc-700 rounded-lg text-white cursor-not-allowed pr-10"
                  />
                  {fetchingLocation && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-yellow-400">
                      ⏳
                    </span>
                  )}
                  {!fetchingLocation && formData.location && !locationFetchError && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-400" title="Location verified">✓</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={fetchCurrentLocation}
                  disabled={fetchingLocation}
                  className="shrink-0 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-black text-xs font-bold px-3 py-2 rounded-lg transition-colors"
                >
                  {fetchingLocation ? 'Fetching...' : '⟳ Refresh'}
                </button>
              </div>
              {locationFetchError && (
                <p className="mt-1.5 text-xs text-rose-400 flex items-center gap-1">
                  ⚠️ {locationFetchError}
                </p>
              )}
              {!fetchingLocation && formData.location && !locationFetchError && (
                <p className="mt-1.5 text-xs text-emerald-400 flex items-center gap-1">
                  🛰️ Auto-detected: {formData.location}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <ValidatedField
                as="textarea"
                fieldName="correspondenceAddress"
                label="Correspondence Address"
                name="correspondenceAddress"
                value={formData.correspondenceAddress}
                onChange={handleChange}
                rows={2}
                placeholder="Current mailing address"
              />
              <ValidatedField
                as="textarea"
                fieldName="permanentAddress"
                label="Permanent Address"
                name="permanentAddress"
                value={formData.permanentAddress}
                onChange={handleChange}
                rows={2}
                placeholder="Permanent address"
              />
            </div>
          </div>

          {/* ── Financial & Bank ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Briefcase size={14} />, 'Financial & Bank Details')}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ValidatedField
                as="input"
                fieldName="bankName"
                label="Bank Name"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                placeholder="SBI / HDFC / ICICI…"
              />
              <ValidatedField
                as="input"
                fieldName="bankAccount"
                label="Account Number"
                name="bankAccount"
                value={formData.bankAccount}
                onChange={handleChange}
                placeholder="9–18 digit account"
                inputMode="numeric"
              />
              <ValidatedField
                as="input"
                fieldName="pan"
                label="PAN Number"
                name="pan"
                value={formData.pan}
                onChange={handleChange}
                placeholder="ABCDE1234F"
                className="uppercase"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
              <ValidatedField
                as="input"
                fieldName="pfAccount"
                label="PF Account"
                name="pfAccount"
                value={formData.pfAccount}
                onChange={handleChange}
                placeholder="PF Account number"
              />
              <ValidatedField
                as="input"
                fieldName="esiAccount"
                label="ESI Account"
                name="esiAccount"
                value={formData.esiAccount}
                onChange={handleChange}
                placeholder="17-digit ESI number"
                inputMode="numeric"
              />
              <ValidatedField
                as="input"
                fieldName="uan"
                label="UAN"
                name="uan"
                value={formData.uan}
                onChange={handleChange}
                placeholder="12-digit UAN"
                inputMode="numeric"
              />
            </div>
          </div>

          {/* ── Profile Images & Signatures ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<ImageIcon size={14} />, 'Profile Images & Signatures')}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Profile Photo */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground self-start">
                  Profile Photo
                </span>
                <div className="relative group w-24 h-24 rounded-full overflow-hidden border border-border bg-muted flex items-center justify-center">
                  {formData.profileImage ? (
                    <img src={formData.profileImage} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User size={32} className="text-muted-foreground" />
                  )}
                  {isUploadingProfile && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent" />
                    </div>
                  )}
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    ref={profileInputRef}
                    onChange={handleProfileImageSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => profileInputRef.current?.click()}
                    disabled={isUploadingProfile}
                    className="flex items-center gap-1.5 text-xs py-1 px-3"
                  >
                    <Upload size={12} /> {formData.profileImage ? 'Change Image' : 'Upload Image'}
                  </Button>
                </div>
                <div className="w-full">
                  <ValidatedField
                    as="input"
                    fieldName="profileImage"
                    label="Or Profile Image URL"
                    name="profileImage"
                    type="url"
                    value={formData.profileImage}
                    onChange={handleChange}
                    placeholder="https://example.com/avatar.jpg"
                    className="text-xs"
                    hideCounter
                  />
                </div>
              </div>

              {/* Cover Photo */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground self-start">
                  Cover Photo
                </span>
                <div className="relative group w-full aspect-[2/1] rounded-xl overflow-hidden border border-border bg-muted flex items-center justify-center">
                  {formData.coverImage ? (
                    <img src={formData.coverImage} alt="Cover" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={32} className="text-muted-foreground" />
                  )}
                  {isUploadingCover && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent" />
                    </div>
                  )}
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    ref={coverInputRef}
                    onChange={handleCoverImageSelect}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="flex items-center gap-1.5 text-xs py-1 px-3"
                  >
                    <Upload size={12} /> {formData.coverImage ? 'Change Cover' : 'Upload Cover'}
                  </Button>
                </div>
                <div className="w-full">
                  <ValidatedField
                    as="input"
                    fieldName="coverImage"
                    label="Or Cover Image URL"
                    name="coverImage"
                    type="url"
                    value={formData.coverImage}
                    onChange={handleChange}
                    placeholder="https://example.com/cover.jpg"
                    className="text-xs"
                    hideCounter
                  />
                </div>
              </div>

              {/* Digital Signature */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground self-start">
                  Digital Signature
                </span>
                <div className="relative group w-full aspect-[2/1] rounded-xl overflow-hidden border border-border bg-white flex items-center justify-center p-2">
                  {formData.digitalSignature ? (
                    <img src={formData.digitalSignature} alt="Signature" className="h-full object-contain" />
                  ) : (
                    <FileText size={32} className="text-zinc-400" />
                  )}
                  {isUploadingSignature && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-primary border-t-transparent" />
                    </div>
                  )}
                </div>
                <div>
                  <input
                    type="file"
                    accept="image/*"
                    ref={signatureInputRef}
                    onChange={handleSignatureUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => signatureInputRef.current?.click()}
                    disabled={isUploadingSignature}
                    className="flex items-center gap-1.5 text-xs py-1 px-3"
                  >
                    <Upload size={12} /> {formData.digitalSignature ? 'Change Signature' : 'Upload Signature'}
                  </Button>
                </div>
                <div className="w-full">
                  <ValidatedField
                    as="input"
                    fieldName="digitalSignature"
                    label="Or Signature URL"
                    name="digitalSignature"
                    type="url"
                    value={formData.digitalSignature}
                    onChange={handleChange}
                    placeholder="https://example.com/sig.png"
                    className="text-xs"
                    hideCounter
                  />
                </div>
              </div>
            </div>
          </div>

          {/* ── Documents ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6 space-y-6">
            {sectionHeader(<FileText size={14} />, 'Documents')}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Educational Documents */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Educational Documents
                </span>
                
                {formData.educationalDocuments && formData.educationalDocuments.length > 0 && (
                  <div className="space-y-2">
                    {formData.educationalDocuments.map((doc: any, index: number) => (
                      <div key={index} className="flex items-center justify-between bg-zinc-800/40 border border-white/5 px-3 py-2 rounded-xl text-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          className="text-yellow-500 hover:underline font-medium truncate max-w-[180px] text-left"
                        >
                          {doc.originalName || doc.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveEduDoc(index)}
                          className="text-red-500 hover:text-red-400 transition-colors p-1"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,application/pdf"
                    ref={eduDocsInputRef}
                    onChange={handleEduDocsUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => eduDocsInputRef.current?.click()}
                    disabled={isUploadingEdu}
                  >
                    {isUploadingEdu ? 'Uploading...' : 'Upload Educational Document(s)'}
                  </Button>
                  <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                    Only images/PDFs are allowed
                  </p>
                </div>
              </div>

              {/* Professional Documents */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Professional Documents
                </span>
                
                {formData.professionalDocuments && formData.professionalDocuments.length > 0 && (
                  <div className="space-y-2">
                    {formData.professionalDocuments.map((doc: any, index: number) => (
                      <div key={index} className="flex items-center justify-between bg-zinc-800/40 border border-white/5 px-3 py-2 rounded-xl text-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          className="text-yellow-500 hover:underline font-medium truncate max-w-[180px] text-left"
                        >
                          {doc.originalName || doc.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveProfDoc(index)}
                          className="text-red-500 hover:text-red-400 transition-colors p-1"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,application/pdf"
                    ref={profDocsInputRef}
                    onChange={handleProfDocsUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => profDocsInputRef.current?.click()}
                    disabled={isUploadingProf}
                  >
                    {isUploadingProf ? 'Uploading...' : 'Upload Professional Document(s)'}
                  </Button>
                  <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                    Only images/PDFs are allowed
                  </p>
                </div>
              </div>

              {/* Personal Documents */}
              <div className="bg-background/20 border border-border/50 rounded-2xl p-4 space-y-4">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Personal Documents
                </span>
                
                {formData.personalDocuments && formData.personalDocuments.length > 0 && (
                  <div className="space-y-2">
                    {formData.personalDocuments.map((doc: any, index: number) => (
                      <div key={index} className="flex items-center justify-between bg-zinc-800/40 border border-white/5 px-3 py-2 rounded-xl text-xs">
                        <button
                          type="button"
                          onClick={() => setSelectedDoc(doc)}
                          className="text-yellow-500 hover:underline font-medium truncate max-w-[180px] text-left"
                        >
                          {doc.originalName || doc.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemovePersonalDoc(index)}
                          className="text-red-500 hover:text-red-400 transition-colors p-1"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                <div>
                  <input
                    type="file"
                    multiple
                    accept="image/*,application/pdf"
                    ref={personalDocsInputRef}
                    onChange={handlePersonalDocsUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="w-full"
                    onClick={() => personalDocsInputRef.current?.click()}
                    disabled={isUploadingPersonal}
                  >
                    {isUploadingPersonal ? 'Uploading...' : 'Upload Personal Document(s)'}
                  </Button>
                  <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                    Only images/PDFs are allowed
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* ── Gallery Images ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            <ImageGallery
              images={formData.galleryImages || []}
              onImagesChange={(images) => updateFormData({ ...formData, galleryImages: images })}
              onImageUpload={async (file) => {
                const res = await uploadService.uploadImage(file);
                return res.data.url;
              }}
              title="Gallery Photos"
              description="Add photos of yourself, work events, or achievements."
              cropAspectRatio={undefined}
            />
          </div>

          {/* ── Theme Preferences ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Palette size={14} />, 'Theme Preferences')}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { key: 'primaryColor', label: 'Primary Color' },
                { key: 'backgroundColor', label: 'Background Color' },
                { key: 'textColor', label: 'Text Color' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                    {label}
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="color"
                      name={`theme.${key}`}
                      value={(formData.themePreferences as Record<string, string>)[key]}
                      onChange={handleChange}
                      className="w-10 h-10 rounded-lg cursor-pointer border border-border"
                    />
                    <span className="text-xs text-muted-foreground font-mono">
                      {(formData.themePreferences as Record<string, string>)[key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end mt-3">
              <button
                type="button"
                onClick={() =>
                  updateFormData({
                    ...formData,
                    themePreferences: {
                      primaryColor: '#D4AF37',
                      backgroundColor: '#000000',
                      textColor: '#FFFFFF',
                    },
                  })
                }
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground border border-border rounded-lg px-3 py-1.5 transition-colors hover:bg-muted"
              >
                <Palette size={12} /> Reset to Default
              </button>
            </div>
          </div>

          {/* ── Social Links ── */}
          <div className="bg-zinc-900/60 border border-white/10 rounded-2xl p-6">
            {sectionHeader(<Globe size={14} />, 'Social Links')}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { name: 'social.github', icon: <Github size={14} />, field: 'social.github', placeholder: 'https://github.com/…' },
                { name: 'social.linkedin', icon: <Linkedin size={14} />, field: 'social.linkedin', placeholder: 'https://linkedin.com/in/…' },
                { name: 'social.portfolio', icon: <Globe size={14} />, field: 'social.portfolio', placeholder: 'https://…' },
                { name: 'social.twitter', icon: <Twitter size={14} />, field: 'social.twitter', placeholder: 'https://twitter.com/…' },
                { name: 'social.instagram', icon: <Instagram size={14} />, field: 'social.instagram', placeholder: 'https://instagram.com/…' },
                { name: 'social.facebook', icon: <Facebook size={14} />, field: 'social.facebook', placeholder: 'https://facebook.com/…' },
              ].map(({ name, icon, field, placeholder }) => {
                const platform = name.split('.')[1];
                const platformKey = platform as keyof typeof formData.socialLinks;
                return (
                  <div key={name} className="relative">
                    <span className="absolute left-3 top-[2.3rem] text-muted-foreground z-10">
                      {icon}
                    </span>
                    <ValidatedField
                      as="input"
                      fieldName={field}
                      label={platform.charAt(0).toUpperCase() + platform.slice(1)}
                      name={name}
                      type="url"
                      value={formData.socialLinks[platformKey] || ''}
                      onChange={handleChange}
                      placeholder={placeholder}
                      className="pl-9"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Bottom Actions ── */}
          <div className="flex gap-3 justify-end pb-8">
            <Button type="button" variant="secondary" onClick={handleCancel} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading} className="flex items-center gap-2">
              <Save size={16} /> Save Changes
            </Button>
          </div>

        </form>
      </div>
      </div>
      <ToastContainer toasts={toast.toasts} onClose={toast.removeToast} />
      <DocumentPreviewModal
        isOpen={previewOpen}
        file={pendingFile}
        onProceed={handleProceedUpload}
        onCancel={handleCancelUpload}
        onChangeFile={handleChangeFile}
        isUploading={isUploadingEdu || isUploadingProf}
      />
      <ImageCropper
        isOpen={cropperOpen}
        onClose={() => { setCropperOpen(false); setCropperTarget(null); setCropperFile(null); }}
        onCrop={handleCropperApply}
        aspectRatio={cropperTarget === 'profile' ? 1 : 2.5}
        title={cropperTarget === 'profile' ? 'Crop Profile Photo' : 'Crop Cover Photo'}
        initialFile={cropperFile}
      />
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
