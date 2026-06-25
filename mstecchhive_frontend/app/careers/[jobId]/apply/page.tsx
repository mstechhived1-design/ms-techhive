'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobService, jobApplicationService, type Job } from '@/lib/services';
import { uploadService } from '@/lib/services';
import { X, Upload, ArrowRight, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

type ApplicationStep = 1 | 2 | 3 | 4 | 5;

interface EligibilityCheck {
  canApply: boolean;
  applicantId?: string;
  isNewApplicant?: boolean;
  isPreviousApplicant?: boolean;
  totalApplications?: number;
  reason?: string;
  previousApplicationDate?: string;
  canReapplyDate?: string;
  daysRemaining?: number;
}

export default function JobApplicationPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useLanguage();
  const [job, setJob] = useState<Job | null>(null);
  const [currentStep, setCurrentStep] = useState<ApplicationStep>(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<EligibilityCheck | null>(null);
  const [checkingEligibility, setCheckingEligibility] = useState(false);
  const [showEligibilityWarning, setShowEligibilityWarning] = useState(false);
  const [formData, setFormData] = useState({
    applicantName: '',
    applicantEmail: '',
    applicantPhone: '',
    experience: '',
    currentCTC: '',
    expectedCTC: '',
    portfolio: '',
    linkedin: '',
    coverLetter: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (params.jobId) {
      fetchJob(params.jobId as string);
    }
  }, [params.jobId]);

  const fetchJob = async (id: string) => {
    try {
      setLoading(true);
      const response = await jobService.getJob(id);
      setJob(response.data || null);
    } catch (error) {
      console.error('Error fetching job:', error);
      router.push('/careers');
    } finally {
      setLoading(false);
    }
  };

  const checkApplicantEligibility = async (email: string, jobId: string) => {
    if (!email || !jobId) return;
    
    try {
      setCheckingEligibility(true);
      const response = await jobApplicationService.checkEligibility(email, jobId);
      
      if (response && typeof response === 'object' && 'success' in response && response.success) {
        const data = response as any;
        setEligibility({
          canApply: data.canApply === true,
          applicantId: data.applicantId,
          isNewApplicant: data.isNewApplicant,
          isPreviousApplicant: data.isPreviousApplicant,
          totalApplications: data.totalApplications,
          reason: data.reason,
          previousApplicationDate: data.previousApplicationDate,
          canReapplyDate: data.canReapplyDate,
          daysRemaining: data.daysRemaining
        });
        
        if (data.canApply !== true) {
          setShowEligibilityWarning(true);
        } else {
          setShowEligibilityWarning(false);
        }
      }
    } catch (error) {
      console.error('Error checking eligibility:', error);
    } finally {
      setCheckingEligibility(false);
    }
  };

  const handleResumeUpload = async (file: File) => {
    try {
      setUploading(true);
      console.log('Uploading file:', file.name, file.type, file.size);
      const response = await uploadService.uploadDocument(file);
      console.log('Upload response:', response);
      if (response && response.data && response.data.url) {
        setResumeUrl(response.data.url);
        return { url: response.data.url, filename: file.name };
      } else {
        throw new Error('Invalid response from upload service');
      }
    } catch (error: any) {
      console.error('Error uploading resume:', error);
      console.error('Error details:', {
        message: error?.message,
        response: error?.response?.data,
        status: error?.statusCode
      });
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to upload resume. Please try again.';
      alert(`Upload failed: ${errorMessage}`);
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResumeFile(file);
      handleResumeUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && (file.type === 'application/pdf' || file.type.includes('document'))) {
      setResumeFile(file);
      handleResumeUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const validateStep = (step: ApplicationStep): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!resumeFile || !resumeUrl) {
        newErrors.resume = 'Please upload your resume';
      }
    } else if (step === 2) {
      if (!formData.applicantName.trim()) {
        newErrors.applicantName = 'Full name is required';
      } else if (formData.applicantName.trim().length < 2) {
        newErrors.applicantName = 'Name must be at least 2 characters';
      }

      if (!formData.applicantEmail.trim()) {
        newErrors.applicantEmail = 'Email is required';
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.applicantEmail)) {
        newErrors.applicantEmail = 'Please enter a valid email address';
      }

      if (formData.applicantPhone && !/^[\d\s\-\+\(\)]+$/.test(formData.applicantPhone)) {
        newErrors.applicantPhone = 'Please enter a valid phone number';
      }
    } else if (step === 3) {
      if (formData.currentCTC && !/^\d+$/.test(formData.currentCTC.replace(/,/g, ''))) {
        newErrors.currentCTC = 'Please enter a valid number';
      }
      if (formData.expectedCTC && !/^\d+$/.test(formData.expectedCTC.replace(/,/g, ''))) {
        newErrors.expectedCTC = 'Please enter a valid number';
      }
    } else if (step === 4) {
      if (formData.portfolio && !/^https?:\/\/.+\..+/.test(formData.portfolio)) {
        newErrors.portfolio = 'Please enter a valid URL (e.g., https://example.com)';
      }
      if (formData.linkedin && !/^https?:\/\/.+\..+/.test(formData.linkedin)) {
        newErrors.linkedin = 'Please enter a valid URL (e.g., https://linkedin.com/in/...)';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) {
      return;
    }
    
    // Check eligibility before moving from step 2
    if (currentStep === 2 && eligibility && !eligibility.canApply) {
      alert(eligibility.reason || 'You are not eligible to apply for this position at this time.');
      return;
    }
    
    if (currentStep < 5) {
      setCurrentStep((prev) => (prev + 1) as ApplicationStep);
      setErrors({});
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as ApplicationStep);
    }
  };

  const handleSubmit = async () => {
    if (!job) return;
    
    // Final eligibility check
    if (eligibility && !eligibility.canApply) {
      alert(eligibility.reason || 'You are not eligible to apply for this position.');
      return;
    }

    setSubmitting(true);
    try {
      let resumeData = undefined;
      if (resumeFile && resumeUrl) {
        resumeData = { url: resumeUrl, filename: resumeFile.name };
      }

      const response = await jobApplicationService.submitApplication({
        job: job._id,
        applicantName: formData.applicantName,
        applicantEmail: formData.applicantEmail,
        applicantPhone: formData.applicantPhone || undefined,
        coverLetter: formData.coverLetter || undefined,
        portfolio: formData.portfolio || undefined,
        linkedin: formData.linkedin || undefined,
        resume: resumeData,
      });

      console.log('Application submitted successfully:', response);
      
      // Store applicant info in sessionStorage for success page
      if (response && typeof response === 'object') {
        const applicantInfo = (response as any).applicantInfo;
        if (applicantInfo) {
          sessionStorage.setItem('applicantInfo', JSON.stringify(applicantInfo));
        }
      }
      
      router.push(`/careers/${job._id}/apply/success`);
    } catch (error: any) {
      console.error('Error submitting application:', error);
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to submit application. Please try again.';
      alert(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">{t('loading')}</div>
      </div>
    );
  }

  if (!job) {
    return null;
  }

  const steps = [
    { number: 1, label: t('uploadResume'), active: currentStep === 1, completed: currentStep > 1 },
    { number: 2, label: t('myInformation'), active: currentStep === 2, completed: currentStep > 2 },
    { number: 3, label: t('experienceAndCTC'), active: currentStep === 3, completed: currentStep > 3 },
    { number: 4, label: t('socialAndCover'), active: currentStep === 4, completed: currentStep > 4 },
    { number: 5, label: t('submitApplication'), active: currentStep === 5, completed: false },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl bg-card border border-border rounded-xl sm:rounded-2xl lg:rounded-3xl p-4 sm:p-6 md:p-8 lg:p-12 relative">
        <button
          onClick={() => router.push(`/careers/${job._id}`)}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 lg:top-8 lg:right-8 p-2 rounded-full hover:bg-muted transition-colors z-10"
        >
          <X size={20} className="text-muted-foreground w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tighter text-foreground text-center mb-6 sm:mb-8">
          {t('jobApplication')}
        </h1>

        {/* Progress Bar */}
        <div className="flex items-center justify-between mb-8 sm:mb-12 overflow-x-auto pb-2">
          {steps.map((step, index) => (
            <React.Fragment key={step.number}>
              <div className="flex flex-col items-center flex-1 min-w-[60px] sm:min-w-0">
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 lg:w-12 lg:h-12 rounded-full flex items-center justify-center font-bold transition-all duration-300 text-xs sm:text-sm lg:text-base ${
                    step.active
                      ? 'bg-primary text-primary-foreground scale-110'
                      : step.completed
                      ? 'bg-green-500 text-white'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {step.completed ? <CheckCircle2 size={16} className="sm:w-5 sm:h-5 lg:w-5 lg:h-5" /> : step.number}
                </div>
                <p
                  className={`text-[10px] sm:text-xs mt-1 sm:mt-2 text-center whitespace-nowrap ${
                    step.active ? 'text-primary font-bold' : 'text-muted-foreground'
                  }`}
                >
                  {step.label}
                </p>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`h-0.5 sm:h-1 flex-1 mx-1 sm:mx-2 transition-all duration-300 ${
                    step.completed ? 'bg-green-500' : 'bg-muted'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Step Content */}
        <div className="mb-6 sm:mb-8 min-h-[300px] sm:min-h-[400px]">
          {currentStep === 1 && (
            <div>
              <h2 className="text-xl font-bold text-foreground text-center mb-6">
                {t('uploadResumeTitle')}
              </h2>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                className={`border-2 border-dashed rounded-xl sm:rounded-2xl p-6 sm:p-8 lg:p-12 text-center cursor-pointer transition-colors ${
                  errors.resume
                    ? 'border-red-500 bg-red-500/5'
                    : 'border-primary/30 hover:border-primary/50 bg-primary/5'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  className="hidden"
                  id="resume-upload"
                />
                <label htmlFor="resume-upload" className="cursor-pointer">
                  <div className="flex flex-col items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
                      <Upload size={32} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-foreground font-medium mb-2">
                        {resumeFile ? resumeFile.name : t('dragDropResume')}
                      </p>
                      {resumeFile && (
                        <p className="text-sm text-green-500 flex items-center justify-center gap-2">
                          <CheckCircle2 size={16} />
                          {t('resumeUploadedSuccess')}
                        </p>
                      )}
                      {errors.resume && (
                        <p className="text-sm text-red-500 mt-2">{errors.resume}</p>
                      )}
                    </div>
                  </div>
                </label>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground mb-6">{t('myInformation')}</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('fullName')} *
                </label>
                <input
                  type="text"
                  required
                  value={formData.applicantName}
                  onChange={(e) => {
                    setFormData({ ...formData, applicantName: e.target.value });
                    if (errors.applicantName) {
                      setErrors({ ...errors, applicantName: '' });
                    }
                  }}
                  className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                    errors.applicantName
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-border focus:ring-primary'
                  }`}
                />
                {errors.applicantName && (
                  <p className="text-sm text-red-500 mt-1">{errors.applicantName}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('email')} *
                </label>
                <input
                  type="email"
                  required
                  value={formData.applicantEmail}
                  onChange={(e) => {
                    setFormData({ ...formData, applicantEmail: e.target.value });
                    if (errors.applicantEmail) {
                      setErrors({ ...errors, applicantEmail: '' });
                    }
                  }}
                  onBlur={(e) => {
                    const email = e.target.value.trim();
                    if (email && /^\S+@\S+\.\S+$/.test(email) && job) {
                      checkApplicantEligibility(email, job._id);
                    }
                  }}
                  className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                    errors.applicantEmail
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-border focus:ring-primary'
                  }`}
                />
                {errors.applicantEmail && (
                  <p className="text-sm text-red-500 mt-1">{errors.applicantEmail}</p>
                )}
                
                {/* Eligibility checking indicator */}
                {checkingEligibility && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="animate-spin h-4 w-4 border-2 border-primary border-t-transparent rounded-full"></div>
                    <span>Checking applicant status...</span>
                  </div>
                )}
                
                {/* Eligibility status messages */}
                {eligibility && !checkingEligibility && (
                  <div className="mt-2 space-y-2">
                    {eligibility.canApply && eligibility.applicantId && (
                      <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                        <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                        <div className="text-sm">
                          <p className="text-blue-600 dark:text-blue-400 font-medium">
                            Welcome back! Your Applicant ID: <span className="font-bold">{eligibility.applicantId}</span>
                          </p>
                          {eligibility.isPreviousApplicant && (
                            <p className="text-muted-foreground mt-1">
                              You've applied {eligibility.totalApplications} time(s) before. You can reapply for this position.
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                    
                    {eligibility.isNewApplicant && (
                      <div className="flex items-start gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                        <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                        <p className="text-sm text-green-600 dark:text-green-400">
                          Great! You can apply for this position. An applicant ID will be generated for you.
                        </p>
                      </div>
                    )}
                    
                    {!eligibility.canApply && (
                      <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                        <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                        <div className="text-sm">
                          <p className="text-red-600 dark:text-red-400 font-medium">
                            {eligibility.reason}
                          </p>
                          {eligibility.canReapplyDate && (
                            <p className="text-muted-foreground mt-1">
                              You can reapply on: {new Date(eligibility.canReapplyDate).toLocaleDateString()} 
                              ({eligibility.daysRemaining} days remaining)
                            </p>
                          )}
                          {eligibility.applicantId && (
                            <p className="text-muted-foreground mt-1">
                              Your Applicant ID: <span className="font-mono">{eligibility.applicantId}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('phoneNumber')}
                </label>
                <input
                  type="tel"
                  value={formData.applicantPhone}
                  onChange={(e) => {
                    setFormData({ ...formData, applicantPhone: e.target.value });
                    if (errors.applicantPhone) {
                      setErrors({ ...errors, applicantPhone: '' });
                    }
                  }}
                  className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                    errors.applicantPhone
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-border focus:ring-primary'
                  }`}
                />
                {errors.applicantPhone && (
                  <p className="text-sm text-red-500 mt-1">{errors.applicantPhone}</p>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground mb-6">{t('experienceAndCTC')}</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('yearsOfExperience')}
                </label>
                <input
                  type="text"
                  value={formData.experience}
                  onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  placeholder="e.g., 2-4 years"
                  className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {t('currentCTC')}
                  </label>
                  <input
                    type="text"
                    value={formData.currentCTC}
                    onChange={(e) => {
                      setFormData({ ...formData, currentCTC: e.target.value });
                      if (errors.currentCTC) {
                        setErrors({ ...errors, currentCTC: '' });
                      }
                    }}
                    placeholder="e.g., 50000"
                    className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                      errors.currentCTC
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-border focus:ring-primary'
                    }`}
                  />
                  {errors.currentCTC && (
                    <p className="text-sm text-red-500 mt-1">{errors.currentCTC}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    {t('expectedCTC')}
                  </label>
                  <input
                    type="text"
                    value={formData.expectedCTC}
                    onChange={(e) => {
                      setFormData({ ...formData, expectedCTC: e.target.value });
                      if (errors.expectedCTC) {
                        setErrors({ ...errors, expectedCTC: '' });
                      }
                    }}
                    placeholder="e.g., 70000"
                    className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                      errors.expectedCTC
                        ? 'border-red-500 focus:ring-red-500'
                        : 'border-border focus:ring-primary'
                    }`}
                  />
                  {errors.expectedCTC && (
                    <p className="text-sm text-red-500 mt-1">{errors.expectedCTC}</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground mb-6">{t('socialAndCover')}</h2>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('portfolioURL')}
                </label>
                <input
                  type="url"
                  value={formData.portfolio}
                  onChange={(e) => {
                    setFormData({ ...formData, portfolio: e.target.value });
                    if (errors.portfolio) {
                      setErrors({ ...errors, portfolio: '' });
                    }
                  }}
                  placeholder="https://yourportfolio.com"
                  className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                    errors.portfolio
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-border focus:ring-primary'
                  }`}
                />
                {errors.portfolio && (
                  <p className="text-sm text-red-500 mt-1">{errors.portfolio}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('linkedinProfile')}
                </label>
                <input
                  type="url"
                  value={formData.linkedin}
                  onChange={(e) => {
                    setFormData({ ...formData, linkedin: e.target.value });
                    if (errors.linkedin) {
                      setErrors({ ...errors, linkedin: '' });
                    }
                  }}
                  placeholder="https://linkedin.com/in/yourprofile"
                  className={`w-full px-4 py-3 bg-background border rounded-xl focus:outline-none focus:ring-2 ${
                    errors.linkedin
                      ? 'border-red-500 focus:ring-red-500'
                      : 'border-border focus:ring-primary'
                  }`}
                />
                {errors.linkedin && (
                  <p className="text-sm text-red-500 mt-1">{errors.linkedin}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t('coverLetter')}
                </label>
                <textarea
                  rows={6}
                  value={formData.coverLetter}
                  onChange={(e) => setFormData({ ...formData, coverLetter: e.target.value })}
                  placeholder={t('coverLetterPlaceholder')}
                  className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                />
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground text-center mb-6">{t('reviewAndSubmit')}</h2>
              <div className="bg-muted/30 rounded-xl p-6 space-y-4 text-left">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{t('positionAppliedFor')}</p>
                    <p className="font-medium text-foreground">{job.title}</p>
                    {job.department && (
                      <p className="text-sm text-muted-foreground">{job.department}</p>
                    )}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">{t('uploadResume')}</p>
                    {resumeFile ? (
                      <p className="font-medium text-foreground">{resumeFile.name}</p>
                    ) : (
                      <p className="text-sm text-red-500">{t('notProvided')}</p>
                    )}
                  </div>
                </div>

                <div className="border-t border-border pt-4">
                  <h3 className="font-bold text-foreground mb-3">{t('personalInformation')}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">{t('fullName')}</p>
                      <p className="font-medium text-foreground">{formData.applicantName || t('notProvided')}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">{t('email')}</p>
                      <p className="font-medium text-foreground">{formData.applicantEmail || t('notProvided')}</p>
                    </div>
                    {formData.applicantPhone && (
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">{t('phoneNumber')}</p>
                        <p className="font-medium text-foreground">{formData.applicantPhone}</p>
                      </div>
                    )}
                  </div>
                </div>

                {(formData.experience || formData.currentCTC || formData.expectedCTC) && (
                  <div className="border-t border-border pt-4">
                    <h3 className="font-bold text-foreground mb-3">{t('experienceCompensation')}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {formData.experience && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{t('yearsOfExperience')}</p>
                          <p className="font-medium text-foreground">{formData.experience}</p>
                        </div>
                      )}
                      {formData.currentCTC && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{t('currentCTC')}</p>
                          <p className="font-medium text-foreground">₹{formData.currentCTC}</p>
                        </div>
                      )}
                      {formData.expectedCTC && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">{t('expectedCTC')}</p>
                          <p className="font-medium text-foreground">₹{formData.expectedCTC}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(formData.portfolio || formData.linkedin) && (
                  <div className="border-t border-border pt-4">
                    <h3 className="font-bold text-foreground mb-3">{t('socialLinks')}</h3>
                    <div className="space-y-2">
                      {formData.portfolio && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">Portfolio</p>
                          <a href={formData.portfolio} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline break-all">
                            {formData.portfolio}
                          </a>
                        </div>
                      )}
                      {formData.linkedin && (
                        <div>
                          <p className="text-sm text-muted-foreground mb-1">LinkedIn</p>
                          <a href={formData.linkedin} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline break-all">
                            {formData.linkedin}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {formData.coverLetter && (
                  <div className="border-t border-border pt-4">
                    <h3 className="font-bold text-foreground mb-3">{t('coverLetter')}</h3>
                    <p className="text-foreground whitespace-pre-wrap text-sm leading-relaxed">
                      {formData.coverLetter}
                    </p>
                  </div>
                )}
              </div>
              <p className="text-sm text-muted-foreground text-center">
                {t('pleaseReviewInfo')}
              </p>
            </div>
          )}
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          {currentStep > 1 && (
            <button
              onClick={handleBack}
              className="px-4 sm:px-6 py-2.5 sm:py-3 bg-muted hover:bg-muted/80 text-foreground rounded-lg sm:rounded-xl font-medium transition-all duration-200 text-sm sm:text-base"
            >
              {t('back')}
            </button>
          )}
          <div className="flex-1 hidden sm:block" />
          {currentStep < 5 ? (
            <button
              onClick={handleNext}
              className="px-6 sm:px-8 py-2.5 sm:py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg sm:rounded-xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {t('continue')}
              <ArrowRight size={16} className="sm:w-[18px] sm:h-[18px]" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-6 sm:px-8 py-2.5 sm:py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg sm:rounded-xl font-bold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
            >
              {submitting ? t('submitting') : t('submitApplication')}
              <ArrowRight size={16} className="sm:w-[18px] sm:h-[18px]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

