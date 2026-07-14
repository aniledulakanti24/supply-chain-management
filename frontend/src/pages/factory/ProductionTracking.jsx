import React, { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import { Hammer, RefreshCw, Clipboard, Database, AlertCircle, CheckCircle, Clock, X, Calendar } from 'lucide-react';
import DateFilter from '../../components/DateFilter';

export default function ProductionTracking() {
  const [activeOrders, setActiveOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [statusFilter, setStatusFilter] = useState('active'); // 'active' or 'completed'
  const [dateRange, setDateRange] = useState({ startDate: null, endDate: null });

  // Modal / Form Update State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [prodStatus, setProdStatus] = useState('Pending');
  const [factoryNotes, setFactoryNotes] = useState('');
  
  // Materials Usage log
  const [flourUsed, setFlourUsed] = useState(0);
  const [sugarUsed, setSugarUsed] = useState(0);
  const [yeastUsed, setYeastUsed] = useState(0);
  const [boxUsed, setBoxUsed] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  const formRef = useRef(null);

  useEffect(() => {
    if (selectedOrder && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedOrder]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const ordersList = await api.getOrders();
        // Include completed orders so factory lead can track historical completions
        const active = ordersList.filter(o => ['accepted', 'in-progress', 'completed'].includes(o.status));
        // Sort by dispatchDate ascending (soonest first)
        active.sort((a, b) => new Date(a.dispatchDate) - new Date(b.dispatchDate));
        setActiveOrders(active);

        const inventoryList = await api.getInventory();
        setInventory(inventoryList);
        setLoading(false);
      } catch (err) {
        console.error("Error reading active orders:", err);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);

    return () => clearInterval(interval);
  }, []);

  const filteredOrders = activeOrders.filter((order) => {
    // 1. Status check: 'active' matches accepted/in-progress; 'completed' matches completed
    const matchesStatus = statusFilter === 'active' 
      ? ['accepted', 'in-progress'].includes(order.status)
      : order.status === 'completed';

    // 2. Date filter check
    const matchesDate = (() => {
      if (!dateRange.startDate && !dateRange.endDate) return true;
      // If completed, check actualDeliveryDate. If active, check dispatchDate.
      const dateToCheck = order.status === 'completed' && order.actualDeliveryDate
        ? new Date(order.actualDeliveryDate)
        : new Date(order.dispatchDate);
      if (dateRange.startDate && dateToCheck < dateRange.startDate) return false;
      if (dateRange.endDate && dateToCheck > dateRange.endDate) return false;
      return true;
    })();

    return matchesStatus && matchesDate;
  });

  const handleOpenUpdateForm = (order) => {
    setSelectedOrder(order);
    setProdStatus(order.productionStatus || 'Pending');
    setFactoryNotes(order.factoryNotes || '');
    setFlourUsed(0);
    setSugarUsed(0);
    setYeastUsed(0);
    setBoxUsed(0);
    setFormMsg({ type: '', text: '' });
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      // Validate stock levels locally using backend seeded names
      const usage = [
        { name: 'Wheat Flour', amount: parseFloat(flourUsed) || 0 },
        { name: 'Sugar', amount: parseFloat(sugarUsed) || 0 },
        { name: 'Yeast', amount: parseFloat(yeastUsed) || 0 },
        { name: 'Packing Boxes', amount: parseInt(boxUsed, 10) || 0 }
      ];

      for (const use of usage) {
        if (use.amount > 0) {
          const invItem = inventory.find(item => item.name.toLowerCase().includes(use.name.toLowerCase()));
          if (!invItem) {
            throw new Error(`Inventory item "${use.name}" not found.`);
          }
          if (invItem.quantity < use.amount) {
            throw new Error(`Insufficient stock for "${use.name}". Available: ${invItem.quantity}, Required: ${use.amount}`);
          }
        }
      }

      // Build pendingDeductions object
      const pendingDeductions = {};
      if (parseFloat(flourUsed) > 0) pendingDeductions['Wheat Flour'] = parseFloat(flourUsed);
      if (parseFloat(sugarUsed) > 0) pendingDeductions['Sugar'] = parseFloat(sugarUsed);
      if (parseFloat(yeastUsed) > 0) pendingDeductions['Yeast'] = parseFloat(yeastUsed);
      if (parseInt(boxUsed, 10) > 0) pendingDeductions['Packing Boxes'] = parseInt(boxUsed, 10);

      let nextStatus = 'in-progress';
      let actualDeliveryDate = '';
      if (prodStatus === 'Completed') {
        nextStatus = 'completed';
        actualDeliveryDate = new Date().toISOString();
      }

      const updateData = {
        status: nextStatus,
        productionStatus: prodStatus,
        factoryNotes: factoryNotes.trim()
      };

      if (actualDeliveryDate) {
        updateData.actualDeliveryDate = actualDeliveryDate;
      }

      if (Object.keys(pendingDeductions).length > 0) {
        updateData.pendingDeductions = pendingDeductions;
      }

      await api.updateOrder(selectedOrder.id, updateData);

      setFormMsg({ type: 'success', text: 'Production updates and material deductions saved successfully!' });
      setTimeout(() => {
        setSelectedOrder(null);
      }, 1200);

    } catch (err) {
      console.error("Production update failed:", err);
      setFormMsg({ type: 'error', text: err.message || 'Update failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Active Production Queue</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Update order assembly stages, log raw materials consumption, and complete manufacturing jobs.
        </p>
      </div>

      <div className={`responsive-grid-split ${selectedOrder ? 'cols-15-15' : ''}`}>
        {/* Active Jobs list */}
        <div className="card">
          <div className="p-4 flex gap-3 flex-wrap align-center justify-between" style={{ borderBottom: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', gap: '0.25rem' }}>
              <button 
                onClick={() => { setStatusFilter('active'); setSelectedOrder(null); }}
                className="btn btn-secondary btn-sm"
                style={{
                  backgroundColor: statusFilter === 'active' ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                  color: statusFilter === 'active' ? '#ffffff' : 'var(--text-secondary)',
                  borderColor: statusFilter === 'active' ? 'var(--color-primary)' : 'var(--border-color)',
                  borderRadius: 'var(--radius-full)'
                }}
              >
                Active Queue
              </button>
              <button 
                onClick={() => { setStatusFilter('completed'); setSelectedOrder(null); }}
                className="btn btn-secondary btn-sm"
                style={{
                  backgroundColor: statusFilter === 'completed' ? 'var(--color-primary)' : 'var(--bg-tertiary)',
                  color: statusFilter === 'completed' ? '#ffffff' : 'var(--text-secondary)',
                  borderColor: statusFilter === 'completed' ? 'var(--color-primary)' : 'var(--border-color)',
                  borderRadius: 'var(--radius-full)'
                }}
              >
                Completed Jobs
              </button>
            </div>
            <DateFilter onFilterChange={(range) => setDateRange(range)} />
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Retrieving manufacturing jobs...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              {statusFilter === 'active' ? 'No active production jobs in queue.' : 'No completed jobs found for the selected dates.'}
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Salesperson</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th>{statusFilter === 'active' ? 'Est Completion' : 'Completed Date'}</th>
                    <th>Stage</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr 
                      key={order.id} 
                      onClick={() => handleOpenUpdateForm(order)}
                      style={{ 
                        cursor: 'pointer',
                        backgroundColor: selectedOrder?.id === order.id ? 'var(--color-primary-light)' : 'transparent'
                      }}
                    >
                      <td style={{ fontWeight: 600 }}>{order.companyName}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{order.salespersonName || 'N/A'}</div>
                      </td>
                      <td>{order.productType}</td>
                      <td>{order.quantity}</td>
                      <td>
                        <span className="flex align-center gap-1" style={{ fontSize: '0.85rem' }}>
                          <Clock size={14} style={{ color: 'var(--text-tertiary)' }} />
                          {order.status === 'completed' && order.actualDeliveryDate
                            ? new Date(order.actualDeliveryDate).toLocaleDateString()
                            : order.estimatedDeliveryDate 
                              ? new Date(order.estimatedDeliveryDate).toLocaleDateString() 
                              : 'Unspecified'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${order.productionStatus === 'Completed' ? 'badge-success' : 'badge-primary'}`}>
                          {order.productionStatus || 'Pending'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenUpdateForm(order);
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          {order.status === 'completed' ? 'View/Edit' : 'Update'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Production update logging form */}
        {selectedOrder && (
          <div ref={formRef} className="card p-6 flex flex-col gap-4 animate-fade-in" style={{ height: 'fit-content' }}>
            <div className="flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Log Production: {selectedOrder.companyName}</h3>
              <button onClick={() => setSelectedOrder(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ fontSize: '0.85rem' }} className="flex flex-col gap-2 mb-2">
              <div style={{ color: 'var(--text-secondary)' }}>
                {selectedOrder.productType} &bull; {selectedOrder.quantity} units &bull; Required Dispatch: {new Date(selectedOrder.dispatchDate).toLocaleDateString()}
              </div>
              {selectedOrder.comments && (
                <div style={{ padding: '0.5rem 0.75rem', backgroundColor: 'var(--color-primary-light)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-primary)' }}>
                  <strong>Client Comments / Raw Material specs:</strong> "{selectedOrder.comments}"
                </div>
              )}
            </div>

            {formMsg.text && (
              <div className={`flex align-center gap-3 p-3`} style={{
                backgroundColor: formMsg.type === 'error' ? 'var(--color-danger-light)' : 'var(--color-success-light)',
                border: `1px solid ${formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.9rem',
                color: formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
              }}>
                {formMsg.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle size={18} />}
                <span>{formMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleUpdateSubmit} className="flex flex-col gap-4">
              {/* Status Select */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Manufacturing Stage</label>
                <select 
                  className="form-control"
                  value={prodStatus}
                  onChange={(e) => setProdStatus(e.target.value)}
                  disabled={submitting}
                >
                  <option value="Pending">Pending Start</option>
                  <option value="In Progress">In Progress (Assembling)</option>
                  <option value="Packaging">Packaging stage</option>
                  <option value="Completed">Completed (Ready for Dispatch)</option>
                </select>
              </div>

              {/* Raw Materials deduction */}
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'flex', alignItem: 'center', gap: '0.25rem' }}>
                  <Database size={14} />
                  Raw Materials Allocation
                </h4>
                
                {selectedOrder.materialsDeductionLogged && selectedOrder.materialsDeductionLogged.length > 0 ? (
                  <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)', fontSize: '0.85rem' }}>
                    <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--color-success)', marginBottom: '0.25rem' }}>
                      <CheckCircle size={14} />
                      Allocated & Deducted at Approval
                    </div>
                    <p style={{ color: 'var(--text-secondary)' }}>
                      {selectedOrder.materialsDeductionLogged[0].details}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 p-3" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-tertiary)' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Wheat Flour (kg)</label>
                      <input 
                        type="number" 
                        min="0"
                        step="0.1"
                        className="form-control" 
                        value={flourUsed}
                        onChange={(e) => setFlourUsed(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Refined Sugar (kg)</label>
                      <input 
                        type="number" 
                        min="0"
                        step="0.1"
                        className="form-control" 
                        value={sugarUsed}
                        onChange={(e) => setSugarUsed(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Active Yeast (kg)</label>
                      <input 
                        type="number" 
                        min="0"
                        step="0.1"
                        className="form-control" 
                        value={yeastUsed}
                        onChange={(e) => setYeastUsed(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.75rem' }}>Cardboard Box (pcs)</label>
                      <input 
                        type="number" 
                        min="0"
                        className="form-control" 
                        value={boxUsed}
                        onChange={(e) => setBoxUsed(e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Logs & Notes</label>
                <textarea 
                  className="form-control" 
                  rows="2" 
                  placeholder="Enter logs (e.g. batch codes, oven configurations)..."
                  value={factoryNotes}
                  onChange={(e) => setFactoryNotes(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setSelectedOrder(null)} className="btn btn-secondary flex-1" disabled={submitting}>Cancel</button>
                <button type="submit" className="btn btn-primary flex-1" disabled={submitting}>Save Updates</button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
