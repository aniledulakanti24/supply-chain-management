import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';
import Login from './pages/Login';
import Unauthorized from './pages/Unauthorized';

// Dashboard Views
import AdminDashboard from './pages/admin/AdminDashboard';
import SalesDashboard from './pages/sales/SalesDashboard';
import OfficeDashboard from './pages/office/OfficeDashboard';
import OfficeInventory from './pages/office/OfficeInventory';
import TaskQueueManagement from './pages/office/TaskQueueManagement';
import LogisticsManagement from './pages/office/LogisticsManagement';
import FactoryDashboard from './pages/factory/FactoryDashboard';
import ProductionTracking from './pages/factory/ProductionTracking';


// Sales Panel Views
import NewOrder from './pages/sales/NewOrder';
import OrderTracking from './pages/sales/OrderTracking';
import OrderDetail from './pages/sales/OrderDetail';

// Shared and Admin Views
import AuditLogs from './pages/admin/AuditLogs';
import Reports from './pages/Reports';
import UserProfile from './pages/UserProfile';
import Register from './pages/Register';



// Helper component for automatic portal redirecting at base path "/"
function RootRedirect() {
  const { currentUser, userRole, loading } = useAuth();

  if (loading) return null;

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!userRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Navigate to={`/${userRole}`} replace />;
}

function AppContent() {
  return (
    <Routes>
      {/* Root portal navigation */}
      <Route path="/" element={<RootRedirect />} />

      {/* Authentication and unauthorized landing pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/unauthorized" element={<ProtectedRoute><Unauthorized /></ProtectedRoute>} />

      {/* Admin Panel */}
      <Route 
        path="/admin" 
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminDashboard />} />
        <Route path="audit" element={<AuditLogs />} />
      </Route>

      {/* Sales Panel */}
      <Route 
        path="/sales" 
        element={
          <ProtectedRoute allowedRoles={['sales', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<SalesDashboard />} />
        <Route path="new-order" element={<NewOrder />} />
        <Route path="orders" element={<OrderTracking />} />
        <Route path="orders/:orderId" element={<OrderDetail />} />
      </Route>

      {/* Office Panel */}
      <Route 
        path="/office" 
        element={
          <ProtectedRoute allowedRoles={['office', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OfficeDashboard />} />
        <Route path="inventory" element={<OfficeInventory />} />
        <Route path="tasks" element={<TaskQueueManagement />} />
        <Route path="logistics" element={<LogisticsManagement />} />
      </Route>

      {/* Factory Panel */}
      <Route 
        path="/factory" 
        element={
          <ProtectedRoute allowedRoles={['factory', 'admin']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<FactoryDashboard />} />
        <Route path="production" element={<ProductionTracking />} />
      </Route>

      {/* Shared Panels (Requires Auth and some Role) */}
      <Route 
        path="/" 
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<UserProfile />} />
      </Route>

      {/* Global Fallback Redirect */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}
