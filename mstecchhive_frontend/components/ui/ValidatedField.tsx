'use client';

import React, { useState, useId, useRef } from 'react';
import { Eye, EyeOff, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { FIELD_RULES, validateField } from '@/lib/validation/fieldRules';

// ─── Types ────────────────────────────────────────────────────────────────────

interface BaseProps {
  /** Field key used to look up validation rules in FIELD_RULES */
  fieldName?: string;
  label?: string;
  /** Explicit error overrides automatic validation */
  error?: string;
  helperText?: string;
  /** Hide character counter even when a max is defined */
  hideCounter?: boolean;
  /** Additional CSS class for the wrapper div */
  wrapperClassName?: string;
}

interface InputProps extends BaseProps, Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  as?: 'input';
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

interface TextareaProps extends BaseProps, Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  as: 'textarea';
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

interface SelectProps extends BaseProps, Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange'> {
  as: 'select';
  children: React.ReactNode;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
}

type ValidatedFieldProps = InputProps | TextareaProps | SelectProps;

// ─── Component ────────────────────────────────────────────────────────────────

export const ValidatedField: React.FC<ValidatedFieldProps> = (allProps) => {
  const {
    fieldName,
    label,
    error: externalError,
    helperText,
    hideCounter = false,
    wrapperClassName = '',
    as = 'input',
    className = '',
    ...rest
  } = allProps;

  const generatedId = useId();
  const inputId = (rest as any).id || generatedId;
  const [touched, setTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Resolve rules for this field
  const rule = fieldName ? FIELD_RULES[fieldName] : undefined;
  const effectiveMax = (rest as any).maxLength ?? rule?.max;
  const hint = rule?.hint;

  // Current value for validation + counter
  const rawValue = (rest as any).value ?? '';
  const strValue = typeof rawValue === 'string' ? rawValue : String(rawValue ?? '');
  const charCount = strValue.length;

  // Inline validation
  const inlineError =
    touched && fieldName && strValue !== undefined
      ? validateField(fieldName, strValue)
      : null;

  const displayError = externalError ?? inlineError ?? null;
  const isValid = touched && !displayError && strValue.length > 0;
  const isInvalid = touched && !!displayError;

  // Border colour
  const borderClass = isInvalid
    ? 'border-red-500 focus:ring-red-500/30'
    : isValid
    ? 'border-green-500 focus:ring-green-500/30'
    : 'border-border focus:ring-primary/30';

  const baseInputClass = `
    w-full px-4 py-2.5 bg-background border rounded-xl
    focus:outline-none focus:ring-2 transition-all duration-200
    text-foreground placeholder:text-muted-foreground/50 text-sm
    ${borderClass}
    ${className}
  `;

  const handleBlur = () => setTouched(true);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTouched(true);
    (rest as InputProps).onChange?.(e);
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTouched(true);
    (rest as TextareaProps).onChange?.(e);
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setTouched(true);
    (rest as SelectProps).onChange?.(e);
  };

  // Password toggle
  const isPasswordField = (rest as InputProps).type === 'password';
  const effectiveType = isPasswordField && showPassword ? 'text' : (rest as InputProps).type;

  return (
    <div className={`w-full ${wrapperClassName}`}>
      {/* Label */}
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5"
        >
          {label}
        </label>
      )}

      {/* Input wrapper */}
      <div className="relative">
        {as === 'select' ? (
          <select
            id={inputId}
            className={`${baseInputClass} pr-8`}
            onBlur={handleBlur}
            onChange={handleSelectChange}
            {...(rest as Omit<SelectProps, 'as' | 'fieldName' | 'label' | 'error' | 'helperText' | 'hideCounter' | 'wrapperClassName'>)}
          >
            {(rest as SelectProps).children}
          </select>
        ) : as === 'textarea' ? (
          <textarea
            id={inputId}
            maxLength={effectiveMax}
            className={`${baseInputClass} resize-none`}
            onBlur={handleBlur}
            onChange={handleTextareaChange}
            {...(rest as Omit<TextareaProps, 'as' | 'fieldName' | 'label' | 'error' | 'helperText' | 'hideCounter' | 'wrapperClassName'>)}
          />
        ) : (
          <input
            id={inputId}
            maxLength={effectiveMax}
            type={effectiveType}
            className={`${baseInputClass} ${isPasswordField ? 'pr-10' : ''}`}
            onBlur={handleBlur}
            onChange={handleInputChange}
            {...(rest as Omit<InputProps, 'as' | 'fieldName' | 'label' | 'error' | 'helperText' | 'hideCounter' | 'wrapperClassName'>)}
          />
        )}

        {/* Password toggle icon */}
        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((p) => !p)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}

        {/* Status icon (non-password fields) */}
        {!isPasswordField && as !== 'select' && touched && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            {isInvalid ? (
              <AlertCircle size={15} className="text-red-500" />
            ) : isValid ? (
              <CheckCircle2 size={15} className="text-green-500" />
            ) : null}
          </span>
        )}
      </div>

      {/* Bottom row: error / hint on left, counter on right */}
      <div className="flex items-start justify-between mt-1 gap-2 min-h-[1.1rem]">
        <div className="flex-1">
          {displayError ? (
            <p className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle size={11} className="shrink-0 mt-px" />
              {displayError}
            </p>
          ) : hint && (!touched || strValue.length === 0) ? (
            <p className="text-xs text-muted-foreground/70 flex items-center gap-1">
              <Info size={11} className="shrink-0 mt-px" />
              {hint}
            </p>
          ) : helperText ? (
            <p className="text-xs text-muted-foreground">{helperText}</p>
          ) : null}
        </div>

        {/* Character counter */}
        {!hideCounter && effectiveMax && as !== 'select' && (
          <p
            className={`text-xs tabular-nums shrink-0 ${
              charCount >= effectiveMax
                ? 'text-red-500 font-semibold'
                : charCount >= effectiveMax * 0.85
                ? 'text-amber-500'
                : 'text-muted-foreground/60'
            }`}
          >
            {charCount}/{effectiveMax}
          </p>
        )}
      </div>
    </div>
  );
};

export default ValidatedField;
