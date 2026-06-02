// src/components/RouteGuard/PrivateRoute.tsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

/**
 * PrivateRoute ensures that only authenticated users can access the wrapped routes.
 * While the authentication state is loading, it renders nothing (or a loading UI).
 */
const PrivateRoute: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    // Could replace with a spinner component for better UX
    return null;
  }

  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default PrivateRoute;
