import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Flame, ArrowRight } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { email?: string; password?: string } = {};

    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      await login(email, password);
      navigate('/chats');
    } catch (err: any) {
      setIsLoading(false);
      const code = err?.code || '';
      let message = err?.message || 'Login failed. Please try again.';
      
      if (code === 'auth/network-request-failed' || err?.message?.includes('network-request-failed')) {
        message = 'Network connection failed. Please check your internet connection and try again.';
      } else if (code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password') {
        message = 'Invalid email address or password.';
      } else if (code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (code === 'auth/too-many-requests') {
        message = 'Too many failed login attempts. Access temporarily blocked. Please try again later.';
      }
      
      setErrors({ email: message });
    }
  };

  return (
    <div className="min-h-screen bg-background bg-mesh-gradient flex items-center justify-center p-4">
      {/* Glow Effect Element */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-neon-purple relative z-10 animate-scale-in">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 bg-primary rounded-2xl flex items-center justify-center shadow-neon-purple mb-4 animate-pulse-glow">
            <Flame size={32} className="text-white fill-white/10" />
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white mb-1">
            MUN<span className="text-primary">-T</span>
          </h1>
          <p className="text-sm text-text-secondary">
            Secure vault & messaging for VIPs
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            type="email"
            label="Email Address"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
            }}
            error={errors.email}
            icon={<Mail size={16} />}
          />

          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <label className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-primary hover:text-secondary font-medium transition-colors"
              >
                Forgot Password?
              </Link>
            </div>
            <Input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              error={errors.password}
              icon={<Lock size={16} />}
            />
          </div>

          <Button type="submit" className="w-full py-4 text-base mt-2" isLoading={isLoading}>
            <span>Access Portal</span>
            <ArrowRight size={16} className="ml-2" />
          </Button>
        </form>

        {/* Register Redirect */}
        <div className="text-center mt-8 pt-6 border-t border-border/40">
          <p className="text-sm text-text-secondary">
            New to MUN-T?{' '}
            <Link
              to="/register"
              className="text-primary hover:text-secondary font-bold hover:underline transition-all"
            >
              Request Access
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
