import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { Search, Eye, Filter, Plus, FileText, Calendar, DollarSign, User } from 'lucide-react';
import DateFilter from '../../components/DateFilter';

export default function OrderTracking() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRange, setDateRange] = useState({ startDate: null, endDate: null });
  const [salespersonFilter, setSalespersonFilter] = useState('All');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const list = await api.getOrders();
        setOrders(list);
        setLoading(false);
      } catch (error) {
        console.error("Error subscribing to orders collection:", error);
        setLoading(false);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);

    return () => clearInterval(interval);
  }, []);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge badge-warning">Pending Review</span>;
      case 'accepted':
        return <span className="badge badge-primary">Accepted</span>;
      case 'rejected':
        return <span className="badge badge-danger">Rejected</span>;
      case 'in-progress':
        return <span className="badge badge-success">In Production</span>;
      case 'completed':
        return <span className="badge badge-success" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#047857' }}>Completed</span>;
      default:
        return <span className="badge badge-secondary">{status}</span>;
    }
  };

  const uniqueSalespersons = Array.from(new Set(orders.map(o => o.salespersonName).filter(Boolean)));

  const filteredOrders = orders.filter((order) => {
    const company = order.companyName || '';
    const client = order.clientName || '';
    const oid = order.id || '';
    const salesperson = order.salespersonName || '';
    const matchesSearch = company.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          client.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          oid.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          salesperson.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || (order.status || '').toLowerCase() === statusFilter.toLowerCase();
    const matchesSalesperson = salespersonFilter === 'All' || order.salespersonName === salespersonFilter;
    
    const matchesDate = (() => {
      if (!dateRange.startDate && !dateRange.endDate) return true;
      const orderDate = new Date(order.createdAt);
      if (dateRange.startDate && orderDate < dateRange.startDate) return false;
      if (dateRange.endDate && orderDate > dateRange.endDate) return false;
      return true;
    })();

    return matchesSearch && matchesStatus && matchesSalesperson && matchesDate;
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Title Block */}
      <div className="flex justify-between align-center flex-wrap gap-4">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Order Tracking Panel</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Monitor the state of client orders and production queues in real-time.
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

      {/* Filter and Search Panel */}
      <div className="card p-4 flex flex-col gap-4" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex gap-3 flex-wrap align-center justify-between">
          <div className="flex flex-1 gap-3" style={{ flexWrap: 'wrap', minWidth: '300px' }}>
            {/* Search Box */}
            <div style={{ position: 'relative', flex: '1 1 300px' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
                <Search size={18} />
              </span>
              <input 
                type="text" 
                className="form-control"
                placeholder="Search by Company, Contact, ID, or Salesperson..."
                style={{ paddingLeft: '2.5rem' }}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Salesperson Filter Select */}
            <div className="flex align-center gap-2" style={{ backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.75rem', minWidth: '180px' }}>
              <User size={16} style={{ color: 'var(--text-secondary)' }} />
              <select 
                className="form-control" 
                style={{ border: 'none', padding: 0, width: '100%', background: 'transparent', fontWeight: 600, outline: 'none' }}
                value={salespersonFilter}
                onChange={(e) => setSalespersonFilter(e.target.value)}
              >
                <option value="All">All Salespersons</option>
                {uniqueSalespersons.map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Date range filter component */}
          <DateFilter onFilterChange={(range) => setDateRange(range)} />
        </div>

        {/* Status Filter Tab */}
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
          {['All', 'Pending', 'Accepted', 'Rejected', 'In-Progress', 'Completed'].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className="btn btn-secondary btn-sm"
              style={{
                backgroundColor: statusFilter === status ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                color: statusFilter === status ? '#ffffff' : 'var(--text-secondary)',
                borderColor: statusFilter === status ? 'var(--color-primary)' : 'var(--border-color)',
                borderRadius: 'var(--radius-full)'
              }}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid/Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            Retrieving tracking records...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            No orders found matching the filter criteria.
          </div>
        ) : (
          <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Client Company</th>
                  <th>Salesperson</th>
                  <th>Product Category</th>
                  <th>Qty / Amount</th>
                  <th>Requested Dispatch</th>
                  <th>Overall Status</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/sales/orders/${order.id}`)}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: 'var(--color-primary)' }}>
                      #{order.id.substring(0, 7)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.companyName}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{order.clientName}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{order.salespersonName || 'N/A'}</div>
                    </td>
                    <td>
                      <span className="badge badge-secondary">{order.productType}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.quantity} units</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        ${order.amount?.toLocaleString()}
                      </div>
                    </td>
                    <td>
                      <div className="flex align-center gap-1" style={{ fontSize: '0.85rem' }}>
                        <Calendar size={14} style={{ color: 'var(--text-tertiary)' }} />
                        {new Date(order.dispatchDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </td>
                    <td>
                      {getStatusBadge(order.status)}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button 
                        className="btn btn-secondary btn-sm"
                        style={{ display: 'inline-flex', padding: '0.4rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/sales/orders/${order.id}`);
                        }}
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
