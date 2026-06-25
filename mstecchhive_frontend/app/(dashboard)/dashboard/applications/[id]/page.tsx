'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobApplicationService, employeeService, type JobApplication } from '@/lib/services';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  FileText, 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Clock,
  Briefcase,
  Link as LinkIcon,
  User,
  Calendar,
  MessageSquare,
  Eye,
  UserPlus
} from 'lucide-react';
import Link from 'next/link';

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  
  const [application, setApplication] = useState<JobApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hiring, setHiring] = useState(false);

  useEffect(() => {
    if (!id) return;

    const fetchApplication = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log('Fetching application with ID:', id);
        const applicationData = await jobApplicationService.getApplication(id);
        console.log('Application data received:', applicationData);
        
        if (!applicationData) {
          setError('Application not found');
          return;
        }
        
        setApplication(applicationData);
      } catch (err: any) {
        console.error('Error fetching application:', err);
        console.error('Error details:', {
          message: err?.message,
          response: err?.response?.data,
          status: err?.response?.status
        });
        setError(err?.response?.data?.error || err?.message || 'Failed to load application');
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [id]);

  const handleStatusUpdate = async (newStatus: JobApplication['status']) => {
    if (!application || updating) return;

    try {
      setUpdating(true);
      setError(null);
      console.log('Updating application status to:', newStatus);
      await jobApplicationService.updateApplication(id, { status: newStatus });
      // Refresh the application data
      const updatedApplication = await jobApplicationService.getApplication(id);
      console.log('Updated application:', updatedApplication);
      setApplication(updatedApplication);
      // Show success message or redirect
      router.push('/dashboard/applications');
    } catch (err: any) {
      console.error('Error updating application:', err);
      console.error('Error details:', {
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status
      });
      setError(err?.response?.data?.error || err?.message || 'Failed to update application status');
    } finally {
      setUpdating(false);
    }
  };

  const handleHireAndAddEmployee = async () => {
    if (!application || hiring) return;

    if (!confirm(`Hire ${application.applicantName} and add them as an employee?`)) {
      return;
    }

    try {
      setHiring(true);
      setError(null);

      const job = typeof application.job === 'object' ? application.job : null;
      
      // Extract first and last name
      const nameParts = application.applicantName.trim().split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || nameParts[0];

      // Create employee data from applicant
      const employeeData = {
        firstName,
        lastName,
        email: application.applicantEmail,
        phone: application.applicantPhone || '',
        position: job?.title || 'New Position',
        department: job?.department || '',
        bio: application.coverLetter || '',
        skills: [],
        socialLinks: {
          linkedin: application.linkedin || '',
          portfolio: application.portfolio || '',
        },
        status: 'active' as const,
        joinDate: new Date().toISOString().split('T')[0],
      };

      // Create the employee
      await employeeService.createEmployee(employeeData);
      
      // Update application status to hired
      await jobApplicationService.updateApplication(id, { status: 'hired' });
      
      // Show success and redirect
      alert(`${application.applicantName} has been hired and added as an employee!`);
      router.push('/dashboard/employees');
      
    } catch (err: any) {
      console.error('Error hiring applicant:', err);
      setError(err?.response?.data?.error || err?.message || 'Failed to hire applicant');
      alert('Error: ' + (err?.response?.data?.error || err?.message || 'Failed to hire applicant'));
    } finally {
      setHiring(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'hired':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'rejected':
        return <XCircle className="w-5 h-5 text-red-500" />;
      case 'shortlisted':
        return <CheckCircle className="w-5 h-5 text-blue-500" />;
      case 'reviewing':
        return <Clock className="w-5 h-5 text-purple-500" />;
      default:
        return <Clock className="w-5 h-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'hired':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'rejected':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'shortlisted':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'reviewing':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      default:
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground">Loading application details...</div>
      </div>
    );
  }

  if (error && !application) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <Link
            href="/dashboard/applications"
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <ArrowLeft size={16} />
            Back to Applications
          </Link>
        </div>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Application not found</p>
          <Link
            href="/dashboard/applications"
            className="inline-flex items-center gap-2 text-primary hover:underline"
          >
            <ArrowLeft size={16} />
            Back to Applications
          </Link>
        </div>
      </div>
    );
  }

  const job = typeof application.job === 'object' ? application.job : null;

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/dashboard/applications"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft size={18} />
          Back to Applications
        </Link>
        
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-foreground mb-2">
              {application.applicantName}
            </h1>
            {job && (
              <p className="text-lg text-muted-foreground">
                Applied for: <span className="font-medium text-foreground">{job.title}</span>
                {job.department && (
                  <span className="text-muted-foreground"> • {job.department}</span>
                )}
              </p>
            )}
          </div>
          <div className={`px-4 py-2 rounded-full border flex items-center gap-2 ${getStatusColor(application.status)}`}>
            {getStatusIcon(application.status)}
            <span className="font-medium capitalize">{application.status}</span>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-red-500">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <User className="w-5 h-5" />
              Contact Information
            </h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Mail className="w-4 h-4" />
                <a href={`mailto:${application.applicantEmail}`} className="hover:text-primary hover:underline">
                  {application.applicantEmail}
                </a>
              </div>
              {application.applicantPhone && (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  <a href={`tel:${application.applicantPhone}`} className="hover:text-primary hover:underline">
                    {application.applicantPhone}
                  </a>
                </div>
              )}
              {application.linkedin && (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <LinkIcon className="w-4 h-4" />
                  <a 
                    href={application.linkedin} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-primary hover:underline flex items-center gap-1"
                  >
                    LinkedIn Profile
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
              {application.portfolio && (
                <div className="flex items-center gap-3 text-muted-foreground">
                  <LinkIcon className="w-4 h-4" />
                  <a 
                    href={application.portfolio} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="hover:text-primary hover:underline flex items-center gap-1"
                  >
                    Portfolio
                    <ExternalLink size={14} />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Cover Letter */}
          {application.coverLetter && (
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Cover Letter
              </h2>
              <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                {application.coverLetter}
              </p>
            </div>
          )}

          {/* Resume */}
          {application.resume && (
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Resume
              </h2>
              <div className="flex items-center gap-3">
                <a
                  href={`/api/resume-preview?url=${encodeURIComponent(application.resume.url)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-primary/10 hover:bg-primary/20 text-primary rounded-xl font-medium transition-colors border border-primary/20"
                >
                  <Eye size={18} />
                  View Resume
                  <ExternalLink size={16} />
                </a>
                <button
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = application.resume!.url;
                    link.download = application.resume!.filename || 'resume.pdf';
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-medium transition-colors border border-border"
                >
                  <FileText size={18} />
                  Download
                </button>
              </div>
              {application.resume.filename && (
                <p className="text-sm text-muted-foreground mt-2">
                  {application.resume.filename}
                </p>
              )}
            </div>
          )}

          {/* Application Metadata */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Application Details
            </h2>
            <div className="space-y-2 text-muted-foreground">
              <div>
                <span className="font-medium">Applied:</span>{' '}
                {new Date(application.createdAt).toLocaleString()}
              </div>
              {application.updatedAt && application.createdAt !== application.updatedAt && (
                <div>
                  <span className="font-medium">Last Updated:</span>{' '}
                  {new Date(application.updatedAt).toLocaleString()}
                </div>
              )}
              {application.reviewedBy && (
                <div>
                  <span className="font-medium">Reviewed By:</span>{' '}
                  {typeof application.reviewedBy === 'object' 
                    ? application.reviewedBy.name 
                    : application.reviewedBy}
                </div>
              )}
              {application.reviewedAt && (
                <div>
                  <span className="font-medium">Reviewed At:</span>{' '}
                  {new Date(application.reviewedAt).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar - Actions */}
        <div className="space-y-6">
          {/* Status Actions */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5" />
              Actions
            </h2>
            <div className="space-y-3">
              {/* Hire & Add to Employees - Primary Action */}
              {application.status !== 'hired' && (
                <button
                  onClick={handleHireAndAddEmployee}
                  disabled={hiring || updating}
                  className="w-full px-4 py-3 rounded-xl font-bold transition-all duration-200 bg-primary hover:bg-primary/90 text-primary-foreground border-2 border-primary flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <UserPlus size={18} />
                  {hiring ? 'Adding Employee...' : 'Hire & Add to Employees'}
                </button>
              )}

              {application.status === 'hired' && (
                <div className="w-full px-4 py-3 rounded-xl font-medium bg-green-500/20 text-green-500 border border-green-500/40 flex items-center justify-center gap-2">
                  <CheckCircle size={18} />
                  Already Hired
                </div>
              )}

              <div className="border-t border-border my-4 pt-3">
                <p className="text-xs text-muted-foreground mb-3 font-medium">Status Updates:</p>
              </div>
              
              <button
                onClick={() => handleStatusUpdate('shortlisted')}
                disabled={updating || application.status === 'shortlisted'}
                className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                  application.status === 'shortlisted'
                    ? 'bg-blue-500/20 text-blue-500 border border-blue-500/40 cursor-not-allowed'
                    : 'bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 border border-blue-500/20 hover:border-blue-500/40'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Shortlist Candidate
              </button>
              
              <button
                onClick={() => handleStatusUpdate('hired')}
                disabled={updating || application.status === 'hired'}
                className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                  application.status === 'hired'
                    ? 'bg-green-500/20 text-green-500 border border-green-500/40 cursor-not-allowed'
                    : 'bg-green-500/10 hover:bg-green-500/20 text-green-500 border border-green-500/20 hover:border-green-500/40'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Mark as Hired
              </button>
              
              <button
                onClick={() => handleStatusUpdate('rejected')}
                disabled={updating || application.status === 'rejected'}
                className={`w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
                  application.status === 'rejected'
                    ? 'bg-red-500/20 text-red-500 border border-red-500/40 cursor-not-allowed'
                    : 'bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 hover:border-red-500/40'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                Reject Application
              </button>

              {application.status === 'pending' && (
                <button
                  onClick={() => handleStatusUpdate('reviewing')}
                  disabled={updating}
                  className="w-full px-4 py-3 rounded-xl font-medium transition-all duration-200 bg-purple-500/10 hover:bg-purple-500/20 text-purple-500 border border-purple-500/20 hover:border-purple-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Mark as Reviewing
                </button>
              )}
            </div>
          </div>

          {/* Quick Info */}
          <div className="bg-card border border-border rounded-2xl p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Quick Info</h3>
            <div className="space-y-3 text-sm">
              <div>
                <span className="text-muted-foreground">Status:</span>
                <span className="ml-2 font-medium capitalize">{application.status}</span>
              </div>
              {job && (
                <>
                  <div>
                    <span className="text-muted-foreground">Position:</span>
                    <span className="ml-2 font-medium">{job.title}</span>
                  </div>
                  {job.department && (
                    <div>
                      <span className="text-muted-foreground">Department:</span>
                      <span className="ml-2 font-medium">{job.department}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// cache bust
