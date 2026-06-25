/**
 * Central field validation rules for the MS Tracker frontend.
 * Used by ValidatedField component and useFieldValidation hook.
 */

export interface FieldRule {
  max?: number;
  min?: number;
  /** Regex the full trimmed value must satisfy (when non-empty) */
  pattern?: RegExp;
  /** Example / format hint shown below the field when empty or focused */
  hint?: string;
  /** Custom error message when pattern fails */
  patternError?: string;
  /** If true, empty string is always valid (no min-length enforced) */
  optional?: boolean;
}

export const FIELD_RULES: Record<string, FieldRule> = {
  // ── Name fields ────────────────────────────────────────────────
  firstName: {
    max: 50,
    pattern: /^[a-zA-Z\s'.-]+$/,
    hint: 'Letters only',
    patternError: 'Only letters, spaces, hyphens and apostrophes allowed',
    optional: true,
  },
  lastName: {
    max: 50,
    pattern: /^[a-zA-Z\s'.-]+$/,
    hint: 'Letters only',
    patternError: 'Only letters, spaces, hyphens and apostrophes allowed',
    optional: true,
  },
  fatherName: {
    max: 60,
    pattern: /^[a-zA-Z\s'.-]+$/,
    hint: 'Letters only',
    patternError: 'Only letters, spaces, hyphens and apostrophes allowed',
    optional: true,
  },
  name: {
    max: 100,
    pattern: /^[a-zA-Z\s'.-]+$/,
    patternError: 'Only letters and spaces allowed',
    optional: true,
  },

  // ── Contact ────────────────────────────────────────────────────
  phone: {
    max: 15,
    min: 10,
    pattern: /^[0-9+\-()\s]{10,15}$/,
    hint: '+91 98765 43210',
    patternError: 'Enter a valid phone number (10–15 digits)',
    optional: true,
  },
  phoneNumber: {
    max: 15,
    min: 10,
    pattern: /^[0-9+\-()\s]{10,15}$/,
    hint: '+91 98765 43210',
    patternError: 'Enter a valid phone number (10–15 digits)',
    optional: true,
  },
  email: {
    max: 100,
    pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    hint: 'user@example.com',
    patternError: 'Enter a valid email address',
  },

  // ── Bio / text ─────────────────────────────────────────────────
  bio: {
    max: 500,
    optional: true,
  },
  skills: {
    max: 300,
    hint: 'React, Node.js, Design…',
    optional: true,
  },
  location: {
    max: 100,
    optional: true,
  },
  correspondenceAddress: {
    max: 300,
    optional: true,
  },
  permanentAddress: {
    max: 300,
    optional: true,
  },
  bankName: {
    max: 80,
    optional: true,
  },

  // ── ID documents ───────────────────────────────────────────────
  aadharNumber: {
    max: 12,
    min: 12,
    pattern: /^\d{12}$/,
    hint: '12-digit Aadhar number',
    patternError: 'Aadhar must be exactly 12 digits',
    optional: true,
  },
  pan: {
    max: 10,
    min: 10,
    pattern: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/,
    hint: 'ABCDE1234F',
    patternError: 'Invalid PAN format (e.g. ABCDE1234F)',
    optional: true,
  },

  // ── Banking ────────────────────────────────────────────────────
  bankAccount: {
    max: 18,
    min: 9,
    pattern: /^\d{9,18}$/,
    hint: '9–18 digit account number',
    patternError: 'Bank account must be 9–18 digits',
    optional: true,
  },
  ifscCode: {
    max: 11,
    min: 11,
    pattern: /^[A-Z]{4}0[A-Z0-9]{6}$/,
    hint: 'SBIN0001234',
    patternError: 'Invalid IFSC code format (e.g. SBIN0001234)',
    optional: true,
  },

  // ── Statutory ─────────────────────────────────────────────────
  uan: {
    max: 12,
    min: 12,
    pattern: /^\d{12}$/,
    hint: '12-digit UAN',
    patternError: 'UAN must be exactly 12 digits',
    optional: true,
  },
  pfAccount: {
    max: 22,
    hint: 'e.g. DLCPM0012345000123456',
    optional: true,
  },
  esiAccount: {
    max: 17,
    pattern: /^\d{17}$/,
    hint: '17-digit ESI number',
    patternError: 'ESI account must be exactly 17 digits',
    optional: true,
  },

  // ── Profile images / URLs ──────────────────────────────────────
  profileImage: {
    max: 500,
    pattern: /^https?:\/\/.+/,
    hint: 'https://example.com/avatar.jpg',
    patternError: 'Must be a valid URL starting with http:// or https://',
    optional: true,
  },
  coverImage: {
    max: 500,
    pattern: /^https?:\/\/.+/,
    hint: 'https://example.com/cover.jpg',
    patternError: 'Must be a valid URL starting with http:// or https://',
    optional: true,
  },

  // ── Social links ───────────────────────────────────────────────
  'social.github': {
    max: 200,
    pattern: /^https?:\/\/.+/,
    hint: 'https://github.com/username',
    patternError: 'Must be a valid URL',
    optional: true,
  },
  'social.linkedin': {
    max: 200,
    pattern: /^https?:\/\/.+/,
    hint: 'https://linkedin.com/in/username',
    patternError: 'Must be a valid URL',
    optional: true,
  },
  'social.twitter': {
    max: 200,
    pattern: /^https?:\/\/.+/,
    hint: 'https://twitter.com/username',
    patternError: 'Must be a valid URL',
    optional: true,
  },
  'social.instagram': {
    max: 200,
    pattern: /^https?:\/\/.+/,
    hint: 'https://instagram.com/username',
    patternError: 'Must be a valid URL',
    optional: true,
  },
  'social.facebook': {
    max: 200,
    pattern: /^https?:\/\/.+/,
    hint: 'https://facebook.com/username',
    patternError: 'Must be a valid URL',
    optional: true,
  },

  // ── Admin / EmployeeForm fields ────────────────────────────────
  position: { max: 100, optional: true },
  department: { max: 80, optional: true },
  empId: { max: 20, optional: true },
  designation: { max: 100, optional: true },
  branch: { max: 80, optional: true },
  category: { max: 80, optional: true },
  scale: { max: 50, optional: true },
  workLocation: { max: 100, optional: true },
  companyAddress: { max: 300, optional: true },
  weeklyOff: { max: 50, optional: true },
  password: {
    max: 100,
    min: 6,
    hint: 'At least 6 characters',
    patternError: 'Password must be at least 6 characters',
    optional: true,
  },
};

/** Validate a single value against its field rule. Returns an error string or null. */
export function validateField(fieldName: string, value: string): string | null {
  const rule = FIELD_RULES[fieldName];
  if (!rule) return null;

  const trimmed = value.trim();

  // Empty & optional → always valid
  if (!trimmed && rule.optional) return null;

  // Empty & required
  if (!trimmed && !rule.optional) return `${fieldName} is required`;

  // Min length
  if (rule.min && trimmed.length < rule.min) {
    return rule.patternError || `Must be at least ${rule.min} characters`;
  }

  // Max (hard blocked in UI, but double-check here)
  if (rule.max && trimmed.length > rule.max) {
    return `Must be at most ${rule.max} characters`;
  }

  // Pattern
  if (rule.pattern && !rule.pattern.test(trimmed)) {
    return rule.patternError || 'Invalid format';
  }

  return null;
}
