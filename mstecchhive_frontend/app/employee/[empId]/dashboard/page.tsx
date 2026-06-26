'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  LogOut, User, Briefcase, ChevronRight, Edit2, Save, X, Camera, Plus, Trash2, 
  Github, Linkedin, Twitter, Globe, Facebook, Instagram, Image as ImageIcon, Palette, Layout,
  Medal, Calendar
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ImageCropper } from '@/components/ui/ImageCropper';
import { employeeAuthService } from '@/lib/services';
import { uploadService } from '@/lib/services/upload.service';
import Link from 'next/link';

// Types aligning with Mongoose Schema
import type { Employee, SocialLinks, ThemePreferences } from '@/types/employee.types';


const THEME_COLORS = [
  '#D4AF37', // Gold (Default)
  '#3B82F6', // Blue
  '#10B981', // Emerald
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#F97316', // Orange
  '#64748B', // Slate
  '#14B8A6', // Teal
  '#06B6D4', // Cyan
  '#6366F1', // Indigo
  '#F43F5E', // Rose
  '#84cc16', // Lime
  '#a855f7', // Purple
  '#ef4444', // Red
];

const BACKGROUND_GRADIENTS = [
  { name: 'Pure Black', value: '#000000' },
  { name: 'Obsidian', value: 'linear-gradient(to bottom right, #2C3E50, #000000)' },
  { name: 'Midnight', value: 'linear-gradient(to right, #0f2027, #203a43, #2c5364)' },
  { name: 'Royal', value: 'linear-gradient(to right, #141e30, #243b55)' },
  { name: 'Nebula', value: 'linear-gradient(to bottom right, #1a0b2e, #4f2d7f)' },
  { name: 'Deep Forest', value: 'linear-gradient(to bottom right, #052e16, #000000)' },
  { name: 'Crimson Night', value: 'linear-gradient(to bottom right, #450a0a, #000000)' },
  { name: 'Gunmetal', value: 'linear-gradient(to bottom right, #232526, #414345)' },
  { name: 'Sunrise', value: 'linear-gradient(to right, #ff9966, #ff5e62)' },
  { name: 'Northern Lights', value: 'linear-gradient(to right, #43cea2, #185a9d)' },
  { name: 'Ocean View', value: 'linear-gradient(to right, #1cb5e0, #000046)' },
  { name: 'Sunset', value: 'linear-gradient(to right, #f83600, #f9d423)' },
  { name: 'Purple Haze', value: 'linear-gradient(to right, #7303c0, #ec38bc, #fdeff9)' },
  { name: 'Deep Space', value: 'linear-gradient(to right, #000000, #434343)' },
  { name: 'Metallic', value: 'linear-gradient(to right, #D3CCE3, #E9E4F0)' },
];

export default function EmployeeDashboard() {
  const router = useRouter();
  const params = useParams();
  
  // State
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Form State for Editing
  const [formData, setFormData] = useState<Partial<Employee>>({});
  const [skillInput, setSkillInput] = useState('');
  const [showCropper, setShowCropper] = useState(false);
  const [cropperFile, setCropperFile] = useState<File | null>(null);

  // Refs for file inputs
  const profileImageInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const coverImageInputRef = useRef<HTMLInputElement>(null);
  const profileImageContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchEmployeeData();
  }, []);

  useEffect(() => {
    if (isEditing && formData && Object.keys(formData).length > 0) {
      const CACHE_KEY = `employeeProfileDraft_${params?.empId || employee?._id || 'default'}`;
      localStorage.setItem(CACHE_KEY, JSON.stringify(formData));
    }
  }, [formData, isEditing, params?.empId, employee?._id]);

  const fetchEmployeeData = async () => {
    try {
      const token = localStorage.getItem('employeeToken');
      if (!token) {
        router.push('/login');
        return;
      }

      // Fetch fresh data from API
      const response = await employeeAuthService.getMe();
      if (response.success && response.data) {
        const empData = response.data as unknown as Employee;
        setEmployee(empData);
        
        // Load draft if it exists
        const CACHE_KEY = `employeeProfileDraft_${params?.empId || empData._id}`;
        const savedDraft = localStorage.getItem(CACHE_KEY);
        if (savedDraft) {
          try {
            setFormData({ ...empData, ...JSON.parse(savedDraft) });
            setIsEditing(true);
          } catch {
            setFormData(empData);
          }
        } else {
          setFormData(empData);
        }

        // Security check
        if (empData.empId !== params?.empId) {
          router.push(`/employee/${empData.empId}/dashboard`);
        }
      } else {
        throw new Error('Failed to fetch data');
      }
    } catch (e) {
      console.error('Error fetching employee data', e);
      // Fallback to local storage if API fails
      const stored = localStorage.getItem('employee');
      if (stored) {
        const empData = JSON.parse(stored);
        setEmployee(empData);
        
        // Check for local storage draft on fallback too
        const CACHE_KEY = `employeeProfileDraft_${params?.empId || empData._id || 'default'}`;
        const savedDraft = localStorage.getItem(CACHE_KEY);
        if (savedDraft) {
          try {
            setFormData({ ...empData, ...JSON.parse(savedDraft) });
            setIsEditing(true);
          } catch {
            setFormData(empData);
          }
        } else {
          setFormData(empData);
        }
      } else {
        router.push('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    employeeAuthService.logout();
    router.push('/login');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleThemeChange = (color: string) => {
    setFormData(prev => ({
      ...prev,
      themePreferences: {
        ...prev.themePreferences,
        primaryColor: color,
        backgroundColor: prev.themePreferences?.backgroundColor || '#000000',
        textColor: prev.themePreferences?.textColor || '#FFFFFF',
        layoutStyle: prev.themePreferences?.layoutStyle || 'default'
      }
    }));
  };

  const handleBackgroundColorChange = (color: string) => {
    setFormData(prev => ({
      ...prev,
      themePreferences: {
        ...prev.themePreferences,
        primaryColor: prev.themePreferences?.primaryColor || '#D4AF37',
        backgroundColor: color,
        textColor: prev.themePreferences?.textColor || '#FFFFFF',
        layoutStyle: prev.themePreferences?.layoutStyle || 'default'
      }
    }));
  };

  const handleSocialChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      socialLinks: {
        ...prev.socialLinks,
        [name]: value
      }
    }));
  };

  const addSkill = () => {
    if (skillInput.trim()) {
      setFormData(prev => ({
        ...prev,
        skills: [...(prev.skills || []), skillInput.trim()]
      }));
      setSkillInput('');
    }
  };

  const removeSkill = (skillToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      skills: prev.skills?.filter(skill => skill !== skillToRemove)
    }));
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setCropperFile(e.target.files[0]);
      setShowCropper(true);
    }
  };

  const handleCropComplete = async (croppedFile: File) => {
    try {
      setSaving(true);
      const response = await uploadService.uploadImage(croppedFile);
      if (response.success && response.data) {
        setFormData(prev => ({ ...prev, profileImage: response.data.url }));
        setShowCropper(false);
        setCropperFile(null);
      }
    } catch (error) {
      console.error('Upload failed', error);
      alert('Failed to upload image');
    } finally {
      setSaving(false);
    }
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        setSaving(true);
        const file = e.target.files[0];
        const { url } = await uploadService.uploadFile(file, 'cover');
        setFormData(prev => ({ ...prev, coverImage: url }));
      } catch (error) {
        console.error('Upload failed', error);
        alert('Failed to upload cover image');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        setSaving(true);
        const file = e.target.files[0];
        const { url } = await uploadService.uploadFile(file, 'gallery');
        setFormData(prev => ({ 
          ...prev, 
          galleryImages: [...(prev.galleryImages || []), url] 
        }));
      } catch (error) {
        console.error('Upload failed', error);
        alert('Failed to upload image');
      } finally {
        setSaving(false);
      }
    }
  };

  const removeGalleryImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      galleryImages: prev.galleryImages?.filter((_, i) => i !== index)
    }));
  };

  const addAchievement = () => {
    setFormData(prev => ({
      ...prev,
      achievements: [...(prev.achievements || []), { title: '', description: '', date: new Date().toISOString() }]
    }));
  };

  const updateAchievement = (index: number, field: string, value: string) => {
    setFormData(prev => {
       const newAchievements = [...(prev.achievements || [])];
       newAchievements[index] = { ...newAchievements[index], [field]: value };
       return { ...prev, achievements: newAchievements };
    });
  };

  const removeAchievement = (index: number) => {
    setFormData(prev => ({
      ...prev,
      achievements: prev.achievements?.filter((_, i) => i !== index)
    }));
  };

  const saveProfile = async () => {
    try {
      setSaving(true);
      const response = await employeeAuthService.updateProfile(formData);
      
      if (response.success) {
        setEmployee(response.data as unknown as Employee);
        setIsEditing(false);
        localStorage.setItem('employee', JSON.stringify(response.data));
        const CACHE_KEY = `employeeProfileDraft_${params?.empId || employee?._id || 'default'}`;
        localStorage.removeItem(CACHE_KEY);
      } else {
        alert('Failed to update profile');
      }
    } catch (error) {
      console.error('Update failed', error);
      alert('An error occurred while saving');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;
  if (!employee) return null;

  // Use current editing theme or saved theme
  const activePrimaryColor = (isEditing ? formData.themePreferences?.primaryColor : employee.themePreferences?.primaryColor) || '#D4AF37';
  const activeBackgroundColor = (isEditing ? formData.themePreferences?.backgroundColor : employee.themePreferences?.backgroundColor);

  return (
    <div 
      className="min-h-screen bg-background relative selection:bg-primary/30 pb-20 transition-all duration-500"
      style={{ background: activeBackgroundColor }}
    >
        
      {/* Background with user theme */}
      <div 
        className="fixed inset-0 -z-10 opacity-[0.05] pointer-events-none transition-colors duration-500"
        style={{
          backgroundImage: `
            radial-gradient(circle at 10% 20%, ${activePrimaryColor} 0%, transparent 20%),
            radial-gradient(circle at 90% 80%, ${activePrimaryColor} 0%, transparent 20%)
          `,
        }}
      />
      
      {/* Grid Pattern Overlay */}
      <div 
         className="fixed inset-0 -z-10 opacity-[0.03] pointer-events-none"
         style={{
           backgroundImage: `linear-gradient(${activePrimaryColor} 1px, transparent 1px), linear-gradient(90deg, ${activePrimaryColor} 1px, transparent 1px)`,
           backgroundSize: '40px 40px'
         }}
      />

      {/* Cover Image Area moved to main body */}
      
      {/* Grid Pattern Overlay */}

      {/* Header */}
      <header className="fixed top-0 left-0 w-full z-50 transition-colors duration-500 bg-transparent">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
             <div className="hidden md:block">
               <h1 className="text-xl font-black tracking-tight mix-blend-difference text-white">Personal Space</h1>
             </div>
          </div>

          <div className="flex items-center gap-4">
             {/* Edit Toggle */}
             <Button
               variant={isEditing ? "primary" : "secondary"}
               onClick={() => isEditing ? saveProfile() : setIsEditing(true)}
               disabled={saving}
               className="gap-2 relative group overflow-hidden shadow-lg"
               style={isEditing ? { backgroundColor: activePrimaryColor, color: '#000' } : { backgroundColor: 'white', color: 'black' }}
             >
               {saving ? (
                 <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
               ) : isEditing ? (
                 <Save size={18} />
               ) : (
                 <Edit2 size={18} />
               )}
               <span className="font-bold relative z-10">{isEditing ? 'Save Changes' : 'Customize'}</span>
             </Button>
            
            <Button 
              variant="ghost"
              onClick={handleLogout}
              className="w-10 h-10 p-0 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-colors"
            >
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>
      
      {/* Cover Image Area */}
      <div className="relative w-full h-[30vh] md:h-[40vh] bg-muted/30 group">
        {(isEditing ? (formData.coverImage || employee.coverImage) : employee.coverImage) ? (
          <img 
            src={isEditing ? (formData.coverImage || employee.coverImage) : employee.coverImage} 
            alt="Cover" 
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground/30 bg-linear-to-tr from-gray-900 to-gray-800">
            {isEditing && <span className="flex items-center gap-2"><ImageIcon /> Add Cover Image</span>}
          </div>
        )}
        
        {isEditing && (
            <div className="absolute bottom-4 right-4 z-20">
              <Button 
                size="sm" 
                variant="outline" 
                className="bg-background/80 backdrop-blur border-0 hover:bg-background"
                onClick={() => coverImageInputRef.current?.click()}
              >
                <div className="flex items-center gap-2">
                  <Camera size={16} />
                  <span className="text-xs font-bold">Change Cover</span>
                </div>
              </Button>
              <input 
                type="file" 
                ref={coverImageInputRef}
                onChange={handleCoverImageUpload}
                className="hidden"
                accept="image/*"
              />
            </div>
        )}
        {/* Gradient Overlay for text readability at top */}
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />
      </div>

      <main className="container mx-auto px-4 md:px-6 pb-12 -mt-20 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 lg:gap-12">
          
          {/* LEFT COLUMN: Profile & Customization */}
          <div className="lg:col-span-4 space-y-8">
            <motion.div 
              layout
              className="bg-card border border-border rounded-[2.5rem] p-6 md:p-8 shadow-2xl relative overflow-hidden group"
              style={{ borderColor: `${activePrimaryColor}40` }}
            >
              {/* Profile Card Header Background */}
              <div 
                className="absolute top-0 left-0 w-full h-32 opacity-20 transition-colors duration-500"
                style={{ backgroundColor: activePrimaryColor }} 
              />
              
              <div className="relative z-10 flex flex-col items-center text-center mt-8">
                {/* Profile Picture */}
                <div ref={profileImageContainerRef} className="relative mb-6 group-image">
                  <div className="w-40 h-40 rounded-[2rem] overflow-hidden border-4 border-background shadow-2xl relative bg-muted">
                    <img 
                      src={isEditing ? (formData.profileImage || employee.profileImage) : employee.profileImage} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                    {isEditing && (
                      <div 
                        className="absolute inset-0 bg-black/60 flex items-center justify-center cursor-pointer hover:bg-black/70 transition-colors"
                        onClick={() => profileImageInputRef.current?.click()}
                      >
                         <Camera className="text-white" size={32} />
                      </div>
                    )}
                  </div>
                  {isEditing && (
                    <input 
                      type="file" 
                      ref={profileImageInputRef} 
                      onChange={handleProfileImageUpload} 
                      className="hidden" 
                      accept="image/*"
                    />
                  )}
                  <ImageCropper
                    isOpen={showCropper}
                    onClose={() => {
                      setShowCropper(false);
                      setCropperFile(null);
                    }}
                    onCrop={handleCropComplete}
                    aspectRatio={1}
                    title="Crop Profile Photo"
                    initialFile={cropperFile}
                    triggerRef={profileImageContainerRef}
                  />
                </div>

                {isEditing ? (
                  <div className="space-y-4 w-full">
                    <Input name="firstName" value={formData.firstName || ''} onChange={handleInputChange} className="text-center font-bold" placeholder="First Name" />
                    <Input name="lastName" value={formData.lastName || ''} onChange={handleInputChange} className="text-center font-bold" placeholder="Last Name" />
                    <Input name="position" value={formData.position || ''} onChange={handleInputChange} className="text-center" placeholder="Role / Position" />
                  </div>
                ) : (
                  <>
                    <h2 className="text-3xl font-black tracking-tight mb-2">
                      {employee.firstName} <span style={{ color: activePrimaryColor }}>{employee.lastName}</span>
                    </h2>
                    <p className="text-muted-foreground font-medium flex items-center gap-2 mb-6">
                      <Briefcase size={16} />
                      {employee.position}
                    </p>
                  </>
                )}

                {/* Social Links */}
                <div className="flex items-center gap-3 mt-4 justify-center flex-wrap">
                  {Object.entries(isEditing ? formData.socialLinks || {} : employee.socialLinks || {}).map(([platform, url]) => {
                     if (!url && !isEditing) return null;
                     const Icon = getSocialIcon(platform);
                     if (isEditing) return null;

                     return (
                       <Link 
                         key={platform} 
                         href={url as string} 
                         target="_blank"
                         className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center transition-all hover:text-white"
                         style={{ '--hover-color': activePrimaryColor } as React.CSSProperties}
                         onMouseEnter={(e) => e.currentTarget.style.backgroundColor = activePrimaryColor}
                         onMouseLeave={(e) => e.currentTarget.style.backgroundColor = ''}
                       >
                         <Icon size={18} />
                       </Link>
                     );
                  })}
                </div>
              </div>
            </motion.div>

            {/* THEME CUSTOMIZATION (Edit Mode Only) */}
            {isEditing && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-border rounded-3xl p-6"
              >
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                  <Palette size={16} /> Personalize Theme
                </h3>
                <div className="flex flex-wrap gap-3">
                  {THEME_COLORS.map(color => (
                    <button
                      key={color}
                      onClick={() => handleThemeChange(color)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${activePrimaryColor === color ? 'border-primary scale-110' : 'border-transparent'}`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <div className="relative">
                    <input 
                      type="color" 
                      value={activePrimaryColor}
                      onChange={(e) => handleThemeChange(e.target.value)}
                      className="w-8 h-8 rounded-full overflow-hidden cursor-pointer opacity-0 absolute inset-0"
                    />
                     <div className="w-8 h-8 rounded-full bg-linear-to-tr from-white via-red-500 to-black border border-border flex items-center justify-center pointer-events-none">
                       <Plus size={12} className="text-white mix-blend-difference" />
                     </div>
                  </div>
                </div>
                
                <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2 mt-6">
                   Background Color
                </h3>
                <div className="flex flex-wrap gap-3">
                  {BACKGROUND_GRADIENTS.map(option => (
                    <button
                      key={option.name}
                      onClick={() => handleBackgroundColorChange(option.value)}
                      className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 ${activeBackgroundColor === option.value ? 'border-primary ring-2 ring-primary ring-offset-2 ring-offset-background' : 'border-border/50'}`}
                      style={{ background: option.value }}
                      title={option.name}
                    />
                  ))}
                  
                  {/* Custom Picker */}
                  <div className="relative group cursor-pointer" title="Custom Color">
                    <div 
                      className="w-10 h-10 rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center overflow-hidden bg-transparent hover:border-primary transition-colors"
                    >
                       <Plus size={14} className="text-muted-foreground" />
                    </div>
                    <input 
                      type="color" 
                      value={activeBackgroundColor?.startsWith('linear') ? '#000000' : (activeBackgroundColor || '#000000')}
                      onChange={(e) => handleBackgroundColorChange(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Contact Info (Always Visible) */}
            <InfoCard title="Contact Details">
               <InfoItem label="Email" value={employee.email} />
               <InfoItem label="Phone" value={employee.phone || (isEditing ? 'Add phone' : 'Not set')} isEditing={isEditing}>
                 {isEditing && <Input name="phone" value={formData.phone || ''} onChange={handleInputChange} placeholder="+1 234..." className="mt-1 h-8 text-sm" />}
               </InfoItem>
               <InfoItem label="Department" value={employee.department || 'Not Assigned'} />
            </InfoCard>

            {/* Professional Details (Status & Birthday) */}
            <InfoCard title="Professional Info">
                <InfoItem label="Status" value={employee.status ? employee.status.charAt(0).toUpperCase() + employee.status.slice(1) : 'Active'} />
                
                <InfoItem 
                  label="Birthday" 
                  value={employee.birthday ? new Date(employee.birthday).toLocaleDateString() : 'Not Set'}
                  isEditing={isEditing}
                >
                   {isEditing && (
                     <Input 
                       type="date"
                       name="birthday"
                       value={formData.birthday ? new Date(formData.birthday).toISOString().split('T')[0] : ''} 
                       onChange={handleInputChange} 
                       className="mt-1 h-8 text-sm" 
                     />
                   )}
                </InfoItem>

                 <InfoItem 
                  label="Joined" 
                  value={employee.joinDate ? new Date(employee.joinDate).toLocaleDateString() : 'Unknown'} 
                />
            </InfoCard>

          </div>

          {/* RIGHT COLUMN: Bio, Skills, Gallery */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* Bio Section */}
            <motion.div layout className="bg-card border border-border rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm relative">
              <div className="absolute top-8 left-8">
                <h3 className="text-xl font-black mb-1">About Me</h3>
                <div className="h-1 w-10 rounded-full" style={{ backgroundColor: activePrimaryColor }} />
              </div>
              
              <div className="mt-12">
                {isEditing ? (
                  <textarea 
                    name="bio"
                    value={formData.bio || ''}
                    onChange={handleInputChange}
                    className="w-full bg-muted/30 border border-border rounded-xl p-4 min-h-[150px] focus:outline-none focus:ring-2"
                    style={{ '--tw-ring-color': activePrimaryColor } as React.CSSProperties}
                    placeholder="Tell us about yourself..."
                  />
                ) : (
                  <p className="text-muted-foreground leading-relaxed text-lg">
                    {employee.bio || "No bio added yet. Click 'Customize' to add your story!"}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Skills Section */}
            <motion.div layout className="bg-card border border-border rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm">
                <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                  <Briefcase size={24} style={{ color: activePrimaryColor }} /> Skills & Expertise
                </h3>
                
                {isEditing && (
                  <div className="flex gap-2 mb-6">
                    <Input 
                      value={skillInput}
                      onChange={(e) => setSkillInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addSkill()}
                      placeholder="Add a new skill"
                      className="h-10"
                    />
                    <Button onClick={addSkill} size="sm" style={{ backgroundColor: activePrimaryColor, color: '#000' }}>
                       <Plus size={20} />
                    </Button>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {(isEditing ? formData.skills : employee.skills)?.map(skill => (
                    <span 
                      key={skill} 
                      className="px-4 py-2 bg-muted rounded-xl text-sm font-bold border border-border flex items-center gap-2 group"
                      style={{ borderColor: activePrimaryColor + '40' }}
                    >
                      {skill}
                      {isEditing && (
                        <X 
                          size={14} 
                          className="cursor-pointer hover:text-destructive transition-colors" 
                          onClick={() => removeSkill(skill)}
                        />
                      )}
                    </span>
                  ))}
                  {(!employee.skills?.length && !isEditing) && <span className="text-muted-foreground italic">No skills listed</span>}
                </div>
            </motion.div>

            {/* ACHIEVEMENTS SECTION */}
            <motion.div layout className="bg-card border border-border rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                   <h3 className="text-xl font-black flex items-center gap-2">
                     <Medal size={24} style={{ color: activePrimaryColor }} /> Achievements
                   </h3>
                   {isEditing && (
                     <Button size="sm" onClick={addAchievement} style={{ backgroundColor: activePrimaryColor, color: '#000' }}>
                        <Plus size={16} /> Add
                     </Button>
                   )}
                </div>

                <div className="grid grid-cols-1 gap-4">
                   {(isEditing ? formData.achievements : employee.achievements)?.map((achievement, index) => (
                      <div key={index} className="bg-muted/30 border border-border rounded-xl p-4 relative group">
                          {isEditing ? (
                              <div className="space-y-3">
                                <Input 
                                  placeholder="Achievement Title"
                                  value={achievement.title}
                                  onChange={(e) => updateAchievement(index, 'title', e.target.value)}
                                  className="font-bold"
                                />
                                <div className="flex gap-2">
                                   <Input 
                                     placeholder="Description"
                                     value={achievement.description}
                                     onChange={(e) => updateAchievement(index, 'description', e.target.value)}
                                     className="flex-1 text-sm"
                                   />
                                   <Input 
                                      type="date"
                                      value={achievement.date ? new Date(achievement.date).toISOString().split('T')[0] : ''}
                                      onChange={(e) => updateAchievement(index, 'date', e.target.value)}
                                      className="w-32 text-sm"
                                   />
                                </div>
                                <button 
                                   onClick={() => removeAchievement(index)}
                                   className="absolute top-2 right-2 p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                          ) : (
                              <div>
                                 <h4 className="font-bold text-lg mb-1">{achievement.title}</h4>
                                 <p className="text-muted-foreground text-sm mb-2">{achievement.description}</p>
                                 <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground/70">
                                    <Calendar size={12} />
                                    {new Date(achievement.date).toLocaleDateString()}
                                 </div>
                              </div>
                          )}
                      </div>
                   ))}
                   {(!employee.achievements?.length && !isEditing) && (
                      <p className="text-muted-foreground italic text-center py-4">No major achievements listed yet.</p>
                   )}
                </div>
            </motion.div>

            {/* GALLERY SECTION */}
            <motion.div layout className="bg-card border border-border rounded-[2.5rem] p-6 sm:p-8 md:p-10 shadow-sm relative overflow-hidden">
                <div className="flex items-center justify-between mb-8 relative z-10">
                   <h3 className="text-xl font-black flex items-center gap-2">
                     <ImageIcon size={24} style={{ color: activePrimaryColor }} /> My Gallery
                   </h3>
                   {isEditing && (
                     <div className="relative">
                       <input 
                         type="file" 
                         ref={galleryInputRef}
                         onChange={handleGalleryUpload}
                         className="hidden"
                         accept="image/*"
                       />
                       <Button 
                         size="sm" 
                         variant="outline" 
                         onClick={() => galleryInputRef.current?.click()}
                         className="gap-2"
                       >
                         <Plus size={16} /> Add Image
                       </Button>
                     </div>
                   )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {(isEditing ? formData.galleryImages : employee.galleryImages)?.map((img, idx) => (
                    <motion.div 
                      key={idx} 
                      layoutId={`gallery-${idx}`}
                      className="aspect-square rounded-2xl overflow-hidden relative group bg-muted"
                    >
                      <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      {isEditing && (
                        <button 
                           onClick={() => removeGalleryImage(idx)}
                           className="absolute top-2 right-2 p-1.5 bg-background/80 backdrop-blur rounded-full text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </motion.div>
                  ))}
                 
                  {/* Empty State */}
                  {(!employee.galleryImages?.length && !isEditing) && (
                     <div className="col-span-full py-10 text-center text-muted-foreground bg-muted/20 rounded-2xl border-2 border-dashed border-border">
                        <ImageIcon size={32} className="mx-auto mb-2 opacity-20" />
                        <p>No images in gallery yet</p>
                     </div>
                  )}
                </div>
            </motion.div>

            {/* Social Links Editor (Bottom for Edit Mode) */}
            {isEditing && (
              <motion.div className="bg-card border border-border rounded-[2.5rem] p-6 md:p-8">
                 <h3 className="text-lg font-bold mb-6">Social Profiles</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {['linkedin', 'github', 'portfolio', 'twitter', 'instagram'].map(platform => (
                      <div key={platform} className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                          {React.createElement(getSocialIcon(platform), { size: 16 })}
                        </div>
                        <Input 
                          name={platform}
                          value={(formData.socialLinks as any)?.[platform] || ''}
                          onChange={handleSocialChange}
                          placeholder={`${platform.charAt(0).toUpperCase() + platform.slice(1)} URL`}
                          className="pl-10 h-10 text-sm"
                        />
                      </div>
                    ))}
                  </div>
              </motion.div>
            )}

          </div>
        </div>
      </main>


    </div>
  );
}

// Subcomponents

function InfoCard({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border rounded-[2rem] p-6 md:p-8 hover:shadow-lg transition-shadow">
      <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-6 border-b border-border pb-4">
        {title}
      </h3>
      <div className="space-y-6">
        {children}
      </div>
    </div>
  );
}

function InfoItem({ label, value, children, isEditing }: { label: string, value: string, children?: React.ReactNode, isEditing?: boolean }) {
  return (
    <div>
      <span className="text-[10px] uppercase font-bold text-muted-foreground/70 mb-1 block">{label}</span>
      {!isEditing || !children ? (
        <span className="text-lg font-medium block truncate" title={value}>{value}</span>
      ) : (
        children
      )}
    </div>
  );
}

function getSocialIcon(platform: string) {
  switch (platform.toLowerCase()) {
    case 'github': return Github;
    case 'linkedin': return Linkedin;
    case 'twitter': return Twitter;
    case 'instagram': return Instagram;
    case 'facebook': return Facebook;
    default: return Globe;
  }
}
