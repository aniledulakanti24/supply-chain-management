import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { Package, Plus, Edit3, ArrowUpCircle, AlertTriangle, CheckCircle, Database, Clipboard, Calendar } from 'lucide-react';
import DateFilter from '../../components/DateFilter';

export default function OfficeInventory() {
  const [inventory, setInventory] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search & Date range filter states
  const [dateRange, setDateRange] = useState({ startDate: null, endDate: null });

  // Create New Material State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newMatName, setNewMatName] = useState('');
  const [newMatQty, setNewMatQty] = useState('');
  const [newMatUnit, setNewMatUnit] = useState('kg');
  const [newMatLimit, setNewMatLimit] = useState('');
  
  // Restock State
  const [selectedItem, setSelectedItem] = useState(null);
  const [restockQty, setRestockQty] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  const fetchInventory = async () => {
    try {
      const [list, logs] = await Promise.all([
        api.getInventory(),
        api.getAuditLogs()
      ]);
      list.sort((a, b) => a.name.localeCompare(b.name));
      setInventory(list);
      setAuditLogs(logs);
      setLoading(false);
    } catch (error) {
      console.error("Error reading inventory database:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
    const interval = setInterval(fetchInventory, 5000);

    return () => clearInterval(interval);
  }, []);

  const inventoryLogs = auditLogs.filter((log) => {
    // 1. Action check
    const isInventoryAction = ['INVENTORY_CREATE', 'INVENTORY_RESTOCK', 'CLOUD_FUNCTION_DEDUCT'].includes(log.action);
    if (!isInventoryAction) return false;

    // 2. Date check
    if (!dateRange.startDate && !dateRange.endDate) return true;
    const logDate = new Date(log.timestamp);
    if (dateRange.startDate && logDate < dateRange.startDate) return false;
    if (dateRange.endDate && logDate > dateRange.endDate) return false;
    return true;
  });

  const handleCreateMaterial = async (e) => {
    e.preventDefault();
    if (!newMatName || !newMatQty || !newMatLimit) {
      setFormMsg({ type: 'error', text: 'All fields are required.' });
      return;
    }

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      await api.createMaterial(
        newMatName.trim(),
        parseFloat(newMatQty),
        newMatUnit,
        parseFloat(newMatLimit)
      );

      setNewMatName('');
      setNewMatQty('');
      setNewMatLimit('');
      setShowAddForm(false);
      setFormMsg({ type: 'success', text: 'New material registered successfully.' });
      fetchInventory();
    } catch (err) {
      console.error("Error adding material document:", err);
      setFormMsg({ type: 'error', text: err.message || 'Failed to create material record.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockQty || parseFloat(restockQty) <= 0) return;

    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      const addition = parseFloat(restockQty);
      await api.restockMaterial(selectedItem.id, addition);

      setSelectedItem(null);
      setRestockQty('');
      setFormMsg({ type: 'success', text: 'Material stock replenished successfully!' });
      fetchInventory();
    } catch (err) {
      console.error("Restocking error:", err);
      setFormMsg({ type: 'error', text: 'Restocking update failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div className="flex justify-between align-center flex-wrap gap-4">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Raw Materials Inventory</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Manage warehouse ingredients, track live material consumption, and log replenishment.
          </p>
        </div>
        <button 
          onClick={() => setShowAddForm(!showAddForm)} 
          className="btn btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} />
          {showAddForm ? 'Close Intake Form' : 'Register New Material'}
        </button>
      </div>

      {/* Alert Feedbacks */}
      {formMsg.text && (
        <div className={`flex align-center gap-3 p-3`} style={{
          backgroundColor: formMsg.type === 'error' ? 'var(--color-danger-light)' : 'var(--color-success-light)',
          border: `1px solid ${formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.9rem',
          color: formMsg.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
        }}>
          {formMsg.type === 'error' ? <AlertTriangle size={18} /> : <CheckCircle size={18} />}
          <span>{formMsg.text}</span>
        </div>
      )}

      {/* Subpanels */}
      <div className={`responsive-grid-split ${showAddForm || selectedItem ? 'cols-18-12' : ''}`}>
        
        {/* Inventory List grid */}
        <div className="card">
          <div className="p-4" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <Database size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Ingredients Database</h3>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Connecting to warehouse stocks...
            </div>
          ) : inventory.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              No inventory records. Please register a material.
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Material Name</th>
                    <th>Current Stock</th>
                    <th>Safety Limit</th>
                    <th>Alert Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => {
                    const isLowStock = item.quantity <= item.lowStockAlert;
                    return (
                      <tr 
                        key={item.id}
                        style={{
                          backgroundColor: selectedItem?.id === item.id ? 'var(--color-primary-light)' : 'transparent'
                        }}
                      >
                        <td style={{ fontWeight: 600 }}>{item.name}</td>
                        <td style={{ fontWeight: 700 }}>
                          {item.quantity?.toLocaleString()} {item.unit}
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {item.lowStockAlert?.toLocaleString()} {item.unit}
                        </td>
                        <td>
                          {isLowStock ? (
                            <span className="badge badge-danger" style={{ display: 'inline-flex', gap: '0.25rem', alignItems: 'center' }}>
                              <AlertTriangle size={10} />
                              Low Stock Alert
                            </span>
                          ) : (
                            <span className="badge badge-success">Sufficient</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            onClick={() => { setSelectedItem(item); setShowAddForm(false); }}
                            className="btn btn-secondary btn-sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                          >
                            <ArrowUpCircle size={14} />
                            Restock
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Dynamic Panels */}
        {showAddForm && (
          <div className="card p-6 flex flex-col gap-4 animate-fade-in" style={{ height: 'fit-content' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Register Material</h3>
            <form onSubmit={handleCreateMaterial} className="flex flex-col gap-4">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Material Name</label>
                <input 
                  type="text" 
                  required 
                  className="form-control" 
                  placeholder="Wheat Flour"
                  value={newMatName}
                  onChange={(e) => setNewMatName(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Initial Qty</label>
                  <input 
                    type="number" 
                    min="0"
                    step="0.1"
                    required 
                    className="form-control" 
                    placeholder="1000"
                    value={newMatQty}
                    onChange={(e) => setNewMatQty(e.target.value)}
                    disabled={submitting}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Unit</label>
                  <select 
                    className="form-control"
                    value={newMatUnit}
                    onChange={(e) => setNewMatUnit(e.target.value)}
                    disabled={submitting}
                  >
                    <option value="kg">kg (Kilogram)</option>
                    <option value="pcs">pcs (Pieces)</option>
                    <option value="liters">liters (Liters)</option>
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Low Stock Threshold</label>
                <input 
                  type="number" 
                  min="0"
                  step="0.1"
                  required 
                  className="form-control" 
                  placeholder="200"
                  value={newMatLimit}
                  onChange={(e) => setNewMatLimit(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={submitting}
                style={{ width: '100%', marginTop: '0.5rem' }}
              >
                {submitting ? 'Registering...' : 'Add Material'}
              </button>
            </form>
          </div>
        )}

        {selectedItem && (
          <div className="card p-6 flex flex-col gap-4 animate-fade-in" style={{ height: 'fit-content' }}>
            <div className="flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Restock: {selectedItem.name}</h3>
              <button onClick={() => setSelectedItem(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem' }}>
                <X size={14} />
              </button>
            </div>
            
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Current Level: <strong>{selectedItem.quantity} {selectedItem.unit}</strong>
            </p>

            <form onSubmit={handleRestockSubmit} className="flex flex-col gap-4">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Replenish Quantity ({selectedItem.unit})</label>
                <input 
                  type="number" 
                  min="0.1"
                  step="0.1"
                  required 
                  className="form-control" 
                  placeholder="500"
                  value={restockQty}
                  onChange={(e) => setRestockQty(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setSelectedItem(null)} className="btn btn-secondary flex-1" disabled={submitting}>Cancel</button>
                <button type="submit" className="btn btn-primary flex-1" disabled={submitting}>Replenish</button>
              </div>
            </form>
          </div>
        )}

      </div>

      {/* Stock Logs Audit History Card */}
      <div className="card mt-6">
        <div className="p-4 flex gap-3 flex-wrap align-center justify-between" style={{ borderBottom: '1px solid var(--border-color)' }}>
          <div className="flex align-center gap-2" style={{ fontWeight: 700 }}>
            <Clipboard size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Stock Logs & Update History</h3>
          </div>
          <DateFilter onFilterChange={(range) => setDateRange(range)} />
        </div>

        {inventoryLogs.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            No stock updates recorded for the selected dates.
          </div>
        ) : (
          <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action Type</th>
                  <th>Audit Description</th>
                  <th>Operator</th>
                </tr>
              </thead>
              <tbody>
                {inventoryLogs.map((log) => {
                  let badge = <span className="badge badge-secondary">{log.action}</span>;
                  let description = log.newValue;
                  if (log.action === 'INVENTORY_RESTOCK') {
                    badge = <span className="badge badge-success">Replenish</span>;
                    description = `Restocked item quantity (ID: ${log.orderId}). Updated from ${log.oldValue} to ${log.newValue}`;
                  } else if (log.action === 'CLOUD_FUNCTION_DEDUCT') {
                    badge = <span className="badge badge-danger">Deduction</span>;
                    description = `Deducted for Order #${log.orderId?.substring(0, 7)}: ${log.newValue}`;
                  } else if (log.action === 'INVENTORY_CREATE') {
                    badge = <span className="badge badge-primary">Registration</span>;
                  }

                  return (
                    <tr key={log.id}>
                      <td style={{ fontSize: '0.85rem' }}>
                        {new Date(log.timestamp).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                      </td>
                      <td>{badge}</td>
                      <td style={{ fontSize: '0.85rem', fontWeight: 500 }}>{description}</td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{log.editor}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
