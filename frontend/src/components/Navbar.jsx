import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { Menu, Sun, Moon, Bell, X, Check } from 'lucide-react';

export default function Navbar({ sidebarActive, setSidebarActive }) {
  const { currentUser, userRole } = useAuth();
  const [theme, setTheme] = useState('light');
  const [notifications, setNotifications] = useState([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);

  useEffect(() => {
    // Initial theme set
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);

    if (!currentUser || !userRole) return;

    const fetchNotifications = async () => {
      try {
        const list = await api.getNotifications(userRole);
        const unreadList = list.filter(n => !n.read);
        unreadList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setNotifications(unreadList);
      } catch (error) {
        console.warn("Notifications fetch restricted:", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);

    return () => clearInterval(interval);
  }, [currentUser, userRole]);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  const markAllAsRead = async () => {
    if (notifications.length === 0) return;
    try {
      await api.markAllNotificationsRead(userRole);
      setNotifications([]);
    } catch (err) {
      console.error("Error marking notifications read:", err);
    }
  };

  const dismissNotification = async (id) => {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error("Error updating notification:", err);
    }
  };

  return (
    <header className="navbar" style={{ position: 'sticky', top: 0, zIndex: 100 }}>
      <div className="flex align-center gap-3">
        <button 
          onClick={() => setSidebarActive(!sidebarActive)} 
          className="btn btn-secondary btn-sm"
          style={{ display: 'none', padding: '0.4rem' }}
          className="mobile-toggle-btn"
        >
          <Menu size={20} />
        </button>
        <span className="badge badge-secondary" style={{ textTransform: 'capitalize', fontWeight: 700 }}>
          {userRole} Area
        </span>
      </div>

      <div className="flex align-center gap-4">
        {/* Theme Toggle */}
        <button onClick={toggleTheme} className="theme-toggle" aria-label="Toggle Theme">
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>

        {/* Notifications Icon & Dropdown */}
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setShowNotifDropdown(!showNotifDropdown)} 
            className="theme-toggle"
            style={{ position: 'relative' }}
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span style={{
                position: 'absolute',
                top: '2px',
                right: '2px',
                width: '8px',
                height: '8px',
                backgroundColor: 'var(--color-danger)',
                borderRadius: '50%'
              }} />
            )}
          </button>

          {showNotifDropdown && (
            <div className="card p-4 animate-fade-in" style={{
              position: 'absolute',
              top: '40px',
              right: 0,
              width: '320px',
              maxHeight: '400px',
              overflowY: 'auto',
              zIndex: 110,
              boxShadow: 'var(--shadow-lg)',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)'
            }}>
              <div className="flex justify-between align-center mb-3" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Notifications ({notifications.length})</span>
                {notifications.length > 0 && (
                  <button 
                    onClick={markAllAsRead} 
                    style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Clear All
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div style={{ padding: '1.5rem 0', textAlign: 'center', color: 'var(--text-tertiary)', fontSize: '0.85rem' }}>
                  No new notifications
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className="p-3" 
                      style={{ 
                        borderRadius: 'var(--radius-sm)', 
                        background: 'var(--bg-tertiary)', 
                        position: 'relative', 
                        paddingRight: '2rem',
                        fontSize: '0.8rem'
                      }}
                    >
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>
                        {notif.title}
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        {notif.message}
                      </div>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: '4px', display: 'block' }}>
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <button 
                        onClick={() => dismissNotification(notif.id)}
                        style={{
                          position: 'absolute',
                          right: '8px',
                          top: '8px',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-tertiary)'
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .mobile-toggle-btn {
          display: none;
        }
        @media (max-width: 768px) {
          .mobile-toggle-btn {
            display: inline-flex !important;
          }
        }
      `}</style>
    </header>
  );
}
