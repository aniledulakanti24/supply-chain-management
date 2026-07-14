import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  ShoppingBag, 
  Package, 
  ClipboardList, 
  Truck, 
  Users, 
  FileSpreadsheet, 
  LogOut,
  User,
  Shield,
  Factory,
  BarChart3
} from 'lucide-react';

export default function Sidebar({ sidebarActive, setSidebarActive }) {
  const { userRole, logout, currentUser } = useAuth();

  const handleLinkClick = () => {
    if (window.innerWidth <= 768) {
      setSidebarActive(false);
    }
  };

  const getLinks = () => {
    switch (userRole) {
      case 'admin':
        return [
          { to: '/admin', label: 'Admin Dashboard', icon: <LayoutDashboard size={18} /> },
          { to: '/admin/users', label: 'User Management', icon: <Users size={18} /> },
          { to: '/admin/audit', label: 'Audit Logs', icon: <FileSpreadsheet size={18} /> },
          { to: '/reports', label: 'Reports & Analytics', icon: <BarChart3 size={18} /> },
          { to: '/profile', label: 'Account Profile', icon: <User size={18} /> },
          { to: '/sales', label: 'Sales Panel', icon: <ShoppingBag size={18} /> },
          { to: '/office', label: 'Office Panel', icon: <Package size={18} /> },
          { to: '/factory', label: 'Factory Panel', icon: <Factory size={18} /> },
        ];
      case 'sales':
        return [
          { to: '/sales', label: 'Sales Dashboard', icon: <LayoutDashboard size={18} /> },
          { to: '/sales/new-order', label: 'New Order', icon: <ShoppingBag size={18} /> },
          { to: '/sales/orders', label: 'Order Tracking', icon: <ClipboardList size={18} /> },
          { to: '/reports', label: 'Reports & Analytics', icon: <BarChart3 size={18} /> },
          { to: '/profile', label: 'Account Profile', icon: <User size={18} /> },
        ];
      case 'office':
        return [
          { to: '/office', label: 'Office Dashboard', icon: <LayoutDashboard size={18} /> },
          { to: '/office/inventory', label: 'Inventory (Raw)', icon: <Package size={18} /> },
          { to: '/office/tasks', label: 'Task Queue', icon: <ClipboardList size={18} /> },
          { to: '/office/logistics', label: 'Transport / Booking', icon: <Truck size={18} /> },
          { to: '/reports', label: 'Reports & Analytics', icon: <BarChart3 size={18} /> },
          { to: '/profile', label: 'Account Profile', icon: <User size={18} /> },
        ];
      case 'factory':
        return [
          { to: '/factory', label: 'Factory Dashboard', icon: <LayoutDashboard size={18} /> },
          { to: '/factory/production', label: 'Production Queue', icon: <ClipboardList size={18} /> },
          { to: '/reports', label: 'Reports & Analytics', icon: <BarChart3 size={18} /> },
          { to: '/profile', label: 'Account Profile', icon: <User size={18} /> },
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <aside className={`sidebar ${sidebarActive ? 'active' : ''}`} style={{
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '1.5rem 1rem',
      boxSizing: 'border-box'
    }}>
      <div className="flex flex-col gap-6">
        {/* Brand Logo */}
        <div className="flex align-center gap-3 px-3 py-2" style={{
          borderBottom: '1px solid var(--border-color)',
          paddingBottom: '1.5rem'
        }}>
          <Shield size={24} style={{ color: 'var(--color-primary)' }} />
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>PROD-MGR</h3>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>
              {userRole} Portal
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="flex flex-col gap-1" style={{ width: '100%' }}>
          {links.map((link, idx) => (
            <NavLink
              key={idx}
              to={link.to}
              end={link.to === '/admin' || link.to === '/sales' || link.to === '/office' || link.to === '/factory'}
              onClick={handleLinkClick}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.75rem 1rem',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.9rem',
                fontWeight: 600,
                color: isActive ? 'var(--color-primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--color-primary-light)' : 'transparent',
                transition: 'all var(--transition-fast)'
              })}
              className="sidebar-link"
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* User Footer Profile & Logout */}
      <div style={{
        borderTop: '1px solid var(--border-color)',
        paddingTop: '1rem',
        marginTop: 'auto'
      }} className="flex flex-col gap-3">
        <div className="flex align-center gap-3 px-2">
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: 'var(--color-primary-light)',
            color: 'var(--color-primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '0.9rem'
          }}>
            {currentUser?.email ? currentUser.email[0].toUpperCase() : <User size={16} />}
          </div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {currentUser?.email}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', textTransform: 'capitalize' }}>
              {userRole}
            </div>
          </div>
        </div>

        <button 
          onClick={logout} 
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
