// Employee types
export interface EducationalDocument {
  name: string;
  originalName: string;
  url: string;
  uploadDate?: string;
  size?: number;
  mimeType?: string;
}

export interface Employee {
  _id: string;
  empId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position: string;
  department?: string;
  shift?: any; // ObjectId or populated shift
  bio?: string;
  profileImage?: string;
  coverImage?: string;
  galleryImages?: string[];
  achievements?: Achievement[];
  skills?: string[];
  socialLinks?: SocialLinks;
  birthday?: string;
  joinDate: string;
  status: 'active' | 'inactive' | 'former';
  themePreferences?: ThemePreferences;
  createdBy: string;
  createdAt: string;
  updatedAt: string;

  // New fields
  businessRole?: string;
  canWorkFromHome?: boolean;
  isWFH?: boolean;
  phoneNumber?: string;
  designation?: string;
  location?: string;
  employeeId?: string;
  bankName?: string;
  bankAccount?: string;
  pan?: string;
  digitalSignature?: string;
  fatherName?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | '';

  aadharNumber?: string;
  dateOfJoining?: string;
  confirmationDate?: string;
  resignationDate?: string;
  branch?: string;
  category?: string;
  scale?: string;
  payMode?: 'TRANSFER' | 'CASH' | 'CHEQUE' | '';
  correspondenceAddress?: string;
  permanentAddress?: string;
  workLocation?: string;
  companyAddress?: string;
  pfAccount?: string;
  esiAccount?: string;
  uan?: string;
  weeklyOff?: string;
  daysOff?: number;
  paidHolidays?: number;
  unpaidHolidays?: number;
  absentDays?: number;
  compensableDays?: number;
  paidLeaves?: number;
  basicSalary?: number;
  educationalDocuments?: EducationalDocument[];
  professionalDocuments?: EducationalDocument[];
  personalDocuments?: EducationalDocument[];
}

export interface Achievement {
  title: string;
  description: string;
  date: string;
}

export interface SocialLinks {
  linkedin?: string;
  github?: string;
  portfolio?: string;
  twitter?: string;
  instagram?: string;
  facebook?: string;
  behance?: string;
  dribbble?: string;
}

export interface ThemePreferences {
  primaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
  fontFamily?: string;
  layoutStyle?: 'default' | 'minimal' | 'creative' | 'professional';
}

export interface CreateEmployeeData {
  empId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  position: string;
  department?: string;
  shift?: string | null;
  bio?: string;
  profileImage?: string;
  galleryImages?: string[];
  achievements?: (Omit<Achievement, 'date'> & { date?: string })[];
  skills?: string[];
  socialLinks?: SocialLinks;
  themePreferences?: ThemePreferences;
  birthday?: string;
  joinDate?: string;
  status?: 'active' | 'inactive' | 'former';
  password?: string;

  // New fields
  businessRole?: string;
  canWorkFromHome?: boolean;
  isWFH?: boolean;
  phoneNumber?: string;
  designation?: string;
  location?: string;
  employeeId?: string;
  bankName?: string;
  bankAccount?: string;
  pan?: string;
  digitalSignature?: string | null;
  fatherName?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | '';

  aadharNumber?: string;
  dateOfJoining?: string;
  confirmationDate?: string;
  resignationDate?: string;
  branch?: string;
  category?: string;
  scale?: string;
  payMode?: 'TRANSFER' | 'CASH' | 'CHEQUE' | '';
  correspondenceAddress?: string;
  permanentAddress?: string;
  workLocation?: string;
  companyAddress?: string;
  pfAccount?: string;
  esiAccount?: string;
  uan?: string;
  weeklyOff?: string;
  daysOff?: number;
  paidHolidays?: number;
  unpaidHolidays?: number;
  absentDays?: number;
  compensableDays?: number;
  paidLeaves?: number;
  basicSalary?: number;
  educationalDocuments?: EducationalDocument[];
  professionalDocuments?: EducationalDocument[];
  personalDocuments?: EducationalDocument[];
}

