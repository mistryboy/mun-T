import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import DashboardLayout from './components/layout/DashboardLayout';

// Loading Fallback
import LoadingOverlay from './components/ui/LoadingOverlay';

// Guards
import PrivateRoute from './components/RouteGuard/PrivateRoute';
import PublicRoute from './components/RouteGuard/PublicRoute';

// Lazy-Loaded Pages
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const Inbox = lazy(() => import('./pages/chats/Inbox'));
const ChatRoom = lazy(() => import('./pages/chats/ChatRoom'));
const Vault = lazy(() => import('./pages/vault/Vault'));
const Profile = lazy(() => import('./pages/profile/Profile'));

export const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<LoadingOverlay />}>
      <Routes>
        {/* 1. Public Auth Routing (Guest-only) */}
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>

        {/* 2. Dashboard Secure Nested Routing (Protected) */}
        <Route element={<PrivateRoute />}>
          <Route
            path="/chats"
            element={
              <DashboardLayout>
                <Inbox />
              </DashboardLayout>
            }
          />
          <Route
            path="/chats/:chatId"
            element={
              <DashboardLayout>
                <ChatRoom />
              </DashboardLayout>
            }
          />
          <Route
            path="/vault"
            element={
              <DashboardLayout>
                <Vault />
              </DashboardLayout>
            }
          />
          <Route
            path="/profile"
            element={
              <DashboardLayout>
                <Profile />
              </DashboardLayout>
            }
          />
        </Route>

        {/* 3. Catch-all and Home Redirection */}
        <Route path="/" element={<Navigate to="/chats" replace />} />
        <Route path="*" element={<Navigate to="/chats" replace />} />
      </Routes>
    </Suspense>
  );
};

export default AppRoutes;
