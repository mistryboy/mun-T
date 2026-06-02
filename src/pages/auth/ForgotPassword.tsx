import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Flame, ArrowLeft, Send } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

export const ForgotPassword: React.FC = () => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email address is required');
      return;
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setError(undefined);
    setIsLoading(true);

    try {
      await resetPassword(email);
      setIsLoading(false);
      setIsSent(true);
    } catch (err: any) {
      setIsLoading(false);
      const code = err?.code || '';
      let message = err?.message || 'Password reset failed. Please try again.';
      if (code === 'auth/user-not-found') {
        message = 'No account exists with this email address.';
      } else if (code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      }
      setError(message);
    }
  };

  return (
    <div className="min-h-screen bg-background bg-mesh-gradient flex items-center justify-center p-4">
      <div className="absolute top-1/3 left-1/3 w-80 h-80 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-neon-purple relative z-10 animate-scale-in">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center shadow-neon-purple mb-3 animate-pulse-glow">
            <Flame size={26} className="text-white fill-white/10" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-1">
            Recover Access
          </h1>
          <p className="text-xs text-text-secondary">
            Reset password secure dispatch
          </p>
        </div>

        {!isSent ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <p className="text-xs text-text-secondary leading-relaxed text-center px-2">
              Enter your registered email address and we will dispatch a digital recovery key to secure your access.
            </p>

            <Input
              type="email"
              label="Email Address"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
              error={error}
              icon={<Mail size={16} />}
            />

            <Button type="submit" className="w-full py-3.5 text-sm" isLoading={isLoading}>
              <span>Dispatch Reset Key</span>
              <Send size={14} className="ml-2" />
            </Button>
          </form>
        ) : (
          <div className="text-center space-y-6 animate-fade-in">
            <div className="w-16 h-16 bg-primary/10 border border-primary/30 rounded-full flex items-center justify-center mx-auto shadow-neon-purple">
              <Send size={24} className="text-primary animate-pulse" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-white">Reset Key Dispatched</h2>
              <p className="text-xs text-text-secondary leading-relaxed px-4">
                We have successfully transmitted recovery credentials to <strong className="text-white font-semibold">{email}</strong>. Check your inbox and spam folders.
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full py-3 text-xs"
              onClick={() => setIsSent(false)}
            >
              Resend Access Key
            </Button>
          </div>
        )}

        {/* Back to Login Redirect */}
        <div className="text-center mt-6 pt-5 border-t border-border/40">
          <Link
            to="/login"
            className="inline-flex items-center text-xs text-text-secondary hover:text-white font-bold transition-all group"
          >
            <ArrowLeft size={12} className="mr-1.5 transition-transform duration-300 group-hover:-translate-x-1" />
            <span>Return to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
