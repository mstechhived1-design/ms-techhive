/**
 * Validation Schemas using Zod
 * Centralized validation for forms and API data
 */

import { z } from 'zod';

// ============================================
// Reusable Schemas
// ============================================

export const emailSchema = z.string().email('Invalid email address');

export const phoneSchema = z
  .string()
  .regex(/^[\d\s\-\+\(\)]+$/, 'Invalid phone number')
  .min(10, 'Phone number must be at least 10 digits')
  .optional();

export const urlSchema = z
  .string()
  .url('Invalid URL')
  .optional()
  .or(z.literal(''));

export const idSchema = z.string().min(1, 'ID is required');

export const dateSchema = z.union([
  z.date(),
  z.string().datetime(),
  z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date'),
]);

export const statusSchema = z.enum(['active', 'inactive', 'draft', 'archived']);

// ============================================
// Employee Schemas
// ============================================

export const employeeSchema = z.object({
  empId: z.string().optional(),
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  email: emailSchema,
  phone: phoneSchema,
  position: z.string().min(1, 'Position is required'),
  department: z.string().min(1, 'Department is required'),
  dateOfJoining: dateSchema,
  birthday: dateSchema.optional(),
  address: z.string().max(200).optional(),
  city: z.string().max(50).optional(),
  state: z.string().max(50).optional(),
  country: z.string().max(50).optional(),
  postalCode: z.string().max(20).optional(),
  salary: z.number().positive('Salary must be positive').optional(),
  status: z.enum(['active', 'inactive', 'on-leave', 'terminated']),
  profileImage: urlSchema,
  emergencyContact: z
    .object({
      name: z.string().min(1, 'Emergency contact name is required'),
      relationship: z.string().min(1, 'Relationship is required'),
      phone: z.string().min(10, 'Phone number must be at least 10 digits'),
    })
    .optional(),
  skills: z.array(z.string()).optional(),
  bio: z.string().max(500).optional(),
});

export const createEmployeeSchema = employeeSchema;
export const updateEmployeeSchema = employeeSchema.partial().extend({
  _id: idSchema,
});

export type EmployeeFormData = z.infer<typeof employeeSchema>;
export type UpdateEmployeeFormData = z.infer<typeof updateEmployeeSchema>;

// ============================================
// Job Schemas
// ============================================

export const jobSchema = z.object({
  title: z.string().min(1, 'Job title is required').max(100),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  requirements: z
    .array(z.string().min(1))
    .min(1, 'At least one requirement is needed'),
  responsibilities: z.array(z.string()).optional(),
  location: z.string().min(1, 'Location is required'),
  type: z.enum(['full-time', 'part-time', 'contract', 'internship']),
  experience: z.string().min(1, 'Experience requirement is required'),
  salary: z
    .object({
      min: z.number().positive().optional(),
      max: z.number().positive().optional(),
      currency: z.string().optional(),
    })
    .optional()
    .refine(
      (data) => {
        if (data?.min && data?.max) {
          return data.min <= data.max;
        }
        return true;
      },
      { message: 'Minimum salary must be less than maximum salary' }
    ),
  status: z.enum(['active', 'closed', 'draft']),
  category: z.string().optional(),
  skills: z.array(z.string()).optional(),
  benefits: z.array(z.string()).optional(),
  applicationDeadline: dateSchema.optional(),
});

export const createJobSchema = jobSchema;
export const updateJobSchema = jobSchema.partial().extend({
  _id: idSchema,
});

export type JobFormData = z.infer<typeof jobSchema>;
export type UpdateJobFormData = z.infer<typeof updateJobSchema>;

// ============================================
// Job Application Schemas
// ============================================

export const jobApplicationSchema = z.object({
  jobId: idSchema,
  applicantName: z.string().min(1, 'Name is required').max(100),
  email: emailSchema,
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  resume: z.string().url('Resume must be a valid URL'),
  coverLetter: z.string().max(1000).optional(),
  portfolioUrl: urlSchema,
  linkedinUrl: urlSchema,
  experience: z.string().min(1, 'Experience is required'),
});

export const updateJobApplicationSchema = z.object({
  _id: idSchema,
  status: z.enum(['pending', 'reviewing', 'shortlisted', 'rejected', 'accepted']).optional(),
  notes: z.string().max(500).optional(),
});

export type JobApplicationFormData = z.infer<typeof jobApplicationSchema>;
export type UpdateJobApplicationFormData = z.infer<typeof updateJobApplicationSchema>;

// ============================================
// Product Schemas
// ============================================

export const productSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(100),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  shortDescription: z.string().max(200).optional(),
  image: z.string().url('Image must be a valid URL'),
  images: z.array(z.string().url()).optional(),
  category: z.string().min(1, 'Category is required'),
  tags: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  specifications: z.record(z.string(), z.string()).optional(),
  price: z
    .object({
      amount: z.number().positive('Price must be positive'),
      currency: z.string().default('USD'),
      originalPrice: z.number().positive().optional(),
    })
    .optional()
    .refine(
      (data) => {
        if (data?.amount && data?.originalPrice) {
          return data.amount <= data.originalPrice;
        }
        return true;
      },
      { message: 'Current price must be less than original price' }
    ),
  status: statusSchema,
  order: z.number().int().optional(),
  isSponsored: z.boolean().optional(),
  relatedProducts: z.array(idSchema).optional(),
});

export const createProductSchema = productSchema;
export const updateProductSchema = productSchema.partial().extend({
  _id: idSchema,
});

export type ProductFormData = z.infer<typeof productSchema>;
export type UpdateProductFormData = z.infer<typeof updateProductSchema>;

// ============================================
// Project Schemas
// ============================================

export const projectSchema = z.object({
  title: z.string().min(1, 'Project title is required').max(100),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  shortDescription: z.string().max(200).optional(),
  image: z.string().url('Image must be a valid URL'),
  images: z.array(z.string().url()).optional(),
  technologies: z
    .array(z.string().min(1))
    .min(1, 'At least one technology is required'),
  category: z.string().optional(),
  tags: z.array(z.string()).optional(),
  clientName: z.string().max(100).optional(),
  clientLogo: urlSchema,
  projectUrl: urlSchema,
  githubUrl: urlSchema,
  startDate: dateSchema.optional(),
  endDate: dateSchema.optional(),
  status: z.enum(['planning', 'in-progress', 'completed', 'on-hold', 'cancelled']),
  displayStatus: statusSchema.optional(),
  teamMembers: z.array(idSchema).optional(),
  features: z.array(z.string()).optional(),
  challenges: z.string().max(1000).optional(),
  solution: z.string().max(1000).optional(),
  results: z.string().max(1000).optional(),
  testimonial: z
    .object({
      text: z.string().min(10, 'Testimonial must be at least 10 characters'),
      author: z.string().min(1, 'Author name is required'),
      position: z.string().min(1, 'Position is required'),
      company: z.string().min(1, 'Company is required'),
      avatar: urlSchema,
    })
    .optional(),
  order: z.number().int().optional(),
});

export const createProjectSchema = projectSchema;
export const updateProjectSchema = projectSchema.partial().extend({
  _id: idSchema,
});

export type ProjectFormData = z.infer<typeof projectSchema>;
export type UpdateProjectFormData = z.infer<typeof updateProjectSchema>;

// ============================================
// Contact Schemas
// ============================================

export const contactSubmissionSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: emailSchema,
  phone: phoneSchema,
  company: z.string().max(100).optional(),
  subject: z.string().max(200).optional(),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
});

export const updateContactSubmissionSchema = z.object({
  _id: idSchema,
  status: z.enum(['new', 'read', 'replied', 'archived']).optional(),
  notes: z.string().max(500).optional(),
  replyMessage: z.string().max(2000).optional(),
});

export type ContactFormData = z.infer<typeof contactSubmissionSchema>;
export type UpdateContactFormData = z.infer<typeof updateContactSubmissionSchema>;

// ============================================
// Auth Schemas
// ============================================

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = loginSchema.extend({
  name: z.string().min(1, 'Name is required').max(100),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;

// ============================================
// Query Params Schemas
// ============================================

export const listQuerySchema = z.object({
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(100).optional(),
  search: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
  status: z.string().optional(),
  category: z.string().optional(),
});

export type ListQueryData = z.infer<typeof listQuerySchema>;

// ============================================
// File Upload Schema
// ============================================

export const fileUploadSchema = z.object({
  file: z.instanceof(File).refine((file) => file.size <= 5 * 1024 * 1024, {
    message: 'File size must be less than 5MB',
  }),
});

export const imageUploadSchema = z.object({
  file: z
    .instanceof(File)
    .refine(
      (file) => ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type),
      { message: 'Only JPEG, PNG, and WebP images are allowed' }
    )
    .refine((file) => file.size <= 5 * 1024 * 1024, {
      message: 'Image size must be less than 5MB',
    }),
});

export type FileUploadData = z.infer<typeof fileUploadSchema>;
export type ImageUploadData = z.infer<typeof imageUploadSchema>;
