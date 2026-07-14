import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Users, UserPlus, Shield, ToggleLeft, ToggleRight, Check, AlertCircle, Terminal } from 'lucide-react';

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // New User Form State
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('sales');
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const list = await api.getUsers();
        list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setUsers(list);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching users list:", error);
        setLoading(false);
      }
    };

    fetchUsers();
    const interval = setInterval(fetchUsers, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newEmail || !newName) {
      setFormMsg({ type: 'error', text: 'All fields are required.' });
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      await api.createUser(newEmail.toLowerCase().trim(), newName.trim(), newRole);

      setNewEmail('');
      setNewName('');
      setNewRole('sales');
      setShowAddForm(false);
      setFormMsg({ type: 'success', text: 'Staff profile created successfully! Proceed with Auth registration.' });
      
      const list = await api.getUsers();
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setUsers(list);
    } catch (err) {
      console.error("Error creating user document:", err);
      setFormMsg({ type: 'error', text: err.message || 'Failed to create user record.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    const nextStatus = currentStatus === 'active' ? 'deactivated' : 'active';
    try {
      await api.updateUserStatus(userId, nextStatus);
      const list = await api.getUsers();
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setUsers(list);
    } catch (err) {
      console.error("Error toggling user status:", err);
    }
  };

  const handleChangeRole = async (userId, nextRole) => {
    try {
      await api.updateUserRole(userId, nextRole);
      const list = await api.getUsers();
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setUsers(list);
    } catch (err) {
      console.error("Error updating user role:", err);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title block */}
      <div className="flex justify-between align-center flex-wrap gap-4">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Admin Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            System-wide configurations, audit oversight, and staff accounts.
          </p>
        </div>
        <button 
          onClick={() => setShowAddForm(!showAddForm)} 
          className="btn btn-primary"
          style={{ display: 'flex', alignItem: 'center', gap: '0.5rem' }}
        >
          <UserPlus size={18} />
          {showAddForm ? 'Close panel' : 'Add Staff Profile'}
        </button>
      </div>

      {/* Info messages */}
      {formMsg.text && (
        <div className={`flex align-center gap-3 p-3`} style={{
          backgroundColor: formMsg.type === 'error' ? 'var(--color-danger-light)' : 'var(--color-success-light)',
          border: `1px solid ${formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.9rem',
          color: formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
        }}>
          {formMsg.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}
          <span>{formMsg.text}</span>
        </div>
      )}

      {/* Add Staff form */}
      {showAddForm && (
        <div className="card p-6 animate-fade-in" style={{ maxWidth: '600px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem' }}>Create Staff Profile</h3>
          <form onSubmit={handleCreateUser} className="grid grid-cols-1 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Full Name</label>
              <input 
                type="text" 
                required 
                className="form-control" 
                placeholder="John Doe"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                required 
                className="form-control" 
                placeholder="john.doe@company.com"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">System Role</label>
              <select 
                className="form-control"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                disabled={submitting}
              >
                <option value="sales">Sales (Orders Entry & Track)</option>
                <option value="office">Office (Inventory, Priority, Logistics)</option>
                <option value="factory">Factory (Queue & Production Logs)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
            </div>
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ justifySelf: 'flex-start', marginTop: '0.5rem' }}
              disabled={submitting}
            >
              {submitting ? 'Creating Profile...' : 'Save Profile'}
            </button>
          </form>
        </div>
      )}

      {/* Users table */}
      <div className="card">
        <div className="p-4" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <Users size={18} style={{ color: 'var(--color-primary)' }} />
            Active Staff Profiles
          </h3>
        </div>

        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            Retrieving staff registry...
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            No registered users. Use the form above to add a staff profile.
          </div>
        ) : (
          <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td style={{ fontWeight: 600 }}>{user.displayName}</td>
                    <td>{user.email}</td>
                    <td>
                      <select
                        value={user.role}
                        onChange={(e) => handleChangeRole(user.id, e.target.value)}
                        className="form-control"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.85rem', width: 'auto', display: 'inline-block' }}
                      >
                        <option value="sales">Sales</option>
                        <option value="office">Office</option>
                        <option value="factory">Factory</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${user.status === 'active' ? 'badge-success' : 'badge-danger'}`}>
                        {user.status}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        onClick={() => handleToggleStatus(user.id, user.status)}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        {user.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Dev helper claims box */}
      <div className="card p-6" style={{ backgroundColor: 'var(--bg-tertiary)', borderLeft: '4px solid var(--color-primary)' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItem: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Terminal size={16} />
          Development Assistant: Setting Custom Claims Locally
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          In production, custom roles claims are written via a Firebase Admin script or Cloud Function. Below is the command to run the local claim setup helper script after initializing Auth accounts:
        </p>
        <pre style={{
          padding: '0.75rem',
          background: 'var(--bg-primary)',
          borderRadius: 'var(--radius-sm)',
          fontFamily: 'monospace',
          fontSize: '0.8rem',
          overflowX: 'auto',
          color: 'var(--text-primary)'
        }}>
          node scripts/assign-role.js &lt;user-email&gt; &lt;role&gt;
        </pre>
      </div>
    </div>
  );
}
