import { type InputHTMLAttributes, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, icon, type = 'text', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col space-y-1.5">
        {label && (
          <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider pl-1">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <div className="absolute left-4 text-text-muted select-none pointer-events-none">
              {icon}
            </div>
          )}
          <input
            ref={ref}
            type={type}
            className={`w-full bg-[#0E0E0E] text-white placeholder-text-muted text-sm rounded-xl border border-border px-4 py-3.5 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all duration-300 ${
              icon ? 'pl-11' : ''
            } ${
              error ? 'border-red-500/70 focus:border-red-500 focus:ring-red-500/30' : ''
            } ${className}`}
            {...props}
          />
        </div>
        {error && (
          <span className="text-xs text-red-400 font-medium pl-1 animate-slide-up">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
export default Input;
