'use client';

import React, { useState, useEffect } from 'react';
import { jobService, departmentService, type Department } from '@/lib/services';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Plus, X, ListChecks, Target, Info, Briefcase, GraduationCap, MapPin, DollarSign } from 'lucide-react';
import Link from 'next/link';

export default function NewJobPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    type: 'Full-time' as const,
    workMode: 'On-site',
    experienceLevel: 'Mid Level',
    educationRequired: '',
    description: '',
    requirements: [''],
    responsibilities: [''],
    requiredSkills: [''],
    preferredSkills: [''],
    benefits: [''],
    salary: { min: '', max: '', currency: 'INR' },
    numberOfOpenings: '1',
    workHours: '',
    travelRequired: 'None',
    status: 'active' as const,
    applicationDeadline: '',
  });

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const data = {
        ...formData,
        requirements: formData.requirements.filter((r) => r.trim() !== ''),
        responsibilities: formData.responsibilities.filter((r) => r.trim() !== ''),
        requiredSkills: formData.requiredSkills.filter((s) => s.trim() !== ''),
        preferredSkills: formData.preferredSkills.filter((s) => s.trim() !== ''),
        benefits: formData.benefits.filter((b) => b.trim() !== ''),
        salary: {
          min: formData.salary.min ? Number(formData.salary.min) : undefined,
          max: formData.salary.max ? Number(formData.salary.max) : undefined,
          currency: formData.salary.currency,
        },
        numberOfOpenings: Number(formData.numberOfOpenings),
        applicationDeadline: formData.applicationDeadline || undefined,
      };

      await jobService.createJob(data);
      router.push('/dashboard/jobs');
    } catch (error: any) {
      console.error('Error creating job:', error);
      alert(error.response?.data?.error || 'Failed to create job');
    } finally {
      setLoading(false);
    }
  };

  const addArrayItem = (field: 'requirements' | 'responsibilities' | 'requiredSkills' | 'preferredSkills' | 'benefits') => {
    setFormData({
      ...formData,
      [field]: [...formData[field], ''],
    });
  };

  const updateArrayItem = (field: 'requirements' | 'responsibilities' | 'requiredSkills' | 'preferredSkills' | 'benefits', index: number, value: string) => {
    const newList = [...formData[field]];
    newList[index] = value;
    setFormData({ ...formData, [field]: newList });
  };

  const removeArrayItem = (field: 'requirements' | 'responsibilities' | 'requiredSkills' | 'preferredSkills' | 'benefits', index: number) => {
    setFormData({
      ...formData,
      [field]: formData[field].filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6 pb-20">
      <Link
        href="/dashboard/jobs"
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-yellow-500 mb-4 transition-colors text-sm font-semibold"
      >
        <ArrowLeft size={16} />
        Back to Jobs
      </Link>

      <div>
        <div className="flex items-center gap-4 mb-3">
          <div className="p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
             <Plus className="text-yellow-500 w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-yellow-500">
              New Job Listing
            </h1>
            <p className="text-muted-foreground text-sm">Create a comprehensive job posting</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-12 mt-12">
          {/* Section: Basic Info */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Info size={20} className="text-primary" />
              Core Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g., Senior Software Engineer"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Department *</label>
                <select
                  required
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium appearance-none cursor-pointer"
                >
                  <option value="">Select Department</option>
                  {departments.map((dept) => (
                    <option key={dept._id} value={dept.name}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Location *</label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  placeholder="e.g., Hyderabad, India"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Employment Type *</label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all appearance-none cursor-pointer font-medium"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Work Mode *</label>
                <select
                  value={formData.workMode}
                  onChange={(e) => setFormData({ ...formData, workMode: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                >
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Experience Level *</label>
                <select
                  value={formData.experienceLevel}
                  onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                >
                  <option value="Entry Level">Entry Level</option>
                  <option value="Mid Level">Mid Level</option>
                  <option value="Senior Level">Senior Level</option>
                  <option value="Lead/Principal">Lead/Principal</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Number of Openings *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={formData.numberOfOpenings}
                  onChange={(e) => setFormData({ ...formData, numberOfOpenings: e.target.value })}
                  placeholder="1"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Travel Required</label>
                <select
                  value={formData.travelRequired}
                  onChange={(e) => setFormData({ ...formData, travelRequired: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                >
                  <option value="None">None</option>
                  <option value="Occasional">Occasional</option>
                  <option value="Frequent">Frequent</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Application Deadline</label>
                <input
                  type="date"
                  value={formData.applicationDeadline}
                  onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Visibility Status *</label>
                <select
                  required
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                >
                  <option value="active">Active - Visible to Applicants</option>
                  <option value="draft">Draft - Hidden</option>
                  <option value="closed">Closed - No Applications</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Education Required</label>
                <input
                  type="text"
                  value={formData.educationRequired}
                  onChange={(e) => setFormData({ ...formData, educationRequired: e.target.value })}
                  placeholder="e.g., Bachelor's in Computer Science or equivalent"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Work Hours</label>
                <input
                  type="text"
                  value={formData.workHours}
                  onChange={(e) => setFormData({ ...formData, workHours: e.target.value })}
                  placeholder="e.g., 9 AM - 6 PM IST"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>
            </div>
          </div>

          {/* Section: Job Brief */}
          <div className="space-y-4">
             <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Target size={20} className="text-primary" />
              Job Description *
            </h2>
            <textarea
              required
              rows={6}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Provide a comprehensive overview of the role, team, and company vision for this position..."
              className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none font-medium leading-relaxed"
            />
          </div>

          {/* Section: Required Skills */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <ListChecks className="text-primary" size={20} />
              Required Skills
            </h2>
            <div className="space-y-3">
              {formData.requiredSkills.map((skill, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={skill}
                    onChange={(e) => updateArrayItem('requiredSkills', index, e.target.value)}
                    placeholder="e.g., React.js, TypeScript, Node.js"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.requiredSkills.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('requiredSkills', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('requiredSkills')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Skill
              </button>
            </div>
          </div>

          {/* Section: Preferred Skills */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <ListChecks className="text-primary" size={20} />
              Preferred Skills (Optional)
            </h2>
            <div className="space-y-3">
              {formData.preferredSkills.map((skill, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={skill}
                    onChange={(e) => updateArrayItem('preferredSkills', index, e.target.value)}
                    placeholder="e.g., AWS, Docker, GraphQL"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.preferredSkills.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('preferredSkills', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('preferredSkills')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Skill
              </button>
            </div>
          </div>

          {/* Section: Responsibilities */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Briefcase className="text-primary" size={20} />
              Key Responsibilities
            </h2>
            <div className="space-y-3">
              {formData.responsibilities.map((resp, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={resp}
                    onChange={(e) => updateArrayItem('responsibilities', index, e.target.value)}
                    placeholder="e.g., Lead architecture design for scalable systems"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.responsibilities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('responsibilities', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('responsibilities')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Responsibility
              </button>
            </div>
          </div>

          {/* Section: Requirements */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <GraduationCap className="text-primary" size={20} />
              Experience & Qualifications
            </h2>
            <div className="space-y-3">
              {formData.requirements.map((req, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={req}
                    onChange={(e) => updateArrayItem('requirements', index, e.target.value)}
                    placeholder="e.g., 5+ years of software development experience"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.requirements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('requirements', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('requirements')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Requirement
              </button>
            </div>
          </div>

          {/* Section: Benefits */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <DollarSign className="text-primary" size={20} />
              Benefits & Perks
            </h2>
            <div className="space-y-3">
              {formData.benefits.map((benefit, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={benefit}
                    onChange={(e) => updateArrayItem('benefits', index, e.target.value)}
                    placeholder="e.g., Health insurance, Remote work, Stock options"
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.benefits.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('benefits', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('benefits')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Benefit
              </button>
            </div>
          </div>

          {/* Section: Compensation */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <div className="w-2 h-6 bg-primary rounded-full" />
              Salary Range (Optional)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Minimum Salary</label>
                <input
                  type="number"
                  value={formData.salary.min}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, min: e.target.value },
                    })
                  }
                  placeholder="30000"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Maximum Salary</label>
                <input
                  type="number"
                  value={formData.salary.max}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, max: e.target.value },
                    })
                  }
                  placeholder="50000"
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Currency</label>
                <select
                  value={formData.salary.currency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, currency: e.target.value },
                    })
                  }
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 pt-8">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-black text-sm uppercase tracking-widest transition-all duration-300 disabled:opacity-50 shadow-2xl shadow-primary/20"
            >
              <Save size={20} />
              {loading ? 'Publishing...' : 'Publish Job Posting'}
            </button>
            <Link
              href="/dashboard/jobs"
              className="flex-1 md:flex-none flex items-center justify-center px-10 py-5 bg-muted hover:bg-background text-foreground rounded-2xl font-bold transition-all border-2 border-transparent hover:border-border"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

// cache bust
