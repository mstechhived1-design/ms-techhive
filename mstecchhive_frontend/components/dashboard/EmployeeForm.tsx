'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { employeeService, uploadService, departmentService, type Department } from '@/lib/services';
import type { Employee, CreateEmployeeData } from '@/types/employee.types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ValidatedField } from '@/components/ui/ValidatedField';
import { motion } from 'framer-motion';
import { Plus, X, Linkedin, Github, Globe, Twitter, Instagram, Facebook, Link2, Save, ArrowLeft, Trash2, AlertTriangle } from 'lucide-react';
import { ProfileImageUpload } from '@/components/ui/ProfileImageUpload';
import { ImageGallery } from '@/components/ui/ImageGallery';
import { ImageCropper } from '@/components/ui/ImageCropper';
import { useToast, ToastContainer } from '@/components/ui/Toast';
import { FileViewerModal } from '@/components/ui/FileViewerModal';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/contexts/LanguageContext';
import { getApiUrl } from '@/lib/config/env';

interface EmployeeFormProps {
  employee?: Employee;
  mode: 'create' | 'edit';
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function EmployeeForm({ employee, mode, onSuccess, onCancel }: EmployeeFormProps) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [shifts, setShifts] = useState<any[]>([]);

  const CACHE_KEY = mode === 'create' ? 'createEmployeeDraft' : `editEmployeeDraft_${employee?._id}`;

  const [formData, setFormData] = useState<CreateEmployeeData>(() => {
    if (typeof window !== 'undefined' && mode === 'create') {
      const saved = localStorage.getItem(CACHE_KEY);
      if (saved) return JSON.parse(saved);
    }
    return {
      empId: employee?.empId || '',
      firstName: employee?.firstName || '',
      lastName: employee?.lastName || '',
      email: employee?.email || '',
      phone: employee?.phone || '',
      password: '',
      position: employee?.position || '',
      department: employee?.department || '',
      shift: employee?.shift?._id || employee?.shift || '',
      bio: employee?.bio || '',
      skills: employee?.skills || [],
      galleryImages: employee?.galleryImages || [],
      achievements: employee?.achievements || [],
      socialLinks: employee?.socialLinks || {},
      birthday: employee?.birthday ? new Date(employee.birthday).toISOString().split('T')[0] : '',
      joinDate: employee?.joinDate ? new Date(employee.joinDate).toISOString().split('T')[0] : '',
      status: employee?.status || 'active',
      profileImage: employee?.profileImage || '',
      
      // New fields
      businessRole: employee?.businessRole || 'Employee',
      canWorkFromHome: employee?.canWorkFromHome !== undefined ? employee.canWorkFromHome : false,
      phoneNumber: employee?.phoneNumber || '',
      designation: employee?.designation || '',
      location: employee?.location || '',
      employeeId: employee?.employeeId || '',
      bankName: employee?.bankName || '',
      bankAccount: employee?.bankAccount || '',
      pan: employee?.pan || '',
      digitalSignature: employee?.digitalSignature || null,
      fatherName: employee?.fatherName || '',
      gender: employee?.gender || '',

      aadharNumber: employee?.aadharNumber || '',
      dateOfJoining: employee?.dateOfJoining || '',
      confirmationDate: employee?.confirmationDate || '',
      resignationDate: employee?.resignationDate || '',
      branch: employee?.branch || '',
      category: employee?.category || '',
      scale: employee?.scale || '',
      payMode: employee?.payMode || 'TRANSFER',
      correspondenceAddress: employee?.correspondenceAddress || '',
      permanentAddress: employee?.permanentAddress || '',
      workLocation: employee?.workLocation || '',
      companyAddress: employee?.companyAddress || '',
      pfAccount: employee?.pfAccount || '',
      esiAccount: employee?.esiAccount || '',
      uan: employee?.uan || '',
      weeklyOff: employee?.weeklyOff || '',
      daysOff: employee?.daysOff !== undefined ? employee.daysOff : 0,
      paidHolidays: employee?.paidHolidays !== undefined ? employee.paidHolidays : 0,
      unpaidHolidays: employee?.unpaidHolidays !== undefined ? employee.unpaidHolidays : 0,
      absentDays: employee?.absentDays !== undefined ? employee.absentDays : 0,
      compensableDays: employee?.compensableDays !== undefined ? employee.compensableDays : 0,
      paidLeaves: employee?.paidLeaves !== undefined ? employee.paidLeaves : 0,
      basicSalary: employee?.basicSalary !== undefined ? employee.basicSalary : 20000,
      educationalDocuments: employee?.educationalDocuments || [],
      professionalDocuments: employee?.professionalDocuments || [],
      personalDocuments: employee?.personalDocuments || [],
    };
  });

  useEffect(() => {
    if (formData) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(formData));
    }
  }, [formData, CACHE_KEY]);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isUploadingDocs, setIsUploadingDocs] = useState(false);
  const [isUploadingProfDocs, setIsUploadingProfDocs] = useState(false);
  const [isUploadingPersonalDocs, setIsUploadingPersonalDocs] = useState(false);
  const [isUploadingSignature, setIsUploadingSignature] = useState(false);
  const [selectedSignatureFile, setSelectedSignatureFile] = useState<File | null>(null);
  const [showSignatureCropper, setShowSignatureCropper] = useState(false);
  const signatureContainerRef = useRef<HTMLDivElement>(null);
  const [achievementForm, setAchievementForm] = useState({ title: '', description: '', date: '' });
  
  const [selectedDoc, setSelectedDoc] = useState<any>(null);

  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const response = await departmentService.getDepartments({ status: 'active' });
        setDepartments(response.data || []);
      } catch (error) {
        console.error('Error fetching departments:', error);
      }
    };
    const fetchShifts = async () => {
      try {
        // Fetch shifts for the dropdown
        // getApiUrl returns the full url including /api, but we need it since our shifts route is on the backend
        const token = localStorage.getItem('token');
        const res = await fetch(`${getApiUrl().replace(/\/api$/, '')}/api/shifts`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setShifts(data.data);
        }
      } catch (err) {
        console.error('Failed to fetch shifts', err);
      }
    };
    fetchDepartments();
    fetchShifts();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleAddSkill = () => {
    if (skillInput.trim() && !formData.skills?.includes(skillInput.trim())) {
      setFormData((prev) => ({
        ...prev,
        skills: [...(prev.skills || []), skillInput.trim()],
      }));
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: prev.skills?.filter((s) => s !== skill) || [],
    }));
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    setErrors((prev) => ({ ...prev, profileImage: '' }));

    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        setFormData((prev) => ({
          ...prev,
          profileImage: response.data.url,
        }));
        toast.success('Image Uploaded', 'Profile image uploaded successfully');
      }
    } catch (error: any) {
      setErrors((prev) => ({ ...prev, profileImage: error.message || 'Failed to upload image' }));
      toast.error('Upload Failed', error.message || 'Failed to upload image');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleGalleryUpload = async (file: File): Promise<string> => {
    const response = await uploadService.uploadImage(file);
    if (response.success && response.data) {
      return response.data.url;
    }
    throw new Error('Failed to upload image');
  };

  const handleGalleryImagesChange = (images: string[]) => {
    setFormData((prev) => ({
      ...prev,
      galleryImages: images,
    }));
  };

  const handleAddAchievement = () => {
    if (!achievementForm.title.trim() || !achievementForm.description.trim()) {
      return;
    }

    setFormData((prev) => ({
      ...prev,
      achievements: [
        ...(prev.achievements || []),
        {
          title: achievementForm.title,
          description: achievementForm.description,
          date: achievementForm.date || new Date().toISOString(),
        },
      ],
    }));

    setAchievementForm({ title: '', description: '', date: '' });
  };

  const handleRemoveAchievement = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      achievements: prev.achievements?.filter((_, i) => i !== index) || [],
    }));
  };

  const handleSocialLinkChange = (platform: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [platform]: value,
      },
    }));
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const newDocs = [...(formData.educationalDocuments || [])];
    
    // Validation: Maximum number of files (e.g., 5 total)
    if (newDocs.length + files.length > 5) {
      toast.error('Limit Exceeded', 'You can upload a maximum of 5 educational documents.');
      return;
    }

    setIsUploadingDocs(true);
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validation: File size limit (e.g., 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File Too Large', `${file.name} is larger than the 5MB limit.`);
        continue;
      }

      // Validation: File type (PDF or Image)
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        toast.error('Invalid File Type', `${file.name} must be a PDF or Image file.`);
        continue;
      }

      try {
        const response = await uploadService.uploadDocument(file);
        if (response.success && response.data) {
          newDocs.push({
            name: file.name.split('.')[0] || 'Document',
            originalName: file.name,
            url: response.data.url,
            size: file.size,
            mimeType: file.type,
            uploadDate: new Date().toISOString()
          });
        }
      } catch (err: any) {
        toast.error('Upload Failed', err.message || 'Failed to upload document');
      }
    }
    
    setFormData(prev => ({
      ...prev,
      educationalDocuments: newDocs
    }));
    setIsUploadingDocs(false);
  };

  const handleRemoveDocument = (index: number) => {
    setFormData(prev => ({
      ...prev,
      educationalDocuments: prev.educationalDocuments?.filter((_, i) => i !== index) || []
    }));
  };

  const handleProfDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const newDocs = [...(formData.professionalDocuments || [])];
    
    // Validation: Maximum number of files (e.g., 5 total)
    if (newDocs.length + files.length > 5) {
      toast.error('Limit Exceeded', 'You can upload a maximum of 5 professional documents.');
      return;
    }

    setIsUploadingProfDocs(true);
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validation: File size limit (e.g., 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File Too Large', `${file.name} is larger than the 5MB limit.`);
        continue;
      }

      // Validation: File type (PDF or Image)
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        toast.error('Invalid File Type', `${file.name} must be a PDF or Image file.`);
        continue;
      }

      try {
        const response = await uploadService.uploadDocument(file);
        if (response.success && response.data) {
          newDocs.push({
            name: file.name.split('.')[0] || 'Document',
            originalName: file.name,
            url: response.data.url,
            size: file.size,
            mimeType: file.type,
            uploadDate: new Date().toISOString()
          });
        }
      } catch (err: any) {
        toast.error('Upload Failed', err.message || 'Failed to upload document');
      }
    }
    
    setFormData(prev => ({
      ...prev,
      professionalDocuments: newDocs
    }));
    setIsUploadingProfDocs(false);
  };

  const handleRemoveProfDocument = (index: number) => {
    setFormData(prev => ({
      ...prev,
      professionalDocuments: prev.professionalDocuments?.filter((_, i) => i !== index) || []
    }));
  };

  const handlePersonalDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    const newDocs = [...(formData.personalDocuments || [])];
    
    // Validation: Maximum number of files (e.g., 5 total)
    if (newDocs.length + files.length > 5) {
      toast.error('Limit Exceeded', 'You can upload a maximum of 5 personal documents.');
      return;
    }

    setIsUploadingPersonalDocs(true);
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validation: File size limit (e.g., 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File Too Large', `${file.name} is larger than the 5MB limit.`);
        continue;
      }

      // Validation: File type (PDF or Image)
      const isImage = file.type.startsWith('image/');
      const isPdf = file.type === 'application/pdf';
      if (!isImage && !isPdf) {
        toast.error('Invalid File Type', `${file.name} must be a PDF or Image file.`);
        continue;
      }

      try {
        const response = await uploadService.uploadDocument(file);
        if (response.success && response.data) {
          newDocs.push({
            name: file.name.split('.')[0] || 'Document',
            originalName: file.name,
            url: response.data.url,
            size: file.size,
            mimeType: file.type,
            uploadDate: new Date().toISOString()
          });
        }
      } catch (err: any) {
        toast.error('Upload Failed', err.message || 'Failed to upload document');
      }
    }
    
    setFormData(prev => ({
      ...prev,
      personalDocuments: newDocs
    }));
    setIsUploadingPersonalDocs(false);
  };

  const handleRemovePersonalDocument = (index: number) => {
    setFormData(prev => ({
      ...prev,
      personalDocuments: prev.personalDocuments?.filter((_, i) => i !== index) || []
    }));
  };

  const handleSignatureUpload = async (file: File) => {
    // Validation: File size limit (e.g., 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast.error('File Too Large', 'Signature image must be less than 2MB.');
      return;
    }

    // Validation: File type
    if (!file.type.startsWith('image/')) {
      toast.error('Invalid File Type', 'Signature must be an image file.');
      return;
    }

    setIsUploadingSignature(true);
    try {
      const response = await uploadService.uploadImage(file);
      if (response.success && response.data) {
        setFormData(prev => ({
          ...prev,
          digitalSignature: response.data.url
        }));
        toast.success('Signature Uploaded', 'Digital signature uploaded successfully');
      }
    } catch (err: any) {
      toast.error('Upload Failed', err.message || 'Failed to upload signature');
    } finally {
      setIsUploadingSignature(false);
    }
  };

  const validate = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.position.trim()) {
      newErrors.position = 'Position is required';
    }

    if (formData.phone) {
      const cleaned = formData.phone.replace(/[-()\s+]/g, '');
      if (cleaned.length < 7 || cleaned.length > 15 || !/^\d+$/.test(cleaned)) {
        newErrors.phone = 'Please enter a valid phone number (7-15 digits)';
      }
    }

    if (formData.phoneNumber) {
      const cleaned = formData.phoneNumber.replace(/[-()\s+]/g, '');
      if (cleaned.length < 7 || cleaned.length > 15 || !/^\d+$/.test(cleaned)) {
        newErrors.phoneNumber = 'Please enter a valid secondary phone number (7-15 digits)';
      }
    }

    if (mode === 'create' && formData.password) {
      if (formData.password.length < 6) {
        newErrors.password = 'Password must be at least 6 characters';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      toast.error('Validation Error', 'Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    const submitData = {
      ...formData,
      shift: formData.shift === '' ? null : formData.shift,
    };

    try {
      if (mode === 'edit' && employee?._id) {
        await employeeService.updateEmployee(employee._id, submitData);
        toast.success('Employee Updated', 'Employee has been updated successfully');
      } else {
        await employeeService.createEmployee(submitData);
        toast.success('Employee Created', 'New employee has been added successfully');
      }

      // Clear cache to ensure fresh data
      localStorage.removeItem('employees_cache');
      localStorage.removeItem('employees_cache_time');
      localStorage.removeItem(CACHE_KEY);

      if (onSuccess) {
        onSuccess();
      } else {
        router.push('/dashboard/employees');
      }
    } catch (error: any) {
      console.error('Error submitting employee:', error);
      setErrors({ submit: error.message || 'Failed to save employee. Please try again.' });
      toast.error('Save Failed', error.message || 'Failed to save employee');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!employee?._id || !isAdmin) return;

    if (formData.status === 'active') {
      toast.warning('Cannot Delete', 'Please set status to Inactive or Former first.');
      return;
    }

    setIsDeleting(true);
    try {
      await employeeService.deleteEmployee(employee._id);
      toast.success('Deleted', 'Employee has been removed');
      localStorage.removeItem('employees_cache');
      localStorage.removeItem('employees_cache_time');
      router.push('/dashboard/employees');
    } catch (error: any) {
      toast.error('Delete Failed', error.message || 'Failed to delete employee');
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-4">
        {/* Header */}
        <div className="mb-3">
          <Button
            variant="secondary"
            onClick={() => onCancel ? onCancel() : router.push('/dashboard/employees')}
            className="mb-2 flex items-center gap-2"
          >
            <ArrowLeft size={18} />
            Back to Employees
          </Button>
          <div className="mb-3">
            <h1 className="text-2xl font-bold text-yellow-500 flex items-center gap-2">
              {mode === 'edit' ? 'Edit Employee Details' : 'Add New Employee'}
            </h1>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {mode === 'edit' 
                ? 'Update employee information and profile details'
                : 'Complete the form below to add a new team member'}
            </p>
          </div>
        </div>

        {/* Form */}
        <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-2xl p-4 md:p-6 shadow-2xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            {errors.submit && (
              <div className="bg-destructive/10 border border-destructive/20 text-destructive px-6 py-4 rounded-2xl text-sm font-medium">
                {errors.submit}
              </div>
            )}

            {/* Profile Image Upload */}
            <ProfileImageUpload
              currentImage={formData.profileImage}
              onImageChange={handleImageUpload}
              isUploading={uploadingImage}
              error={errors.profileImage}
              size="lg"
            />

            {/* Employee ID and Name Fields */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <ValidatedField
                  as="input"
                  fieldName="empId"
                  label="Employee ID"
                  name="empId"
                  value={formData.empId || ''}
                  onChange={handleChange}
                  error={errors.empId}
                  placeholder="Auto-generated if empty"
                  disabled={mode === 'edit'}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {mode === 'edit' ? 'Cannot be changed' : 'Leave empty to auto-generate'}
                </p>
              </div>
              <div>
                <ValidatedField
                  as="input"
                  fieldName="firstName"
                  label="First Name"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleChange}
                  error={errors.firstName}
                  required
                />
              </div>
              <div>
                <ValidatedField
                  as="input"
                  fieldName="lastName"
                  label="Last Name"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleChange}
                  error={errors.lastName}
                  required
                />
              </div>
            </div>

            {/* Contact Information */}
            <div className={`grid grid-cols-1 ${mode === 'create' ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6`}>
              <div>
                <ValidatedField
                  as="input"
                  fieldName="email"
                  label="Email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  error={errors.email}
                  required
                />
              </div>
              <div>
                <ValidatedField
                  as="input"
                  fieldName="phone"
                  label="Phone"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={handleChange}
                  error={errors.phone}
                />
              </div>
              {mode === 'create' && (
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="password"
                    label="Password"
                    type="password"
                    name="password"
                    value={formData.password || ''}
                    onChange={handleChange}
                    error={errors.password}
                    placeholder="Auto-generated if empty"
                  />
                </div>
              )}
            </div>

            {/* Job Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <ValidatedField
                  as="input"
                  fieldName="position"
                  label="Position"
                  name="position"
                  value={formData.position}
                  onChange={handleChange}
                  error={errors.position}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Department
                </label>
                <select
                  name="department"
                  value={formData.department}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background/50 text-foreground transition-all"
                >
                  <option value="">Select Department</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Shift (Schedule)
                </label>
                <select
                  name="shift"
                  value={formData.shift || ''}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background/50 text-foreground transition-all"
                >
                  <option value="">No Shift Assigned</option>
                  {shifts.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.startTime} - {s.endTime})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Bio */}
            <div>
              <ValidatedField
                as="textarea"
                fieldName="bio"
                label="Bio"
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows={4}
                placeholder="Tell us about this employee..."
              />
            </div>

            {/* Skills */}
            <div>
              <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                Skills
              </label>
              <div className="flex gap-3 mb-3">
                <Input
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  placeholder="Add a skill and press Enter"
                  className="bg-background/50 border-border/50"
                />
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleAddSkill}
                  className="shrink-0"
                >
                  <Plus size={18} />
                </Button>
              </div>
              {formData.skills && formData.skills.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.skills.map((skill, index) => (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-bold border border-primary/20 flex items-center gap-2 hover:bg-primary/20 transition-colors"
                    >
                      {skill}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-primary hover:text-primary/70 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </motion.span>
                  ))}
                </div>
              )}
            </div>

            {/* Gallery Images */}
            <ImageGallery
              images={formData.galleryImages || []}
              onImagesChange={handleGalleryImagesChange}
              onImageUpload={handleGalleryUpload}
              maxImages={8}
              title="Gallery Images (Optional)"
              description="Add images to showcase work, achievements, or team moments"
              allowReorder={true}
              cropAspectRatio={16/9}
            />

            {/* Achievements */}
            <div>
              <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                Achievements (Optional)
              </label>
              <div className="space-y-4 mb-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Input
                    placeholder="Achievement Title"
                    value={achievementForm.title}
                    onChange={(e) => setAchievementForm({ ...achievementForm, title: e.target.value })}
                    className="bg-background/50 border-border/50"
                  />
                  <Input
                    placeholder="Description"
                    value={achievementForm.description}
                    onChange={(e) => setAchievementForm({ ...achievementForm, description: e.target.value })}
                    className="bg-background/50 border-border/50"
                  />
                  <div className="flex gap-2">
                    <Input
                      type="date"
                      value={achievementForm.date}
                      onChange={(e) => setAchievementForm({ ...achievementForm, date: e.target.value })}
                      className="bg-background/50 border-border/50 flex-1"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={handleAddAchievement}
                      className="shrink-0"
                    >
                      <Plus size={18} />
                    </Button>
                  </div>
                </div>
              </div>
              {formData.achievements && formData.achievements.length > 0 && (
                <div className="space-y-3">
                  {formData.achievements.map((achievement, index) => (
                    <div
                      key={index}
                      className="bg-muted/50 border border-border rounded-xl p-4 flex items-start justify-between gap-4"
                    >
                      <div className="flex-1">
                        <h4 className="font-bold text-foreground mb-1">{achievement.title}</h4>
                        <p className="text-sm text-muted-foreground mb-2">{achievement.description}</p>
                        {achievement.date && (
                          <p className="text-xs text-muted-foreground">
                            {new Date(achievement.date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveAchievement(index)}
                        className="w-8 h-8 rounded-lg bg-background hover:bg-background/80 border border-border flex items-center justify-center transition-colors shrink-0"
                      >
                        <X size={16} className="text-foreground" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Social Links */}
            <div>
              <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4">
                Social Links (Optional)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Linkedin className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="LinkedIn URL"
                    value={formData.socialLinks?.linkedin || ''}
                    onChange={(e) => handleSocialLinkChange('linkedin', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Github className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="GitHub URL"
                    value={formData.socialLinks?.github || ''}
                    onChange={(e) => handleSocialLinkChange('github', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Twitter className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Twitter URL"
                    value={formData.socialLinks?.twitter || ''}
                    onChange={(e) => handleSocialLinkChange('twitter', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Instagram className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Instagram URL"
                    value={formData.socialLinks?.instagram || ''}
                    onChange={(e) => handleSocialLinkChange('instagram', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Facebook className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Facebook URL"
                    value={formData.socialLinks?.facebook || ''}
                    onChange={(e) => handleSocialLinkChange('facebook', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Globe className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Portfolio URL"
                    value={formData.socialLinks?.portfolio || ''}
                    onChange={(e) => handleSocialLinkChange('portfolio', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Link2 className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Behance URL"
                    value={formData.socialLinks?.behance || ''}
                    onChange={(e) => handleSocialLinkChange('behance', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <Link2 className="text-primary shrink-0" size={20} />
                  <Input
                    placeholder="Dribbble URL"
                    value={formData.socialLinks?.dribbble || ''}
                    onChange={(e) => handleSocialLinkChange('dribbble', e.target.value)}
                    className="bg-background/50 border-border/50"
                  />
                </div>
              </div>
            </div>

            {/* Dates and Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Birthday
                </label>
                <Input
                  type="date"
                  name="birthday"
                  value={formData.birthday || ''}
                  onChange={handleChange}
                  className="bg-background/50 border-border/50"
                />
              </div>
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Join Date
                </label>
                <Input
                  type="date"
                  name="joinDate"
                  value={formData.joinDate || ''}
                  onChange={handleChange}
                  className="bg-background/50 border-border/50"
                />
              </div>
              <div>
                <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background/50 text-foreground transition-all"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="former">Former</option>
                </select>
              </div>
            </div>

            {/* Employment & Role Details */}
            <div className="border-t border-border/50 pt-4 space-y-3">
              <h3 className="text-lg font-bold text-yellow-500">Employment & Role Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Business Role
                  </label>
                  <select
                    name="businessRole"
                    value={formData.businessRole}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background/50 text-foreground transition-all"
                  >
                    {[
                      'Super Admin',
                      'Founder & CEO',
                      'CMO',
                      'Chief Financial Officer (CFO)',
                      'Marketing Manager',
                      'HR Manager',
                      'Sales Manager',
                      'Trainer',
                      'Developer',
                      'Accounts',
                      'BPO Executive',
                      'Intern',
                      'Hospital Visit Teams',
                      'Employee'
                    ].map((roleOption) => (
                      <option key={roleOption} value={roleOption}>
                        {roleOption}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Pay Mode
                  </label>
                  <select
                    name="payMode"
                    value={formData.payMode}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-border/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary bg-background/50 text-foreground transition-all"
                  >
                    <option value="TRANSFER">Transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="">None</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Confirmation Date
                  </label>
                  <Input
                    type="date"
                    name="confirmationDate"
                    value={formData.confirmationDate}
                    onChange={handleChange}
                    className="bg-background/50 border-border/50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Resignation Date
                  </label>
                  <Input
                    type="date"
                    name="resignationDate"
                    value={formData.resignationDate}
                    onChange={handleChange}
                    className="bg-background/50 border-border/50"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="canWorkFromHome"
                  name="canWorkFromHome"
                  checked={formData.canWorkFromHome}
                  onChange={(e) => setFormData(prev => ({ ...prev, canWorkFromHome: e.target.checked }))}
                  className="w-5 h-5 rounded border-border focus:ring-primary text-primary"
                />
                <label htmlFor="canWorkFromHome" className="text-sm font-bold text-foreground cursor-pointer">
                  Eligible to Work From Home
                </label>
              </div>
            </div>

            {/* Personal & Contact Information */}
            <div className="border-t border-border/50 pt-4 space-y-3">
              <h3 className="text-lg font-bold text-yellow-500">Personal & Contact Info</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="phoneNumber"
                    label="Secondary Phone Number"
                    name="phoneNumber"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="fatherName"
                    label="Father's Name"
                    name="fatherName"
                    value={formData.fatherName}
                    onChange={handleChange}
                  />
                </div>
                <div>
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
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="aadharNumber"
                    label="Aadhar Number"
                    name="aadharNumber"
                    value={formData.aadharNumber}
                    onChange={handleChange}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="location"
                    label="Location"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <ValidatedField
                    as="textarea"
                    fieldName="correspondenceAddress"
                    label="Correspondence Address"
                    name="correspondenceAddress"
                    value={formData.correspondenceAddress}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Mailing address"
                  />
                </div>
                <div>
                  <ValidatedField
                    as="textarea"
                    fieldName="permanentAddress"
                    label="Permanent Address"
                    name="permanentAddress"
                    value={formData.permanentAddress}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Permanent address"
                  />
                </div>
              </div>
            </div>

            {/* Financials & Accounts */}
            <div className="border-t border-border/50 pt-4 space-y-3">
              <h3 className="text-lg font-bold text-yellow-500">Bank & Account Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="bankName"
                    label="Bank Name"
                    name="bankName"
                    value={formData.bankName}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="bankAccount"
                    label="Bank Account Number"
                    name="bankAccount"
                    value={formData.bankAccount}
                    onChange={handleChange}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="pan"
                    label="PAN Number"
                    name="pan"
                    value={formData.pan}
                    onChange={handleChange}
                    className="uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="pfAccount"
                    label="PF Account"
                    name="pfAccount"
                    value={formData.pfAccount}
                    onChange={handleChange}
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="esiAccount"
                    label="ESI Account"
                    name="esiAccount"
                    value={formData.esiAccount}
                    onChange={handleChange}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <ValidatedField
                    as="input"
                    fieldName="uan"
                    label="UAN"
                    name="uan"
                    value={formData.uan}
                    onChange={handleChange}
                    inputMode="numeric"
                  />
                </div>
                <div>
                  <Input
                    label="Branch"
                    name="branch"
                    value={formData.branch}
                    onChange={handleChange}
                    className="bg-background/50 border-border/50"
                  />
                </div>
              </div>
            </div>

            {/* Signature & Documents */}
            <div className="border-t border-border/50 pt-2 space-y-2">
              <h3 className="text-xs font-bold text-yellow-500">Documents & Signatures</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Digital Signature */}
                <div ref={signatureContainerRef} className="bg-background/30 p-3 rounded-xl border border-border/50 space-y-2 text-xs relative">
                  <h4 className="font-bold text-foreground text-xs">Digital Signature</h4>
                  {formData.digitalSignature ? (
                    <div className="space-y-2">
                      <div className="bg-white p-2 rounded-xl inline-block border border-border">
                        <img 
                          src={formData.digitalSignature} 
                          alt="Signature Preview" 
                          className="h-12 object-contain"
                        />
                      </div>
                      <div>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setFormData(prev => ({ ...prev, digitalSignature: null }))}
                          className="text-[10px] text-destructive hover:bg-destructive/10 py-1 px-2 h-auto"
                        >
                          Remove Signature
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <input
                        type="file"
                        accept="image/*"
                        id="digitalSignatureInput"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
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
                          }
                        }}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => document.getElementById('digitalSignatureInput')?.click()}
                        disabled={isUploadingSignature}
                        className="w-full py-2 border-dashed border border-border/50 rounded-xl flex flex-col items-center gap-1 text-xs"
                      >
                        {isUploadingSignature ? (
                          <span className="flex items-center gap-1.5">
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary border-t-transparent" />
                            Uploading...
                          </span>
                        ) : (
                          <>
                            <span>Upload Signature Image</span>
                            <span className="text-[9px] text-muted-foreground">PNG or JPG</span>
                          </>
                        )}
                      </Button>
                    </div>
                  )}

                  <ImageCropper
                    isOpen={showSignatureCropper}
                    onClose={() => {
                      setShowSignatureCropper(false);
                      setSelectedSignatureFile(null);
                    }}
                    onCrop={(croppedFile) => {
                      handleSignatureUpload(croppedFile);
                      setShowSignatureCropper(false);
                      setSelectedSignatureFile(null);
                    }}
                    aspectRatio={2.5}
                    title="Crop Signature"
                    initialFile={selectedSignatureFile}
                    triggerRef={signatureContainerRef}
                  />
                </div>

                {/* Educational Documents */}
                <div className="bg-background/30 p-3 rounded-xl border border-border/50 space-y-2 text-xs">
                  <h4 className="font-bold text-foreground text-xs">Educational Documents</h4>
                  <div className="space-y-2">
                    {formData.educationalDocuments && formData.educationalDocuments.length > 0 && (
                      <div className="space-y-1">
                        {formData.educationalDocuments.map((doc, index) => (
                          <div key={index} className="flex items-center justify-between bg-card border border-border/50 px-3 py-1 rounded-lg text-[11px]">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="text-primary hover:underline font-medium truncate max-w-[150px] text-left"
                            >
                              {doc.originalName || doc.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveDocument(index)}
                              className="text-destructive hover:text-destructive/80 transition-colors p-0.5"
                            >
                              <X size={12} />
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
                        id="eduDocsInput"
                        onChange={handleDocumentUpload}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => document.getElementById('eduDocsInput')?.click()}
                        disabled={isUploadingDocs}
                        className="w-full py-2 border-dashed border border-border/50 rounded-xl flex flex-col items-center gap-1 text-xs"
                      >
                        {isUploadingDocs ? (
                          <span className="flex items-center gap-1.5">
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary border-t-transparent" />
                            Uploading...
                          </span>
                        ) : (
                          <span>Upload PDF or Image Document(s)</span>
                        )}
                      </Button>
                      <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                        Only images/PDFs are allowed
                      </p>
                    </div>
                  </div>
                </div>

                {/* Professional Documents */}
                <div className="bg-background/30 p-3 rounded-xl border border-border/50 space-y-2 text-xs">
                  <h4 className="font-bold text-foreground text-xs">Professional Documents</h4>
                  <div className="space-y-2">
                    {formData.professionalDocuments && formData.professionalDocuments.length > 0 && (
                      <div className="space-y-1">
                        {formData.professionalDocuments.map((doc, index) => (
                          <div key={index} className="flex items-center justify-between bg-card border border-border/50 px-3 py-1 rounded-lg text-[11px]">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="text-primary hover:underline font-medium truncate max-w-[150px] text-left"
                            >
                              {doc.originalName || doc.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveProfDocument(index)}
                              className="text-destructive hover:text-destructive/80 transition-colors p-0.5"
                            >
                              <X size={12} />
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
                        id="profDocsInput"
                        onChange={handleProfDocumentUpload}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => document.getElementById('profDocsInput')?.click()}
                        disabled={isUploadingProfDocs}
                        className="w-full py-2 border-dashed border border-border/50 rounded-xl flex flex-col items-center gap-1 text-xs"
                      >
                        {isUploadingProfDocs ? (
                          <span className="flex items-center gap-1.5">
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary border-t-transparent" />
                            Uploading...
                          </span>
                        ) : (
                          <span>Upload PDF or Image Document(s)</span>
                        )}
                      </Button>
                      <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                        Only images/PDFs are allowed
                      </p>
                    </div>
                  </div>
                </div>

                {/* Personal Documents */}
                <div className="bg-background/30 p-3 rounded-xl border border-border/50 space-y-2 text-xs">
                  <h4 className="font-bold text-foreground text-xs">Personal Documents</h4>
                  <div className="space-y-2">
                    {formData.personalDocuments && formData.personalDocuments.length > 0 && (
                      <div className="space-y-1">
                        {formData.personalDocuments.map((doc, index) => (
                          <div key={index} className="flex items-center justify-between bg-card border border-border/50 px-3 py-1 rounded-lg text-[11px]">
                            <button
                              type="button"
                              onClick={() => setSelectedDoc(doc)}
                              className="text-primary hover:underline font-medium truncate max-w-[150px] text-left"
                            >
                              {doc.originalName || doc.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePersonalDocument(index)}
                              className="text-destructive hover:text-destructive/80 transition-colors p-0.5"
                            >
                              <X size={12} />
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
                        id="personalDocsInput"
                        onChange={handlePersonalDocumentUpload}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => document.getElementById('personalDocsInput')?.click()}
                        disabled={isUploadingPersonalDocs}
                        className="w-full py-2 border-dashed border border-border/50 rounded-xl flex flex-col items-center gap-1 text-xs"
                      >
                        {isUploadingPersonalDocs ? (
                          <span className="flex items-center gap-1.5">
                            <div className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-primary border-t-transparent" />
                            Uploading...
                          </span>
                        ) : (
                          <span>Upload PDF or Image Document(s)</span>
                        )}
                      </Button>
                      <p className="text-[10px] text-muted-foreground mt-1.5 text-center">
                        Only images/PDFs are allowed
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

             {/* Action Buttons */}
            <div className="flex flex-col md:flex-row gap-2 pt-3 border-t border-border">
              {mode === 'edit' && isAdmin && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowDeleteModal(true)}
                  className="text-destructive hover:text-white hover:bg-destructive border-destructive/20 text-xs py-1 px-3 h-9"
                  disabled={isSubmitting || isDeleting}
                >
                  <Trash2 size={14} className="mr-1" />
                  Delete Employee
                </Button>
              )}
              
              <div className="flex-1 flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => onCancel ? onCancel() : router.push('/dashboard/employees')}
                  disabled={isSubmitting || isDeleting}
                  className="flex-1 text-xs py-1 h-9"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSubmitting}
                  disabled={isDeleting}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs py-1 h-9"
                >
                  <Save size={14} />
                  {mode === 'edit' ? 'Update Employee' : 'Create Employee'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowDeleteModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-card border border-border rounded-3xl p-8 w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-6">
                <Trash2 className="text-destructive" size={32} />
              </div>
              
              <h2 className="text-2xl font-black text-foreground mb-3">
                Delete Employee
              </h2>
              
              <p className="text-muted-foreground mb-6">
                Are you sure you want to delete <span className="font-bold text-foreground">{formData.firstName} {formData.lastName}</span>? 
                This action is permanent and only possible because the employee is currently {formData.status}.
              </p>

              <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-4 mb-6 text-left">
                <div className="flex gap-3">
                  <AlertTriangle className="text-destructive shrink-0 mt-0.5" size={16} />
                  <p className="text-xs text-destructive/80 font-medium">
                    This will remove all associated records, gallery images, and credentials.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1"
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleDelete}
                  isLoading={isDeleting}
                  className="flex-1 bg-destructive hover:bg-destructive/90 text-white"
                >
                  Confirm Delete
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Toast Container */}
      <ToastContainer toasts={toast.toasts} onClose={toast.removeToast} />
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
