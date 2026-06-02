import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, UserCheck, Flame, ArrowRight } from 'lucide-react';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    fullName?: string;
    username?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};

    if (!fullName.trim()) {
      newErrors.fullName = 'Full Name is required';
    }

    if (!username.trim()) {
      newErrors.username = 'Username is required';
    } else if (username.length < 3) {
      newErrors.username = 'Username must be at least 3 characters';
    }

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

    if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    setIsLoading(true);
    try {
      await register(email, username, password);
      navigate('/chats');
    } catch (err: any) {
      setIsLoading(false);
      const code = err?.code || '';
      let message = err?.message || 'Registration failed. Please try again.';
      if (code === 'auth/network-request-failed' || err?.message?.includes('network-request-failed')) {
        message = 'Network connection failed. Please check your internet connection and try again.';
      } else if (code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Try logging in instead.';
      } else if (code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else if (code === 'auth/weak-password') {
        message = 'Password is too weak. Use at least 6 characters.';
      }
      setErrors({ email: message });
    }
  };

  return (
    <div className="min-h-screen bg-background bg-mesh-gradient flex items-center justify-center p-4">
      {/* Glow Effect Element */}
      <div className="absolute bottom-1/4 right-1/2 translate-x-1/2 translate-y-1/2 w-80 h-80 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md glass-panel p-8 rounded-2xl shadow-neon-purple relative z-10 animate-scale-in">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 bg-primary rounded-2xl flex items-center justify-center shadow-neon-purple mb-3 animate-pulse-glow">
            <Flame size={26} className="text-white fill-white/10" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-1">
            Create Account
          </h1>
          <p className="text-xs text-text-secondary">
            Join the premium MUN-T network
          </p>
        </div>

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="text"
            label="Full Name"
            placeholder="John Doe"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
            }}
            error={errors.fullName}
            icon={<User size={16} />}
          />

          <Input
            type="text"
            label="Username"
            placeholder="johndoe"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
            }}
            error={errors.username}
            icon={<UserCheck size={16} />}
          />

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

          <Input
            type="password"
            label="Password"
            placeholder="Create password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
            }}
            error={errors.password}
            icon={<Lock size={16} />}
          />

          <Input
            type="password"
            label="Confirm Password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
            }}
            error={errors.confirmPassword}
            icon={<Lock size={16} />}
          />

          <Button type="submit" className="w-full py-3.5 text-sm mt-4" isLoading={isLoading}>
            <span>Request Account</span>
            <ArrowRight size={14} className="ml-2" />
          </Button>
        </form>

        {/* Login Redirect */}
        <div className="text-center mt-6 pt-5 border-t border-border/40">
          <p className="text-xs text-text-secondary">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary hover:text-secondary font-bold hover:underline transition-all"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
