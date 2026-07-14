import React, { createContext, useContext, useState, useEffect } from 'react';
import api, { getAuthToken, clearAuth } from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize session and verify token on startup
  useEffect(() => {
    async function initAuth() {
      const token = getAuthToken();
      if (token) {
        try {
          const res = await api.verifyToken();
          if (res.valid && res.user) {
            setCurrentUser({
              uid: res.user.id,
              email: res.user.email,
              displayName: res.user.displayName
            });
            setUserRole(res.user.role);
            setUserData({
              role: res.user.role,
              email: res.user.email,
              displayName: res.user.displayName,
              id: res.user.id
            });
          } else {
            handleLogoutClean();
          }
        } catch (err) {
          console.error("Token verification failed on startup:", err.message);
          handleLogoutClean();
        }
      }
      setLoading(false);
    }

    initAuth();

    // Listen for automatic token expirations from api.js request interceptor
    const handleAuthExpired = () => {
      handleLogoutClean();
      alert("Session expired. Please sign in again.");
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  const handleLogoutClean = () => {
    clearAuth();
    setCurrentUser(null);
    setUserRole(null);
    setUserData(null);
  };

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.login(email.trim(), password);
      setCurrentUser({
        uid: data.user.id,
        email: data.user.email,
        displayName: data.user.displayName
      });
      setUserRole(data.user.role);
      setUserData({
        role: data.user.role,
        email: data.user.email,
        displayName: data.user.displayName,
        id: data.user.id
      });
      setLoading(false);
      return {
        email: data.user.email,
        displayName: data.user.displayName,
        role: data.user.role
      };
    } catch (error) {
      setLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      handleLogoutClean();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoading(false);
    }
  };

  const value = {
    currentUser,
    userRole,
    userData,
    loading,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
      {loading && (
        <div style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-primary)',
          color: 'var(--text-primary)',
          gap: '1rem'
        }}>
          <div className="spin" style={{
            width: '40px',
            height: '40px',
            border: '4px solid var(--color-primary-light)',
            borderTop: '4px solid var(--color-primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }}></div>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
          <div style={{ fontWeight: 600, fontFamily: 'var(--font-heading)' }}>Loading Application...</div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
