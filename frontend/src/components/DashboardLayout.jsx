import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function DashboardLayout() {
  const [sidebarActive, setSidebarActive] = useState(false);

  return (
    <div className="app-layout" style={{ minHeight: '100vh', display: 'flex' }}>
      {/* Sidebar navigation */}
      <Sidebar sidebarActive={sidebarActive} setSidebarActive={setSidebarActive} />

      {/* Backdrop overlay for mobile */}
      {sidebarActive && (
        <div 
          onClick={() => setSidebarActive(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.4)',
            zIndex: 45,
            backdropFilter: 'blur(2px)'
          }}
        />
      )}

      {/* Main dashboard content container */}
      <div className="main-content flex flex-col" style={{ width: '100%' }}>
        <Navbar sidebarActive={sidebarActive} setSidebarActive={setSidebarActive} />
        
        <main className="flex-1 p-6" style={{ width: '100%', boxSizing: 'border-box' }}>
          <Outlet />
        </main>

        <footer style={{ 
          padding: '1rem 2rem', 
          borderTop: '1px solid var(--border-color)', 
          textAlign: 'center', 
          fontSize: '0.8rem', 
          color: 'var(--text-tertiary)',
          backgroundColor: 'var(--bg-secondary)'
        }}>
          Prod-Mgr System &bull; &copy; {new Date().getFullYear()} All rights reserved.
        </footer>
      </div>
    </div>
  );
}
