import React, { forwardRef, useId } from 'react';
import { ChevronDownIcon } from '@heroicons/react/24/outline';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: Array<{ value: string | number; label: string; disabled?: boolean }>;
  placeholder?: string;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(({
  label,
  error,
  helperText,
  options,
  placeholder,
  containerClassName = '',
  className = '',
  id,
  ...props
}, ref) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  
  const selectClasses = [
    'glass backdrop-blur-sm border border-glass-border rounded-md px-4 py-3 pr-10',
    'text-text-primary bg-transparent appearance-none',
    'focus:border-primary focus:ring-2 focus:ring-primary/20',
    'transition-all duration-200',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    error ? 'border-error focus:border-error focus:ring-error/20' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClassName}>
      {label && (
        <label 
          htmlFor={selectId}
          className="block text-sm font-medium text-text-primary mb-2"
        >
          {label}
        </label>
      )}
      
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          className={selectClasses}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <ChevronDownIcon className="h-5 w-5 text-text-tertiary" />
        </div>
      </div>
      
      {error && (
        <p className="mt-1 text-sm text-error">{error}</p>
      )}
      
      {helperText && !error && (
        <p className="mt-1 text-sm text-text-secondary">{helperText}</p>
      )}
    </div>
  );
});

Select.displayName = 'Select';
