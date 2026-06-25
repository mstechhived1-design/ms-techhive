/**
 * Centralized Services Export
 * Export all services from a single entry point
 */

export { authService, default as auth } from './auth.service';
export { healthService, default as health } from './health.service';
export { employeeService, default as employee } from './employee.service';
export { employeeAuthService, default as employeeAuth } from './employeeAuth.service';
export { uploadService, default as upload } from './upload.service';
export { jobService, default as job } from './job.service';
export { jobApplicationService, default as jobApplication } from './jobApplication.service';
export { contactService, default as contact } from './contact.service';
export { translationService, default as translation } from './translation.service';
export { projectService, default as project } from './project.service';
export { productService, default as product } from './product.service';
export { departmentService, default as department } from './department.service';
export { apiClient } from '../client/apiClient';

// Re-export types for convenience
export type { IService } from '../types/api.types';
export type { Job, JobStats } from './job.service';
export type { JobApplication } from './jobApplication.service';
export type { ContactSubmission, ContactStats } from './contact.service';
export type { Project } from './project.service';
export type { Product } from './product.service';
export type { Department } from './department.service';

