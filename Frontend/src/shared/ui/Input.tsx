import React, { useState, useId } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      isPassword = false,
      showPasswordLabel = 'Show password',
      hidePasswordLabel = 'Hide password',
      type = 'text',
      className = '',
      id,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const generatedId = useId();
    const inputId = id || (label ? `${label.toLowerCase().replace(/\s+/g, '-')}-${generatedId}` : generatedId);
    const messageId = error || helperText ? `${inputId}-msg` : undefined;

    const actualType = isPassword ? (showPassword ? 'text' : 'password') : type;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-semibold text-text-primary mb-1.5">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute start-3.5 text-text-secondary pointer-events-none flex items-center">
              {leftIcon}
            </div>
          )}
          <input
            id={inputId}
            ref={ref}
            type={actualType}
            aria-invalid={Boolean(error)}
            aria-describedby={messageId}
            className={`w-full px-3.5 py-2.5 rounded-[10px] border bg-surface text-text-primary text-sm transition-colors duration-150
              placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary/20
              ${leftIcon ? 'ps-10' : ''}
              ${rightIcon || isPassword ? 'pe-10' : ''}
              ${error ? 'border-error focus:border-error focus:ring-error/20' : 'border-line focus:border-primary'}
              ${className}`}
            {...props}
          />
          {isPassword ? (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute end-3 text-text-secondary hover:text-text-primary rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={showPassword ? hidePasswordLabel : showPasswordLabel}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          ) : (
            rightIcon && <div className="absolute end-3.5 text-text-secondary flex items-center">{rightIcon}</div>
          )}
        </div>
        {error ? (
          <p id={messageId} role="alert" className="mt-1 text-xs text-error font-medium">{error}</p>
        ) : helperText ? (
          <p id={messageId} className="mt-1 text-xs text-text-secondary">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
