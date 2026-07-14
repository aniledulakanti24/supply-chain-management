import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Truck, Calendar, Save, CheckCircle, Package, MapPin, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function LogisticsManagement() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [vendor, setVendor] = useState('Apex Cargo');
  const [bookingDate, setBookingDate] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const list = await api.getOrders();
        const logisticsList = list.filter(o => ['completed', 'shipped', 'delivered'].includes(o.status));
        // Sort by updatedAt descending
        logisticsList.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        setOrders(logisticsList);
        setLoading(false);
      } catch (error) {
        console.error("Logistics query failed:", error);
        setLoading(false);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleOpenBookForm = (order) => {
    setSelectedOrder(order);
    setVendor(order.bookingVendor || 'Apex Cargo');
    setBookingDate(order.bookingDate || new Date().toISOString().substring(0, 10));
    setTrackingNumber(order.trackingNumber || '');
    setFormMsg({ type: '', text: '' });
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    if (!vendor || !bookingDate || !trackingNumber) return;

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      await api.updateOrder(selectedOrder.id, {
        status: 'shipped',
        bookingVendor: vendor,
        bookingDate,
        trackingNumber: trackingNumber.trim()
      });

      setFormMsg({ type: 'success', text: 'Transport booked and order status marked as Shipped!' });
      setTimeout(() => {
        setSelectedOrder(null);
      }, 1200);

    } catch (err) {
      console.error("Booking failed:", err);
      setFormMsg({ type: 'error', text: 'Failed to book transport.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelivery = async (order) => {
    try {
      await api.updateOrder(order.id, {
        status: 'delivered',
        actualDeliveryDate: new Date().toISOString()
      });
    } catch (err) {
      console.error("Delivery confirmation failed:", err);
    }
  };

  const getLogisticsBadge = (status) => {
    switch (status) {
      case 'completed': return <span className="badge badge-warning">Awaiting Transport</span>;
      case 'shipped': return <span className="badge badge-primary">In Transit</span>;
      case 'delivered': return <span className="badge badge-success">Delivered</span>;
      default: return <span className="badge badge-secondary">{status}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Logistics & Booking</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Schedule transport bookings, enter tracking logs, and audit client delivery confirmations.
        </p>
      </div>

      {formMsg.text && (
        <div className={`flex align-center gap-3 p-3`} style={{
          backgroundColor: formMsg.type === 'error' ? 'var(--color-danger-light)' : 'var(--color-success-light)',
          border: `1px solid ${formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.9rem',
          color: formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
        }}>
          <CheckCircle size={18} style={{ color: 'var(--color-success)' }} />
          <span>{formMsg.text}</span>
        </div>
      )}

      {/* Panels */}
      <div className={`responsive-grid-split ${selectedOrder ? 'cols-18-12' : ''}`}>
        
        {/* Logistics queue */}
        <div className="card">
          <div className="p-4" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <Truck size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Shipping & Dispatch Logs</h3>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Retrieving shipping logs...
            </div>
          ) : orders.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              No orders ready for logistics or shipping.
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Job ID</th>
                    <th>Company</th>
                    <th>Transport Info</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr 
                      key={order.id}
                      style={{
                        backgroundColor: selectedOrder?.id === order.id ? 'var(--color-primary-light)' : 'transparent'
                      }}
                    >
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{order.id.substring(0, 5)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{order.companyName}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Product: {order.productType}</div>
                      </td>
                      <td>
                        {order.status !== 'completed' ? (
                          <div>
                            <div style={{ fontWeight: 600 }}>{order.bookingVendor}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Tracking: {order.trackingNumber}</div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Pending Booking</span>
                        )}
                      </td>
                      <td>{getLogisticsBadge(order.status)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex gap-2 justify-end">
                          <button 
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '0.35rem' }}
                            onClick={() => navigate(`/sales/orders/${order.id}`)}
                          >
                            <Eye size={14} />
                          </button>
                          
                          {order.status === 'completed' && (
                            <button
                              onClick={() => handleOpenBookForm(order)}
                              className="btn btn-primary btn-sm"
                            >
                              Book Carrier
                            </button>
                          )}
                          
                          {order.status === 'shipped' && (
                            <button
                              onClick={() => handleConfirmDelivery(order)}
                              className="btn btn-success btn-sm"
                            >
                              Confirm Delivery
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected Order Form Panel */}
        {selectedOrder && (
          <div className="card p-6 flex flex-col gap-4 animate-fade-in" style={{ height: 'fit-content' }}>
            <div className="flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Book Carrier</h3>
              <button onClick={() => setSelectedOrder(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem' }}>
                <X size={14} />
              </button>
            </div>

            <div style={{ fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 700 }}>{selectedOrder.companyName}</div>
              <div style={{ color: 'var(--text-secondary)' }}>{selectedOrder.quantity} units &bull; {selectedOrder.productType}</div>
            </div>

            <form onSubmit={handleBookSubmit} className="flex flex-col gap-4">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Carrier / Vendor</label>
                <select
                  className="form-control"
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  disabled={submitting}
                >
                  <option value="Apex Cargo">Apex Cargo</option>
                  <option value="FedEx Express">FedEx Express</option>
                  <option value="DHL Supply Chain">DHL Supply Chain</option>
                  <option value="Local Cargo Fleet">Local Cargo Fleet</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Booking Date</label>
                <input 
                  type="date" 
                  required
                  className="form-control" 
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Tracking Number</label>
                <input 
                  type="text" 
                  required
                  className="form-control" 
                  placeholder="e.g. TRK9102830"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={submitting}
                style={{ width: '100%', marginTop: '0.5rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Truck size={16} />
                {submitting ? 'Booking...' : 'Book & Ship Order'}
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}

function X({ size }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  );
}
