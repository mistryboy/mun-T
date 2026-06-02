// src/components/RouteGuard/PublicRoute.tsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * PublicRoute ensures that authenticated users cannot access guest-only routes like /login or /register.
 * If authenticated, it redirects them to /chats.
 */
const PublicRoute: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  return user ? <Navigate to="/chats" replace /> : <Outlet />;
};

export default PublicRoute;
