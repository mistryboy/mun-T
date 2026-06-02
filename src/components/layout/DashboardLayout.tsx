import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MessageSquare, Lock, User, LogOut, Flame } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const navItems = [
    {
      label: 'Chats',
      path: '/chats',
      icon: MessageSquare,
    },
    {
      label: 'Vault',
      path: '/vault',
      icon: Lock,
    },
    {
      label: 'Profile',
      path: '/profile',
      icon: User,
    },
  ];

  const { logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('[MUN-T] Failed to log out:', err);
    }
  };

  const isPathActive = (path: string) => {
    if (path === '/chats') {
      return currentPath === '/chats' || currentPath.startsWith('/chats/');
    }
    return currentPath === path;
  };

  return (
    <div className="min-h-screen bg-background bg-mesh-gradient flex flex-col md:flex-row text-white">
      {/* 1. Desktop Sidebar (Hidden on mobile) */}
      <aside className="hidden md:flex md:w-64 lg:w-72 flex-col justify-between p-6 border-r border-border/60 bg-surface/40 backdrop-blur-md sticky top-0 h-screen select-none">
        <div className="flex flex-col space-y-8">
          {/* Logo Brand */}
          <Link to="/chats" className="flex items-center space-x-3 px-3 py-2">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-primary shadow-neon-purple animate-pulse-glow">
              <Flame size={22} className="text-white fill-white/10" />
            </div>
            <span className="text-2xl font-black tracking-tighter text-white">
              MUN<span className="text-primary">-T</span>
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="flex flex-col space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isPathActive(item.path);

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-4 px-4 py-3.5 rounded-xl text-sm font-semibold transition-all duration-300 group ${
                    active
                      ? 'bg-primary text-white shadow-neon-purple font-bold'
                      : 'text-text-secondary hover:text-white hover:bg-surface-hover/80'
                  }`}
                >
                  <Icon
                    size={20}
                    className={`transition-transform duration-300 group-hover:scale-110 ${
                      active ? 'text-white' : 'text-text-secondary group-hover:text-primary'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center space-x-4 px-4 py-3.5 rounded-xl text-sm font-semibold text-text-secondary hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-300 group"
        >
          <LogOut
            size={20}
            className="text-text-secondary group-hover:text-red-400 transition-transform duration-300 group-hover:-translate-x-1"
          />
          <span>Logout</span>
        </button>
      </aside>

      {/* 2. Mobile Header (Hidden on desktop) */}
      <header className="md:hidden flex items-center justify-between px-5 py-4 border-b border-border/60 bg-surface/75 backdrop-blur-md sticky top-0 z-40 select-none">
        <Link to="/chats" className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-neon-purple">
            <Flame size={16} className="text-white fill-white/10" />
          </div>
          <span className="text-lg font-black tracking-tighter text-white">
            MUN<span className="text-primary">-T</span>
          </span>
        </Link>
        <button
          onClick={handleLogout}
          className="p-2 rounded-full hover:bg-surface-hover text-text-secondary hover:text-red-400 transition-colors"
          aria-label="Logout"
        >
          <LogOut size={18} />
        </button>
      </header>

      {/* 3. Main Content Wrapper */}
      <main className="flex-1 flex flex-col min-h-[calc(100vh-65px)] md:min-h-screen overflow-x-hidden pb-16 md:pb-0">
        <div className="flex-1 flex flex-col max-w-7xl w-full mx-auto md:p-6 lg:p-8">
          {children}
        </div>
      </main>

      {/* 4. Mobile Bottom Navigation (Hidden on desktop) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-around items-center h-16 bg-surface/90 backdrop-blur-lg border-t border-border/60 px-2 py-1 select-none">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isPathActive(item.path);

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full rounded-xl transition-all duration-300 ${
                active ? 'text-primary' : 'text-text-secondary'
              }`}
            >
              <div
                className={`flex items-center justify-center p-2 rounded-full transition-all duration-300 ${
                  active ? 'bg-primary/10 scale-105' : 'hover:bg-surface-hover/55'
                }`}
              >
                <Icon
                  size={22}
                  className={`transition-all duration-300 ${
                    active ? 'text-primary' : 'text-text-secondary'
                  }`}
                />
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default DashboardLayout;
