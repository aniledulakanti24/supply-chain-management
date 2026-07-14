import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { AlertTriangle, Clock, Truck, Hammer, Box, ArrowRight } from 'lucide-react';

export default function OfficeDashboard() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [metrics, setMetrics] = useState({
    lowStockCount: 0,
    pendingApproval: 0,
    activeProd: 0,
    readyToShip: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const inventoryList = await api.getInventory();
        let lowCount = 0;
        inventoryList.forEach((data) => {
          if (Number(data.quantity) <= Number(data.lowStockAlert)) {
            lowCount++;
          }
        });
        setInventory(inventoryList);
        setMetrics((prev) => ({ ...prev, lowStockCount: lowCount }));

        const ordersList = await api.getOrders();
        let pending = 0;
        let active = 0;
        let shipping = 0;

        ordersList.forEach((data) => {
          if (data.status === 'pending') pending++;
          if (data.status === 'accepted' || data.status === 'in-progress') active++;
          if (data.status === 'completed') shipping++;
        });

        setOrders(ordersList);
        setMetrics((prev) => ({
          ...prev,
          pendingApproval: pending,
          activeProd: active,
          readyToShip: shipping
        }));
        setLoading(false);
      } catch (error) {
        console.error("Error fetching office dashboard data:", error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);

    return () => clearInterval(interval);
  }, []);

  const lowStockItems = inventory.filter(i => Number(i.quantity) <= Number(i.lowStockAlert));

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Office operations</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Overview of raw materials stocks, logistics pipeline, and production queues.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-4 gap-4">
        
        <div className="card p-5 flex flex-col gap-2" style={{ cursor: 'pointer' }} onClick={() => navigate('/office/inventory')}>
          <div className="flex justify-between align-center">
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Low-Stock Alerts</span>
            <AlertTriangle size={18} style={{ color: metrics.lowStockCount > 0 ? 'var(--color-danger)' : 'var(--text-secondary)' }} />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: metrics.lowStockCount > 0 ? 'var(--color-danger)' : 'var(--text-primary)' }}>
            {loading ? '--' : metrics.lowStockCount}
          </h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Below threshold limit</span>
        </div>

        <div className="card p-5 flex flex-col gap-2">
          <div className="flex justify-between align-center">
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Pending Approval</span>
            <Clock size={18} style={{ color: 'var(--color-warning)' }} />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{loading ? '--' : metrics.pendingApproval}</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Awaiting factory review</span>
        </div>

        <div className="card p-5 flex flex-col gap-2" style={{ cursor: 'pointer' }} onClick={() => navigate('/office/tasks')}>
          <div className="flex justify-between align-center">
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Active Production</span>
            <Hammer size={18} style={{ color: 'var(--color-primary)' }} />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{loading ? '--' : metrics.activeProd}</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Being processed on floor</span>
        </div>

        <div className="card p-5 flex flex-col gap-2" style={{ cursor: 'pointer' }} onClick={() => navigate('/office/logistics')}>
          <div className="flex justify-between align-center">
            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Ready to Ship</span>
            <Truck size={18} style={{ color: 'var(--color-success)' }} />
          </div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{loading ? '--' : metrics.readyToShip}</h2>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>Finished & awaiting booking</span>
        </div>

      </div>

      {/* Split Cards: Stock details and Operations logs */}
      <div className="grid grid-cols-2 gap-6">
        
        {/* Low Stock Warning Card */}
        <div className="card p-6 flex flex-col">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} style={{ color: 'var(--color-warning)' }} />
            Critical Stock Warnings
          </h3>

          {loading ? (
            <div style={{ color: 'var(--text-tertiary)', textAlign: 'center', padding: '2rem' }}>Checking safety limits...</div>
          ) : lowStockItems.length === 0 ? (
            <div style={{ color: 'var(--color-success)', textAlign: 'center', padding: '2rem', fontWeight: 600 }}>
              All raw material levels are safe.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex justify-between align-center p-3" style={{ backgroundColor: 'var(--color-danger-light)', border: '1px solid var(--color-danger)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--color-danger)' }}>{item.name}</span>
                  <span style={{ fontWeight: 600 }}>
                    {item.quantity} {item.unit} (Limit: {item.lowStockAlert} {item.unit})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Operations panel */}
        <div className="card p-6 flex flex-col gap-4">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Office Quick Tasks
          </h3>
          
          <div className="flex flex-col gap-3">
            <div 
              onClick={() => navigate('/office/inventory')}
              className="flex justify-between align-center p-3" 
              style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', hover: 'background: var(--border-color)' }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Procurement Restock</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Log supplier shipments & adjust thresholds</div>
              </div>
              <ArrowRight size={16} style={{ color: 'var(--color-primary)' }} />
            </div>

            <div 
              onClick={() => navigate('/office/tasks')}
              className="flex justify-between align-center p-3" 
              style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Prioritize Task Queue</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Configure Factory operators & set critical jobs</div>
              </div>
              <ArrowRight size={16} style={{ color: 'var(--color-primary)' }} />
            </div>

            <div 
              onClick={() => navigate('/office/logistics')}
              className="flex justify-between align-center p-3" 
              style={{ backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>Carrier Booking & Shipping</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Dispatch completed goods & confirm client delivery</div>
              </div>
              <ArrowRight size={16} style={{ color: 'var(--color-primary)' }} />
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
