import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingOverlayProps {
  message?: string;
  className?: string;
}

export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  message = 'Initializing Secure Transmission Channel...',
  className = '',
}) => {
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md transition-all duration-300 ${className}`}
    >
      <div className="relative flex flex-col items-center space-y-6 p-8 rounded-2xl border border-border bg-[#0C0C0E]/90 shadow-neon-purple max-w-sm mx-auto text-center">
        {/* Glow behind loader */}
        <div className="absolute inset-0 bg-primary/5 rounded-2xl blur-xl -z-10" />

        {/* Animated Loader Circle */}
        <div className="relative">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
          <div className="absolute inset-0 rounded-full border border-primary/20 scale-150 animate-ping opacity-25" />
        </div>

        {/* Informative text */}
        <div className="space-y-2">
          <h4 className="text-white font-bold text-sm tracking-wider uppercase">
            MUN-T Encrypted System
          </h4>
          <p className="text-text-secondary text-[11px] font-mono leading-relaxed select-none">
            {message}
          </p>
        </div>

        {/* Subtle sub-text */}
        <div className="text-[9px] text-text-muted font-mono uppercase tracking-widest">
          Diffie-Hellman Key Node Active
        </div>
      </div>
    </div>
  );
};

export default LoadingOverlay;
