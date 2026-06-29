'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showPasswordToggle?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  className = '',
  id,
  type,
  showPasswordToggle = false,
  ...props
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword && showPassword ? 'text' : type;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3"
        >
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type={inputType}
          suppressHydrationWarning
          className={`
            w-full px-4 py-3 border rounded-2xl
            focus:outline-none focus:ring-2 focus:ring-primary/50
            bg-background/50 text-foreground
            placeholder:text-muted-foreground/50
            transition-all duration-200
            ${error ? 'border-destructive focus:ring-destructive/50' : 'border-border/50'}
            ${isPassword && showPasswordToggle ? 'pr-12' : ''}
            ${className}
          `}
          {...props}
        />
        {isPassword && showPasswordToggle && (
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff size={20} className="text-muted-foreground" />
            ) : (
              <Eye size={20} className="text-muted-foreground" />
            )}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-2 text-sm text-destructive">{error}</p>
      )}
      {helperText && !error && (
        <p className="mt-2 text-sm text-muted-foreground">{helperText}</p>
      )}
    </div>
  );
};

