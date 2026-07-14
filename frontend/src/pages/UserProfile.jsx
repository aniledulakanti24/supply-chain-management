import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { User, Shield, Calendar, Edit3, Save, CheckCircle } from 'lucide-react';

export default function UserProfile() {
  const { currentUser, userRole, userData } = useAuth();
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (userData?.displayName) {
      setDisplayName(userData.displayName);
    } else if (currentUser?.email) {
      setDisplayName(currentUser.email.split('@')[0]);
    }
  }, [userData, currentUser]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!displayName) return;

    setSubmitting(true);
    setSuccessMsg('');

    try {
      await api.updateUserProfile(currentUser.uid, displayName.trim());
      setSuccessMsg('Display name updated successfully! (Please refresh to see changes in header)');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error("Profile update failed:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: '600px', margin: '0 auto' }}>
      {/* Title */}
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Account Profile</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Inspect user parameters and edit account visual tags.
        </p>
      </div>

      {successMsg && (
        <div className="flex align-center gap-3 p-3" style={{ backgroundColor: 'var(--color-success-light)', border: '1px solid var(--color-success)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', fontSize: '0.95rem' }}>
          <CheckCircle size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Profile Details Card */}
      <div className="card p-6 flex flex-col gap-6">
        <div className="flex align-center gap-4 pb-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-primary-light)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.5rem',
            fontWeight: 800
          }}>
            {currentUser?.email ? currentUser.email[0].toUpperCase() : <User size={28} />}
          </div>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{displayName}</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{currentUser?.email}</span>
          </div>
        </div>

        <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Display name</label>
            <input 
              type="text" 
              required
              className="form-control" 
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, display: 'flex', alignItem: 'center', gap: '0.25rem' }}>
                <Shield size={12} />
                Access Role
              </span>
              <div style={{ fontWeight: 700, textTransform: 'capitalize', fontSize: '0.95rem', marginTop: '2px' }}>
                {userRole || 'unassigned'}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600, display: 'flex', alignItem: 'center', gap: '0.25rem' }}>
                <Calendar size={12} />
                Created At
              </span>
              <div style={{ fontWeight: 600, fontSize: '0.95rem', marginTop: '2px' }}>
                {userData?.createdAt ? new Date(userData.createdAt).toLocaleDateString() : 'N/A'}
              </div>
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={submitting}
            style={{ alignSelf: 'flex-start', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Save size={16} />
            {submitting ? 'Updating...' : 'Save Profile Name'}
          </button>
        </form>
      </div>
    </div>
  );
}
