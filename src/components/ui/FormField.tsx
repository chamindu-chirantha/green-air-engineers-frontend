import {
  useState,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface BaseFieldProps {
  id: string;
  label: string;
  helperText?: string;
  error?: string;
  required?: boolean;
}

const baseInputStyles =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm text-[#123F70] placeholder:text-slate-400 transition-colors focus:border-[#087DB5] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500';

function FieldWrapper({
  id,
  label,
  helperText,
  error,
  required,
  children,
}: BaseFieldProps & { children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-brand-navy">
        {label}
        {required && (
          <span className="ml-1 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-red-600" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-slate-500">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

type InputFieldProps = BaseFieldProps & InputHTMLAttributes<HTMLInputElement>;

export function InputField({
  id,
  label,
  helperText,
  error,
  required,
  type,
  className = '',
  ...props
}: InputFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPasswordField = type === 'password';
  const resolvedType = isPasswordField && showPassword ? 'text' : type;

  return (
    <FieldWrapper
      id={id}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <div className="relative">
        <input
          id={id}
          type={resolvedType}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
          className={`${baseInputStyles} ${
            error ? 'border-red-500' : 'border-slate-300'
          } ${isPasswordField ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {isPasswordField && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-brand-blue cursor-pointer"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </FieldWrapper>
  );
}

interface SelectOption {
  value: string;
  label: string;
}

type SelectFieldProps = BaseFieldProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: SelectOption[];
  };

export function SelectField({
  id,
  label,
  helperText,
  error,
  required,
  options,
  className = '',
  ...props
}: SelectFieldProps) {
  return (
    <FieldWrapper
      id={id}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <select
        id={id}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
        className={`${baseInputStyles} ${
          error ? 'border-red-500' : 'border-slate-300'
        } ${className}`}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </FieldWrapper>
  );
}

type TextAreaFieldProps = BaseFieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>;

export function TextAreaField({
  id,
  label,
  helperText,
  error,
  required,
  className = '',
  rows = 3,
  ...props
}: TextAreaFieldProps) {
  return (
    <FieldWrapper
      id={id}
      label={label}
      helperText={helperText}
      error={error}
      required={required}
    >
      <textarea
        id={id}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : helperText ? `${id}-helper` : undefined}
        className={`${baseInputStyles} ${
          error ? 'border-red-500' : 'border-slate-300'
        } ${className}`}
        {...props}
      />
    </FieldWrapper>
  );
}
