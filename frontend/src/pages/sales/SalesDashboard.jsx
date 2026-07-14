import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { ShoppingBag, Landmark, Users, Plus, ChevronRight, Calendar, Bell } from 'lucide-react';

export default function SalesDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ active: 0, monthlyValue: 0, clients: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const list = await api.getOrders();
        
        const clientSet = new Set();
        let activeCount = 0;
        let monthlySum = 0;
        
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();

        list.forEach((data) => {
          // Calculate Stats
          if (data.status === 'pending' || data.status === 'accepted' || data.status === 'in-progress') {
            activeCount++;
          }

          const date = new Date(data.createdAt);
          if (date.getMonth() === currentMonth && date.getFullYear() === currentYear) {
            monthlySum += Number(data.amount) || 0;
          }

          if (data.companyName) {
            clientSet.add(data.companyName.trim().toLowerCase());
          }
        });

        setOrders(list);
        setStats({
          active: activeCount,
          monthlyValue: monthlySum,
          clients: clientSet.size
        });
        setLoading(false);
      } catch (error) {
        console.error("Error subscribing to dashboard orders data:", error);
        setLoading(false);
      }
    };

    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending': return <span className="badge badge-warning">Pending</span>;
      case 'accepted': return <span className="badge badge-primary">Accepted</span>;
      case 'rejected': return <span className="badge badge-danger">Rejected</span>;
      case 'in-progress': return <span className="badge badge-success">Production</span>;
      case 'completed': return <span className="badge badge-success" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#047857' }}>Completed</span>;
      default: return <span className="badge badge-secondary">{status}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Banner */}
      <div className="flex justify-between align-center flex-wrap gap-4">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Sales Dashboard</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Live status of customer relations, sales performance, and pipeline flows.
          </p>
        </div>
        <button 
          onClick={() => navigate('/sales/new-order')} 
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} />
          Create New Order
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-3 gap-6">
        <div className="card p-6 flex flex-col gap-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Active Pipeline Orders</span>
            <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-primary-light)', color: 'var(--color-primary)' }}>
              <ShoppingBag size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800 }}>{loading ? '--' : stats.active}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Awaiting completion / processing</span>
        </div>

        <div className="card p-6 flex flex-col gap-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Monthly Sales Value</span>
            <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-success-light)', color: 'var(--color-success)' }}>
              <Landmark size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800 }}>
            {loading ? '--' : `$${stats.monthlyValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          </h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>New contracts closed this month</span>
        </div>

        <div className="card p-6 flex flex-col gap-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Unique Clients</span>
            <div style={{ padding: '0.5rem', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--color-secondary-hover)', color: '#ffffff' }}>
              <Users size={20} />
            </div>
          </div>
          <h2 style={{ fontSize: '2.25rem', fontWeight: 800 }}>{loading ? '--' : stats.clients}</h2>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>B2B accounts with orders</span>
        </div>
      </div>

      {/* Main split sections */}
      <div className="responsive-grid-split cols-2-1">
        {/* Recent Orders log */}
        <div className="card flex flex-col">
          <div className="p-4 flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Orders</h3>
            <button 
              onClick={() => navigate('/sales/orders')} 
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.25rem 0.5rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              View All
              <ChevronRight size={14} />
            </button>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Loading pipeline data...
            </div>
          ) : orders.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              No orders logged. Click "Create New Order" to start.
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Product</th>
                    <th>Dispatch Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0, 5).map((order) => (
                    <tr key={order.id} onClick={() => navigate(`/sales/orders/${order.id}`)} style={{ cursor: 'pointer' }}>
                      <td style={{ fontWeight: 600 }}>{order.companyName}</td>
                      <td>{order.productType}</td>
                      <td style={{ fontSize: '0.85rem' }}>
                        {new Date(order.dispatchDate).toLocaleDateString(undefined, { dateStyle: 'short' })}
                      </td>
                      <td>{getStatusBadge(order.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Quick Instructions & Alerts Panel */}
        <div className="card p-6 flex flex-col gap-4">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Sales Operations
          </h3>
          
          <div className="flex flex-col gap-3">
            <div className="p-3" style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Calendar size={14} style={{ color: 'var(--color-primary)' }} />
                Requested Dates
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>
                Select dispatch dates considering production times (normally 3-5 working days).
              </p>
            </div>

            <div className="p-3" style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <Bell size={14} style={{ color: 'var(--color-warning)' }} />
                Real-time Feedback
              </div>
              <p style={{ color: 'var(--text-secondary)' }}>
                Check the status badge. Rejections automatically list structured justifications for prompt customer follow-up.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
