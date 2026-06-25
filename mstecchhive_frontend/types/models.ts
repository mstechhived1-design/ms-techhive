/**
 * Core Data Models - TypeScript Interfaces
 * Centralized type definitions for the entire application
 */

// ============================================
// Base Types
// ============================================

export type ID = string;
export type Timestamp = Date | string;

export interface BaseModel {
  _id: ID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export type Status = 'active' | 'inactive' | 'draft' | 'archived';

// ============================================
// User & Authentication
// ============================================

export interface User extends BaseModel {
  email: string;
  password?: string; // Only in requests, never in responses
  role: 'admin' | 'user';
  name?: string;
  avatar?: string;
  isActive: boolean;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: Omit<User, 'password'>;
  message?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

// ============================================
// Employee
// ============================================

export interface Employee extends BaseModel {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position: string;
  department: string;
  dateOfJoining: Timestamp;
  birthday?: Timestamp;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
  salary?: number;
  status: 'active' | 'inactive' | 'on-leave' | 'terminated';
  profileImage?: string;
  emergencyContact?: {
    name: string;
    relationship: string;
    phone: string;
  };
  skills?: string[];
  bio?: string;
}

export interface CreateEmployeeInput extends Omit<Employee, keyof BaseModel | 'employeeId'> {
  // All Employee fields except auto-generated ones
}

export interface UpdateEmployeeInput extends Partial<CreateEmployeeInput> {
  _id: ID;
}

// ============================================
// Job
// ============================================

export interface Job extends BaseModel {
  title: string;
  description: string;
  requirements: string[];
  responsibilities?: string[];
  location: string;
  type: 'full-time' | 'part-time' | 'contract' | 'internship';
  experience: string;
  salary?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  status: 'active' | 'closed' | 'draft';
  category?: string;
  skills?: string[];
  benefits?: string[];
  applicationDeadline?: Timestamp;
  postedBy?: ID;
  applicationsCount?: number;
}

export interface CreateJobInput extends Omit<Job, keyof BaseModel | 'applicationsCount'> {
  // All Job fields except auto-generated ones
}

export interface UpdateJobInput extends Partial<CreateJobInput> {
  _id: ID;
}

// ============================================
// Job Application
// ============================================

export interface JobApplication extends BaseModel {
  jobId: ID;
  job?: Job; // Populated
  applicantName: string;
  email: string;
  phone: string;
  resume: string; // URL
  coverLetter?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  experience: string;
  status: 'pending' | 'reviewing' | 'shortlisted' | 'rejected' | 'accepted';
  notes?: string;
  reviewedBy?: ID;
  reviewedAt?: Timestamp;
}

export interface CreateJobApplicationInput extends Omit<JobApplication, keyof BaseModel | 'status' | 'job'> {
  // All JobApplication fields except auto-generated ones
}

export interface UpdateJobApplicationInput {
  _id: ID;
  status?: JobApplication['status'];
  notes?: string;
  reviewedBy?: ID;
}

// ============================================
// Product
// ============================================

export interface Product extends BaseModel {
  name: string;
  description: string;
  shortDescription?: string;
  image: string;
  images?: string[];
  category: string;
  tags?: string[];
  features?: string[];
  specifications?: Record<string, string>;
  price?: {
    amount: number;
    currency: string;
    originalPrice?: number;
  };
  status: Status;
  order?: number;
  isSponsored?: boolean;
  relatedProducts?: ID[];
}

export interface CreateProductInput extends Omit<Product, keyof BaseModel> {
  // All Product fields
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  _id: ID;
}

// ============================================
// Project
// ============================================

export interface Project extends BaseModel {
  title: string;
  description: string;
  shortDescription?: string;
  image: string;
  images?: string[];
  technologies: string[];
  category?: string;
  tags?: string[];
  clientName?: string;
  clientLogo?: string;
  projectUrl?: string;
  githubUrl?: string;
  startDate?: Timestamp;
  endDate?: Timestamp;
  status: 'planning' | 'in-progress' | 'completed' | 'on-hold' | 'cancelled';
  displayStatus?: Status;
  teamMembers?: ID[];
  features?: string[];
  challenges?: string;
  solution?: string;
  results?: string;
  testimonial?: {
    text: string;
    author: string;
    position: string;
    company: string;
    avatar?: string;
  };
  order?: number;
}

export interface CreateProjectInput extends Omit<Project, keyof BaseModel> {
  // All Project fields
}

export interface UpdateProjectInput extends Partial<CreateProjectInput> {
  _id: ID;
}

// ============================================
// Contact Submission
// ============================================

export interface ContactSubmission extends BaseModel {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject?: string;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived';
  source?: string;
  ipAddress?: string;
  userAgent?: string;
  repliedBy?: ID;
  repliedAt?: Timestamp;
  replyMessage?: string;
  notes?: string;
}

export interface CreateContactSubmissionInput extends Omit<ContactSubmission, keyof BaseModel | 'status' | 'repliedBy' | 'repliedAt' | 'replyMessage' | 'notes'> {
  // Contact form submission
}

export interface UpdateContactSubmissionInput {
  _id: ID;
  status?: ContactSubmission['status'];
  notes?: string;
  replyMessage?: string;
}

// ============================================
// API Response Types
// ============================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> extends APIResponse<T[]> {
  meta: {
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

export interface ListQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  status?: string;
  category?: string;
}

// ============================================
// Statistics Types
// ============================================

export interface JobStats {
  totalJobs: number;
  activeJobs: number;
  closedJobs: number;
  draftJobs: number;
  totalApplications: number;
  pendingApplications: number;
  reviewingApplications: number;
  shortlistedApplications: number;
  acceptedApplications: number;
  rejectedApplications: number;
}

export interface ContactStats {
  total: number;
  new: number;
  read: number;
  replied: number;
  archived: number;
  recentSubmissions: number;
}

export interface DashboardStats {
  jobs: JobStats;
  contacts: ContactStats;
  employees?: {
    total: number;
    active: number;
    inactive: number;
  };
  products?: {
    total: number;
    active: number;
  };
  projects?: {
    total: number;
    completed: number;
    inProgress: number;
  };
}

// ============================================
// Form Types
// ============================================

export interface FileUpload {
  file: File;
  preview?: string;
  progress?: number;
  error?: string;
}

export interface UploadResponse {
  success: boolean;
  url?: string;
  publicId?: string;
  error?: string;
}

// ============================================
// Utility Types
// ============================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type PickRequired<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

export type Nullable<T> = T | null;

export type Optional<T> = T | undefined;
