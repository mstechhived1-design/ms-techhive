/**
 * API Endpoints Types
 * Centralized endpoint definitions and their request/response types
 */

import type { Employee } from '@/types/employee.types';

// Auth Endpoints
export interface AuthEndpoints {
  register: {
    request: {
      name: string;
      email: string;
      password: string;
      role?: 'user' | 'admin';
    };
    response: {
      success: boolean;
      token: string;
      data: {
        id: string;
        name: string;
        email: string;
        role: 'user' | 'admin';
      };
    };
  };
  login: {
    request: {
      email: string;
      password: string;
    };
    response: {
      success: boolean;
      token: string;
      data: {
        id: string;
        name: string;
        email: string;
        role: 'user' | 'admin';
      };
    };
  };
  me: {
    request: never;
    response: {
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        role: 'user' | 'admin';
        createdAt: string;
      };
    };
  };
  logout: {
    request: never;
    response: {
      success: boolean;
      data: {};
    };
  };
  changePassword: {
    request: {
      currentPassword: string;
      newPassword: string;
    };
    response: {
      success: boolean;
      message: string;
    };
  };
}

// Health Check Endpoints
export interface HealthEndpoints {
  health: {
    request: never;
    response: {
      success: boolean;
      message: string;
      timestamp: string;
    };
  };
}

// Employee Endpoints
export interface EmployeeEndpoints {
  getEmployees: {
    request: never;
    response: {
      success: boolean;
      count: number;
      data: Employee[];
    };
  };
  getEmployee: {
    request: never;
    response: {
      success: boolean;
      data: Employee;
    };
  };
  createEmployee: {
    request: Omit<Employee, '_id' | 'empId' | 'createdBy' | 'createdAt' | 'updatedAt'> & {
      empId?: string;
    };
    response: {
      success: boolean;
      data: Employee;
      generatedPassword?: string;
    };
  };
  updateEmployee: {
    request: Partial<Omit<Employee, '_id' | 'empId' | 'createdBy' | 'createdAt'>>;
    response: {
      success: boolean;
      data: Employee;
    };
  };
  deleteEmployee: {
    request: never;
    response: {
      success: boolean;
      data: {};
    };
  };
  adminResetPassword: {
    request: {
      newPassword: string;
    };
    response: {
      success: boolean;
      message: string;
      generatedPassword: string;
    };
  };
  getPasswordResetOTPs: {
    request: never;
    response: {
      success: boolean;
      count: number;
      data: Array<{
        empId: string;
        name: string;
        email: string;
        otp: string;
        expiresAt: string;
      }>;
    };
  };
}

// Employee Auth Endpoints
export interface EmployeeAuthEndpoints {
  login: {
    request: {
      email: string;
      password: string;
    };
    response: {
      success: boolean;
      token: string;
      data: Employee;
    };
  };
  me: {
    request: never;
    response: {
      success: boolean;
      data: Employee;
    };
  };
  updateProfile: {
    request: Partial<Omit<Employee, '_id' | 'empId' | 'createdBy' | 'createdAt' | 'password'>>;
    response: {
      success: boolean;
      data: Employee;
    };
  };
  changePassword: {
    request: {
      currentPassword: string;
      newPassword: string;
    };
    response: {
      success: boolean;
      message: string;
    };
  };
  forgotPassword: {
    request: {
      email: string;
    };
    response: {
      success: boolean;
      message: string;
    };
  };
  verifyOTP: {
    request: {
      email: string;
      otp: string;
    };
    response: {
      success: boolean;
      message: string;
    };
  };
  resetPassword: {
    request: {
      email: string;
      otp: string;
      newPassword: string;
    };
    response: {
      success: boolean;
      message: string;
    };
  };
}

// Upload Endpoints
export interface UploadEndpoints {
  uploadImage: {
    request: FormData;
    response: {
      success: boolean;
      data: {
        url: string;
        publicId: string;
      };
    };
  };
}

// Combined Endpoints Type
export type ApiEndpoints = AuthEndpoints & HealthEndpoints & EmployeeEndpoints & EmployeeAuthEndpoints & UploadEndpoints;

// Endpoint Paths
export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  HEALTH: {
    CHECK: '/health',
  },
  EMPLOYEES: {
    LIST: '/employees',
    BY_ID: (id: string) => `/employees/${id}`,
    BY_EMPID: (empId: string) => `/employees/profile/${empId}`,
    RESET_PASSWORD: (id: string) => `/employees/${id}/reset-password`,
    PASSWORD_RESET_OTPS: '/employees/password-reset-otps',
  },
  EMPLOYEE_AUTH: {
    LOGIN: '/employee-auth/login',
    ME: '/employee-auth/me',
    UPDATE_PROFILE: '/employee-auth/profile',
    CHANGE_PASSWORD: '/employee-auth/change-password',
    FORGOT_PASSWORD: '/employee-auth/forgot-password',
    VERIFY_OTP: '/employee-auth/verify-otp',
    RESET_PASSWORD: '/employee-auth/reset-password',
  },
  UPLOAD: {
    IMAGE: '/upload',
    DOCUMENT: '/upload/document',
  },
} as const;

