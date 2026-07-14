import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { currentUser, userRole, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return null; // AuthContext handles global full-screen spinner
  }

  if (!currentUser) {
    // Redirect to login but save the current path they tried to access
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If user doesn't have any role assigned
  if (!userRole) {
    if (location.pathname === '/unauthorized') {
      return children;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  // If allowedRoles is defined, verify if the user's role is permitted
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
