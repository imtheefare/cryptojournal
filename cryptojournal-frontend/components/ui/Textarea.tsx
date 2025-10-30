import React, { forwardRef, useId } from 'react';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(({
  label,
  error,
  helperText,
  containerClassName = '',
  className = '',
  id,
  rows = 4,
  ...props
}, ref) => {
  const generatedId = useId();
  const textareaId = id || generatedId;
  
  const textareaClasses = [
    'glass backdrop-blur-sm border border-glass-border rounded-md px-4 py-3',
    'text-text-primary placeholder:text-text-tertiary',
    'focus:border-primary focus:ring-2 focus:ring-primary/20',
    'transition-all duration-200 resize-vertical',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    error ? 'border-error focus:border-error focus:ring-error/20' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div className={containerClassName}>
      {label && (
        <label 
          htmlFor={textareaId}
          className="block text-sm font-medium text-text-primary mb-2"
        >
          {label}
        </label>
      )}
      
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        className={textareaClasses}
        {...props}
      />
      
      {error && (
        <p className="mt-1 text-sm text-error">{error}</p>
      )}
      
      {helperText && !error && (
        <p className="mt-1 text-sm text-text-secondary">{helperText}</p>
      )}
    </div>
  );
});

Textarea.displayName = 'Textarea';
