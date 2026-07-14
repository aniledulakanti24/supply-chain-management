import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { ArrowLeft, Calendar, FileText, CheckCircle2, Circle, AlertOctagon, Package, Truck, ClipboardList } from 'lucide-react';

export default function OrderDetail() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchOrderDetail = async () => {
      try {
        const data = await api.getOrder(orderId);
        setOrder(data);
        setLoading(false);
      } catch (err) {
        console.error("Error reading order details:", err);
        setError(err.message || 'Failed to fetch order details.');
        setLoading(false);
      }
    };

    fetchOrderDetail();
    const interval = setInterval(fetchOrderDetail, 5000);

    return () => clearInterval(interval);
  }, [orderId]);

  if (loading) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>Loading order specifications...</div>;
  }

  if (error) {
    return (
      <div className="card p-6" style={{ textAlign: 'center' }}>
        <AlertOctagon size={48} style={{ color: 'var(--color-danger)', marginBottom: '1rem' }} />
        <h3>{error}</h3>
        <button onClick={() => navigate(-1)} className="btn btn-secondary mt-4">Go Back</button>
      </div>
    );
  }

  const getStepStatus = (stepName) => {
    // Determine status of each timeline step
    const status = order.status;
    const prodStatus = order.productionStatus;

    if (stepName === 'submitted') {
      return 'completed';
    }

    if (stepName === 'review') {
      if (status === 'pending') return 'active';
      if (status === 'rejected') return 'error';
      return 'completed'; // accepted, in-progress, completed
    }

    if (stepName === 'production') {
      if (status === 'pending' || status === 'rejected') return 'upcoming';
      if (status === 'accepted' && prodStatus === 'Pending') return 'active';
      if (status === 'in-progress' || (status === 'accepted' && prodStatus !== 'Completed')) return 'active';
      if (prodStatus === 'Completed' || status === 'completed') return 'completed';
      return 'upcoming';
    }

    if (stepName === 'dispatch') {
      if (status === 'completed') return 'completed';
      if (prodStatus === 'Completed') return 'active';
      return 'upcoming';
    }

    return 'upcoming';
  };

  const getStepIcon = (stepName, state) => {
    if (state === 'completed') return <CheckCircle2 size={24} style={{ color: 'var(--color-success)', fill: 'var(--color-success-light)' }} />;
    if (state === 'error') return <AlertOctagon size={24} style={{ color: 'var(--color-danger)', fill: 'var(--color-danger-light)' }} />;
    if (state === 'active') return <Circle size={24} style={{ color: 'var(--color-primary)', strokeWidth: 3 }} className="spin-slow" />;
    return <Circle size={24} style={{ color: 'var(--text-tertiary)' }} />;
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Top Header */}
      <div className="flex align-center gap-4">
        <button onClick={() => navigate(-1)} className="btn btn-secondary btn-sm" style={{ padding: '0.5rem' }}>
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Order Detail</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Reference: <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>#{order.id}</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Client & Product details cards */}
        <div className="flex flex-col gap-6" style={{ gridColumn: 'span 2' }}>
          {/* Card 1: Main Order specs */}
          <div className="card p-6">
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
              <ClipboardList size={18} style={{ color: 'var(--color-primary)' }} />
              Client Specifications
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Company</span>
                <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{order.companyName}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Product Type</span>
                <div style={{ fontWeight: 600 }}>{order.productType}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Client Contact</span>
                <div style={{ fontWeight: 600 }}>{order.clientName}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{order.clientEmail} | {order.clientMobile}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Salesperson</span>
                <div style={{ fontWeight: 700, color: 'var(--color-primary)' }}>{order.salespersonName || 'N/A'}</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Order Dimensions</span>
                <div style={{ fontWeight: 700 }}>{order.quantity?.toLocaleString()} units</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-success)', fontWeight: 600 }}>${order.amount?.toLocaleString()} Contract Value</div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Requested Dispatch</span>
                <div className="flex align-center gap-1" style={{ fontWeight: 600 }}>
                  <Calendar size={14} style={{ color: 'var(--text-tertiary)' }} />
                  {order.dispatchDate ? new Date(order.dispatchDate).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'N/A'}
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Proforma Invoice</span>
                <div>
                  {order.piUrl ? (
                    <a 
                      href={order.piUrl} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: '0.25rem', padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}
                    >
                      <FileText size={14} />
                      View Invoice Document
                    </a>
                  ) : (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)', display: 'block', marginTop: '0.25rem' }}>No invoice uploaded</span>
                  )}
                </div>
              </div>
              {order.comments && (
                <div style={{ gridColumn: 'span 2', marginTop: '0.5rem', padding: '0.75rem', backgroundColor: 'var(--color-primary-light)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-primary)' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                    Special Comments / Raw Materials Details
                  </span>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>"{order.comments}"</div>
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Factory/Office updates */}
          {(order.status !== 'pending') && (
            <div className="card p-6 animate-fade-in">
              <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
                <Package size={18} style={{ color: 'var(--color-success)' }} />
                Operations & Factory Logs
              </h3>
              
              <div className="grid grid-cols-2 gap-4">
                {order.status === 'rejected' ? (
                  <div style={{ gridColumn: 'span 2', backgroundColor: 'var(--color-danger-light)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-danger)' }}>
                    <div style={{ fontWeight: 700, color: 'var(--color-danger)' }}>Rejection Category</div>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '4px' }}>
                      <strong>Reason:</strong> {order.rejectionReason || 'No category logged'}
                    </div>
                    {order.factoryNotes && (
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                        <em>Notes:</em> "{order.factoryNotes}"
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Estimated Completion</span>
                      <div style={{ fontWeight: 600 }}>
                        {order.estimatedDeliveryDate ? new Date(order.estimatedDeliveryDate).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'Pending Factory entry'}
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Production Stage</span>
                      <div style={{ fontWeight: 700 }}>{order.productionStatus || 'Not started'}</div>
                    </div>
                    {order.factoryNotes && (
                      <div style={{ gridColumn: 'span 2' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>Factory floor notes</span>
                        <div style={{ fontSize: '0.85rem', backgroundColor: 'var(--bg-tertiary)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)', marginTop: '0.25rem' }}>
                          "{order.factoryNotes}"
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Timeline Tracking Flow */}
        <div className="card p-6" style={{ height: 'fit-content' }}>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Production Timeline
          </h3>

          <div className="flex flex-col gap-6" style={{ position: 'relative', paddingLeft: '0.5rem' }}>
            {/* Step 1: Order Intake */}
            <div className="flex gap-4" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {getStepIcon('submitted', getStepStatus('submitted'))}
                <div style={{ width: '2px', height: '40px', backgroundColor: 'var(--color-success)', marginTop: '4px' }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Order Submitted</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Submitted by {order.createdBy}
                </p>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)' }}>
                  {new Date(order.createdAt).toLocaleDateString()} {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>

            {/* Step 2: Factory Review */}
            <div className="flex gap-4" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {getStepIcon('review', getStepStatus('review'))}
                <div style={{ 
                  width: '2px', 
                  height: '40px', 
                  backgroundColor: getStepStatus('production') === 'upcoming' ? 'var(--border-color)' : 'var(--color-success)', 
                  marginTop: '4px' 
                }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Factory Review</h4>
                {order.status === 'pending' && <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Awaiting factory approval</p>}
                {order.status === 'rejected' && <p style={{ fontSize: '0.75rem', color: 'var(--color-danger)', fontWeight: 600 }}>Order Rejected</p>}
                {order.status !== 'pending' && order.status !== 'rejected' && (
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-success)', fontWeight: 600 }}>Order Accepted</p>
                )}
              </div>
            </div>

            {/* Step 3: Production Queue */}
            <div className="flex gap-4" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {getStepIcon('production', getStepStatus('production'))}
                <div style={{ 
                  width: '2px', 
                  height: '40px', 
                  backgroundColor: getStepStatus('dispatch') === 'upcoming' ? 'var(--border-color)' : 'var(--color-success)', 
                  marginTop: '4px' 
                }} />
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Manufacturing Stage</h4>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  Current status: <strong>{order.productionStatus || 'Pending'}</strong>
                </p>
              </div>
            </div>

            {/* Step 4: Dispatch/Transport */}
            <div className="flex gap-4" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                {getStepIcon('dispatch', getStepStatus('dispatch'))}
              </div>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>Logistics & Dispatch</h4>
                {order.status === 'completed' ? (
                  <p style={{ fontSize: '0.75rem', color: 'var(--color-success)', fontWeight: 600 }}>Dispatched to Client</p>
                ) : (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Awaiting completion</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
