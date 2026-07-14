import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, LogOut } from 'lucide-react';

export default function Unauthorized() {
  const { logout, currentUser, userRole } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const validRoles = ['admin', 'sales', 'office', 'factory'];
    if (userRole && validRoles.includes(userRole)) {
      navigate(`/${userRole}`, { replace: true });
    }
  }, [userRole, navigate]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'var(--bg-primary)',
      padding: '1.5rem'
    }}>
      <div className="card p-8 animate-fade-in" style={{
        width: '100%',
        maxWidth: '460px',
        textAlign: 'center',
        backgroundColor: 'var(--bg-secondary)',
        boxShadow: 'var(--shadow-xl)',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '56px',
          height: '56px',
          borderRadius: '50%',
          backgroundColor: 'var(--color-warning-light)',
          color: 'var(--color-warning)',
          marginBottom: '1.5rem'
        }}>
          <ShieldAlert size={32} />
        </div>

        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.75rem' }}>Role Assignment Pending</h2>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1.5rem' }}>
          Your account (<strong>{currentUser?.email}</strong>) is authenticated, but you do not currently have an active role assigned (current status: <em>{userRole || 'unassigned'}</em>).
        </p>

        <div className="p-3 mb-6" style={{
          backgroundColor: 'var(--bg-tertiary)',
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.8rem',
          textAlign: 'left',
          color: 'var(--text-secondary)'
        }}>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>How to resolve:</div>
          Please contact your administrator to assign your account a role (Sales, Office, or Factory). Once assigned, sign in again to access the corresponding panel.
        </div>

        <button 
          onClick={logout} 
          className="btn btn-secondary"
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
        >
          <LogOut size={16} />
          Sign Out of Account
        </button>
      </div>
    </div>
  );
}
