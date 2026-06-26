'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Save, Github, Linkedin, Twitter, Instagram, Facebook,
  Calendar, Briefcase, Phone, Globe, User, Image as ImageIcon, Palette, Upload, FileText,
} from 'lucide-react';
import { employeeAuthService } from '@/lib/services/employeeAuth.service';
import { uploadService } from '@/lib/services/upload.service';
import type { Employee } from '@/types/employee.types';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/Button';
import { ValidatedField } from '@/components/ui/ValidatedField';
import { ProfileImageUpload } from '@/components/ui/ProfileImageUpload';
import { ImageCropper } from '@/components/ui/ImageCropper';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee;
  onUpdate: (updatedEmployee: Employee) => void;
}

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
    // Personal details
    phoneNumber: employee.phoneNumber || '',
    fatherName: employee.fatherName || '',
    gender: employee.gender || '',
    aadharNumber: employee.aadharNumber || '',
    location: employee.location || '',
    correspondenceAddress: employee.correspondenceAddress || '',
    permanentAddress: employee.permanentAddress || '',
    // Financial / Bank
    bankName: employee.bankName || '',
    bankAccount: employee.bankAccount || '',
    pan: employee.pan || '',
    pfAccount: employee.pfAccount || '',
    esiAccount: employee.esiAccount || '',
    uan: employee.uan || '',
    digitalSignature: employee.digitalSignature || '',
  };
}

export function EditProfileModal({ isOpen, onClose, employee, onUpdate }: EditProfileModalProps) {
  const CACHE_KEY = `${CACHE_KEY_PREFIX}${employee._id}`;

  const [formData, setFormData] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(CACHE_KEY);
      if (saved) {
        try { return JSON.parse(saved); } catch {}
      }
    }
    return buildInitialState(employee);
  });

  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const [isUploadingProfile, setIsUploadingProfile] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);
  const [selectedSignatureFile, setSelectedSignatureFile] = useState<File | null>(null);
  const [showSignatureCropper, setShowSignatureCropper] = useState(false);
  const signatureContainerRef = useRef<HTMLDivElement>(null);

  const profileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Backspace') {
        const activeEl = document.activeElement;
        const isInput = activeEl && (
          activeEl.tagName === 'INPUT' || 
          activeEl.tagName === 'TEXTAREA' || 
          activeEl.getAttribute('contenteditable') === 'true'
        );
        if (!isInput) {
          e.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleProfileImageChange = async (file: File) => {
    setIsUploadingProfile(true);
    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        updateFormData({ ...formData, profileImage: response.data.url });
        toast.success('Uploaded', 'Profile image uploaded successfully');
      }
    } catch (err: any) {
      toast.error('Upload Failed', err.message || 'Failed to upload profile image');
      throw err;
    } finally {
      setIsUploadingProfile(false);
    }
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        updateFormData({ ...formData, coverImage: response.data.url });
        toast.success('Uploaded', 'Cover image uploaded successfully');
      }
    } catch (err: any) {
      toast.error('Upload Failed', err.message || 'Failed to upload cover image');
    } finally {
      setIsUploadingCover(false);
    }
  };

  const uploadSignatureFile = async (file: File) => {
    setIsUploadingSignature(true);
    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        updateFormData({ ...formData, digitalSignature: response.data.url });
        toast.success('Uploaded', 'Signature image uploaded successfully');
      }
    } catch (err: any) {
      toast.error('Upload Failed', err.message || 'Failed to upload signature image');
    } finally {
      setIsUploadingSignature(false);
    }
  };

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error('File Too Large', 'Signature image must be less than 2MB.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid File Type', 'Signature must be an image file.');
      return;
    }

    setSelectedSignatureFile(file);
    setShowSignatureCropper(true);
  };

  const updateFormData = (newData: typeof formData) => {
    setFormData(newData);
    localStorage.setItem(CACHE_KEY, JSON.stringify(newData));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const payload: Record<string, any> = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone || undefined,
        bio: formData.bio || undefined,
        profileImage: formData.profileImage || undefined,
        coverImage: formData.coverImage || undefined,
        themePreferences: formData.themePreferences,
        socialLinks: formData.socialLinks,
        // Personal details
        phoneNumber: formData.phoneNumber || undefined,
        fatherName: formData.fatherName || undefined,
        gender: formData.gender || undefined,
        aadharNumber: formData.aadharNumber || undefined,
        location: formData.location || undefined,
        correspondenceAddress: formData.correspondenceAddress || undefined,
        permanentAddress: formData.permanentAddress || undefined,
        // Financial
        bankName: formData.bankName || undefined,
        bankAccount: formData.bankAccount || undefined,
        pan: formData.pan ? formData.pan.toUpperCase() : undefined,
        pfAccount: formData.pfAccount || undefined,
        esiAccount: formData.esiAccount || undefined,
        uan: formData.uan || undefined,
        digitalSignature: formData.digitalSignature || undefined,
      };

      if (formData.birthday) payload.birthday = new Date(formData.birthday);
      if (formData.skills) {
        payload.skills = formData.skills.split(',').map((s: string) => s.trim()).filter(Boolean);
      }

      await employeeAuthService.updateProfile(payload);
      toast.success('Profile Updated', 'Your profile details have been successfully saved.');
      localStorage.removeItem(CACHE_KEY);

      onUpdate({
        ...employee,
        ...payload,
        socialLinks: { ...employee.socialLinks, ...payload.socialLinks },
        themePreferences: { ...employee.themePreferences, ...payload.themePreferences },
      });
      onClose();
    } catch (err: any) {
      console.error('Failed to update profile', err);
      toast.error('Update Failed', err.message || 'There was an error updating your profile.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const sectionHeader = (icon: React.ReactNode, title: string) => (
    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2 pb-2 border-b border-border/50 mb-4">
      {icon} {title}
    </h3>
  );

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          className="bg-card w-full max-w-3xl rounded-3xl border border-border shadow-2xl overflow-hidden my-8"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/20">
            <h2 className="text-xl font-black text-foreground">Edit Profile</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-muted transition-colors"
            >
              <X size={18} className="text-muted-foreground hover:text-foreground" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-8 max-h-[78vh] overflow-y-auto">

            {/* ── Basic Identity ── */}
            <div>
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

            {/* ── Contact & Details ── */}
            <div>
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
            <div>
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
                <ValidatedField
                  as="input"
                  fieldName="location"
                  label="Location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Hyderabad"
                />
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
            <div>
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
            <div>
              {sectionHeader(<ImageIcon size={14} />, 'Profile Images & Signatures')}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Profile Photo */}
                <div className="bg-background/20 border border-border/50 rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
                  <ProfileImageUpload
                    currentImage={formData.profileImage}
                    onImageChange={handleProfileImageChange}
                    isUploading={isUploadingProfile}
                    size="sm"
                    label="Profile Photo"
                  />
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
                      onChange={handleCoverImageUpload}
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
                <div ref={signatureContainerRef} className="bg-background/20 border border-border/50 rounded-2xl p-4 flex flex-col items-center text-center space-y-3 relative">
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

                  <ImageCropper
                    isOpen={showSignatureCropper}
                    onClose={() => {
                      setShowSignatureCropper(false);
                      setSelectedSignatureFile(null);
                    }}
                    onCrop={(croppedFile) => {
                      uploadSignatureFile(croppedFile);
                      setShowSignatureCropper(false);
                      setSelectedSignatureFile(null);
                    }}
                    aspectRatio={2.5}
                    title="Crop Signature"
                    initialFile={selectedSignatureFile}
                    triggerRef={signatureContainerRef}
                  />
                </div>
              </div>
            </div>

            {/* ── Theme Preferences ── */}
            <div>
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
                        value={(formData.themePreferences as any)[key]}
                        onChange={handleChange}
                        className="w-10 h-10 rounded-lg cursor-pointer border border-border"
                      />
                      <span className="text-xs text-muted-foreground font-mono">
                        {(formData.themePreferences as any)[key]}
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
            <div>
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

            {/* ── Actions ── */}
            <div className="flex gap-3 justify-end pt-2 border-t border-border">
              <Button type="button" variant="secondary" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={isLoading} className="flex items-center gap-2">
                <Save size={16} /> Save Changes
              </Button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
