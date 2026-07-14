import React, { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import { ClipboardList, Check, X, AlertTriangle, Calendar, FileText, Database, ShieldAlert } from 'lucide-react';

export default function FactoryDashboard() {
  const [pendingOrders, setPendingOrders] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Review Modal / Expansion State
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [actionType, setActionType] = useState(null); // 'accept' or 'reject'
  
  // Accept Form State
  const [estDeliveryDate, setEstDeliveryDate] = useState('');
  const [acceptNotes, setAcceptNotes] = useState('');
  const [requiredMaterials, setRequiredMaterials] = useState([]);
  const [addMatName, setAddMatName] = useState('');
  const [addMatQty, setAddMatQty] = useState('');

  // Reject Form State
  const [rejectionReason, setRejectionReason] = useState('Insufficient Raw Materials');
  const [rejectNotes, setRejectNotes] = useState('');
  
  const [submitting, setSubmitting] = useState(false);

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
        const pending = ordersList.filter(o => o.status === 'pending');
        setPendingOrders(pending);

        const inventoryList = await api.getInventory();
        setInventory(inventoryList);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching factory data:", error);
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);

    return () => clearInterval(interval);
  }, []);

  const getEstimatedMaterialNeed = (productType, qty) => {
    // Basic recipe helper for stock check displays
    switch (productType) {
      case 'Bakery':
        return [
          { name: 'Wheat Flour', amount: qty * 0.5, unit: 'kg' },
          { name: 'Sugar', amount: qty * 0.1, unit: 'kg' }, // database seeds sugar as 'Sugar'
          { name: 'Yeast', amount: qty * 0.02, unit: 'kg' }, // database seeds yeast as 'Yeast'
          { name: 'Packing Boxes', amount: Math.ceil(qty / 10), unit: 'pcs' } // database seeds cardboard box as 'Packing Boxes'
        ];
      case 'Food Products':
        return [
          { name: 'Wheat Flour', amount: qty * 0.3, unit: 'kg' },
          { name: 'Sugar', amount: qty * 0.15, unit: 'kg' },
          { name: 'Packing Boxes', amount: Math.ceil(qty / 12), unit: 'pcs' }
        ];
      default: // B2B / Resell
        return [
          { name: 'Wheat Flour', amount: qty * 0.8, unit: 'kg' },
          { name: 'Packing Boxes', amount: Math.ceil(qty / 5), unit: 'pcs' }
        ];
    }
  };

  const checkStockSufficiency = (order) => {
    const requirements = getEstimatedMaterialNeed(order.productType, order.quantity);
    let isSufficient = true;
    const checks = requirements.map((req) => {
      // Find matching item in inventory, trying case-insensitive or name contains match
      const invItem = inventory.find((i) => i.name.toLowerCase().includes(req.name.toLowerCase()));
      const stock = invItem ? invItem.quantity : 0;
      const pass = stock >= req.amount;
      if (!pass) isSufficient = false;
      return { ...req, stock, pass };
    });
    return { isSufficient, checks };
  };

  const handleReviewOrder = (order) => {
    setSelectedOrder(order);
    setActionType(null);
    setEstDeliveryDate('');
    setAcceptNotes('');
    setRejectionReason('Insufficient Raw Materials');
    setRejectNotes('');
    setRequiredMaterials([]);
    setAddMatName('');
    setAddMatQty('');
  };

  const checkMaterialSufficiency = () => {
    let allSufficient = true;
    requiredMaterials.forEach(mat => {
      const invItem = inventory.find(i => i.name.toLowerCase().includes(mat.name.toLowerCase()));
      const available = invItem ? invItem.quantity : 0;
      if (available < mat.quantity) {
        allSufficient = false;
      }
    });
    return allSufficient;
  };

  const handleStartAccept = () => {
    setActionType('accept');
    const estimates = getEstimatedMaterialNeed(selectedOrder.productType, selectedOrder.quantity);
    setRequiredMaterials(estimates.map(e => ({
      name: e.name,
      quantity: e.amount,
      unit: e.unit
    })));
  };

  const handleAcceptSubmit = async (e) => {
    e.preventDefault();
    if (!estDeliveryDate) return;
    if (!checkMaterialSufficiency()) {
      alert("Cannot approve: Insufficient raw materials in stock.");
      return;
    }

    setSubmitting(true);
    try {
      const pendingDeductions = {};
      requiredMaterials.forEach(mat => {
        if (mat.quantity > 0) {
          const invItem = inventory.find(i => i.name.toLowerCase().includes(mat.name.toLowerCase()));
          const exactName = invItem ? invItem.name : mat.name;
          pendingDeductions[exactName] = parseFloat(mat.quantity);
        }
      });

      // Update order status via API - backend triggers handle notifications and logs automatically
      await api.updateOrder(selectedOrder.id, {
        status: 'accepted',
        productionStatus: 'Pending',
        estimatedDeliveryDate: estDeliveryDate,
        factoryNotes: acceptNotes.trim(),
        pendingDeductions
      });

      setSelectedOrder(null);
    } catch (err) {
      console.error("Accepting order failed:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      // Update order status via API - backend triggers handle notifications and logs automatically
      await api.updateOrder(selectedOrder.id, {
        status: 'rejected',
        rejectionReason,
        factoryNotes: rejectNotes.trim()
      });

      setSelectedOrder(null);
    } catch (err) {
      console.error("Rejecting order failed:", err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Factory Review Console</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Evaluate incoming order specifications, check raw materials stock compatibility, and accept/reject orders.
        </p>
      </div>

      <div className={`responsive-grid-split ${selectedOrder ? 'cols-1-1' : ''}`}>
        {/* Pending list */}
        <div className="card">
          <div className="p-4" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <ClipboardList size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Incoming Order Queue ({pendingOrders.length})</h3>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Subscribing to incoming orders...
            </div>
          ) : pendingOrders.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              No pending orders requiring factory review.
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Company</th>
                    <th>Product</th>
                    <th>Qty</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingOrders.map((order) => (
                    <tr 
                      key={order.id} 
                      onClick={() => handleReviewOrder(order)} 
                      style={{ 
                        cursor: 'pointer',
                        backgroundColor: selectedOrder?.id === order.id ? 'var(--color-primary-light)' : 'transparent'
                      }}
                    >
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{order.id.substring(0, 5)}</td>
                      <td style={{ fontWeight: 600 }}>{order.companyName}</td>
                      <td><span className="badge badge-secondary">{order.productType}</span></td>
                      <td>{order.quantity} units</td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReviewOrder(order);
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Selected order review details panel */}
        {selectedOrder && (
          <div ref={formRef} className="card p-6 flex flex-col gap-5 animate-fade-in" style={{ height: 'fit-content' }}>
            <div className="flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Review Order #{selectedOrder.id.substring(0, 7)}</h3>
              <button onClick={() => setSelectedOrder(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem' }}>
                <X size={16} />
              </button>
            </div>

            {/* Client card summary */}
            <div style={{ fontSize: '0.85rem' }} className="flex flex-col gap-2">
              <div>
                <div style={{ fontWeight: 700, fontSize: '1rem', marginBottom: '2px' }}>{selectedOrder.companyName}</div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {selectedOrder.productType} &bull; {selectedOrder.quantity} units &bull; Required Dispatch: {new Date(selectedOrder.dispatchDate).toLocaleDateString()}
                </div>
              </div>
              {selectedOrder.comments && (
                <div style={{ padding: '0.5rem 0.75rem', backgroundColor: 'var(--color-primary-light)', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--color-primary)' }}>
                  <strong>Client Comments / Raw Material specs:</strong> "{selectedOrder.comments}"
                </div>
              )}
            </div>

            {/* Inventory stock checklist display */}
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', marginBottom: '0.5rem', display: 'flex', alignItem: 'center', gap: '0.25rem' }}>
                <Database size={14} />
                Raw Materials Compatibility Check
              </h4>
              
              <div className="flex flex-col gap-2" style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.75rem', backgroundColor: 'var(--bg-tertiary)' }}>
                {checkStockSufficiency(selectedOrder).checks.map((check, idx) => (
                  <div key={idx} className="flex justify-between align-center" style={{ fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 600 }}>{check.name}</span>
                    <span style={{ color: check.pass ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 600 }}>
                      Req: {check.amount} {check.unit} (In Stock: {check.stock} {check.unit})
                    </span>
                  </div>
                ))}
                
                <div style={{
                  marginTop: '0.5rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid var(--border-color)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  fontSize: '0.85rem',
                  color: checkStockSufficiency(selectedOrder).isSufficient ? 'var(--color-success)' : 'var(--color-danger)',
                  fontWeight: 700
                }}>
                  {checkStockSufficiency(selectedOrder).isSufficient ? (
                    <>
                      <Check size={16} />
                      Sufficient materials available in stock.
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={16} />
                      Insufficient raw materials! Restock needed.
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Actions triggers */}
            {!actionType ? (
              <div className="flex gap-3">
                <button 
                  onClick={() => setActionType('reject')} 
                  className="btn btn-danger flex-1"
                  style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <X size={16} />
                  Reject Order
                </button>
                <button 
                  onClick={handleStartAccept} 
                  className="btn btn-success flex-1"
                  style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
                >
                  <Check size={16} />
                  Accept Order
                </button>
              </div>
            ) : actionType === 'accept' ? (
              <form onSubmit={handleAcceptSubmit} className="flex flex-col gap-4 animate-fade-in" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Estimated Completion Date</label>
                  <input 
                    type="date" 
                    required 
                    className="form-control"
                    value={estDeliveryDate}
                    onChange={(e) => setEstDeliveryDate(e.target.value)}
                    disabled={submitting}
                  />
                </div>

                {/* Material Requirements Input */}
                <div style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '1rem', backgroundColor: 'var(--bg-tertiary)' }} className="flex flex-col gap-3">
                  <h4 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Database size={14} />
                    Allocate Raw Materials
                  </h4>

                  {/* Allocated materials list */}
                  <div className="flex flex-col gap-2">
                    {requiredMaterials.map((mat, index) => {
                      const invItem = inventory.find(i => i.name.toLowerCase().includes(mat.name.toLowerCase()));
                      const available = invItem ? invItem.quantity : 0;
                      const isSufficient = available >= mat.quantity;

                      return (
                        <div key={index} className="flex align-center justify-between gap-2 p-2 card" style={{ backgroundColor: 'var(--bg-secondary)', fontSize: '0.85rem', margin: 0 }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                            <span style={{ fontWeight: 700 }}>{mat.name} ({mat.unit})</span>
                            <span style={{ fontSize: '0.75rem', color: isSufficient ? 'var(--color-success)' : 'var(--color-danger)' }}>
                              Available: {available.toLocaleString()} {mat.unit}
                            </span>
                          </div>
                          <div className="flex align-center gap-2">
                            <input 
                              type="number"
                              min="0.1"
                              step="0.1"
                              required
                              className="form-control"
                              style={{ width: '80px', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }}
                              value={mat.quantity}
                              onChange={(e) => {
                                const val = parseFloat(e.target.value) || 0;
                                setRequiredMaterials(prev => prev.map((m, i) => i === index ? { ...m, quantity: val } : m));
                              }}
                            />
                            <button 
                              type="button" 
                              onClick={() => setRequiredMaterials(prev => prev.filter((_, i) => i !== index))}
                              className="btn btn-danger btn-sm"
                              style={{ padding: '0.25rem 0.5rem' }}
                            >
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Add New Material to List */}
                  <div className="flex gap-2 align-center">
                    <select 
                      className="form-control"
                      style={{ flex: 1, padding: '0.375rem 0.5rem', fontSize: '0.85rem' }}
                      value={addMatName}
                      onChange={(e) => setAddMatName(e.target.value)}
                    >
                      <option value="">-- Add Material --</option>
                      {inventory
                        .filter(inv => !requiredMaterials.some(rm => rm.name.toLowerCase().includes(inv.name.toLowerCase())))
                        .map(inv => (
                          <option key={inv.id} value={inv.name}>{inv.name}</option>
                        ))
                      }
                    </select>
                    <input 
                      type="number"
                      min="0.1"
                      step="0.1"
                      className="form-control"
                      placeholder="Qty"
                      style={{ width: '70px', padding: '0.375rem 0.5rem', fontSize: '0.85rem' }}
                      value={addMatQty}
                      onChange={(e) => setAddMatQty(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => {
                        if (!addMatName || !addMatQty || parseFloat(addMatQty) <= 0) return;
                        const invItem = inventory.find(i => i.name === addMatName);
                        setRequiredMaterials(prev => [...prev, {
                          name: addMatName,
                          quantity: parseFloat(addMatQty),
                          unit: invItem ? invItem.unit : 'kg'
                        }]);
                        setAddMatName('');
                        setAddMatQty('');
                      }}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '0.4rem 0.8rem' }}
                    >
                      Add
                    </button>
                  </div>
                </div>

                {!checkMaterialSufficiency() && (
                  <div className="flex align-center gap-2 p-2" style={{ backgroundColor: 'var(--color-danger-light)', border: '1px solid var(--color-danger)', color: 'var(--color-danger)', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', fontWeight: 600 }}>
                    <AlertTriangle size={14} />
                    Cannot approve: Insufficient raw materials in stock.
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Notes for Office / Sales</label>
                  <textarea 
                    className="form-control" 
                    placeholder="Enter production scheduling notes..."
                    rows="3"
                    value={acceptNotes}
                    onChange={(e) => setAcceptNotes(e.target.value)}
                    disabled={submitting}
                  />
                </div>
                
                <div className="flex gap-2">
                  <button type="button" onClick={() => setActionType(null)} className="btn btn-secondary btn-sm flex-1">Back</button>
                  <button type="submit" disabled={submitting || !checkMaterialSufficiency()} className="btn btn-success btn-sm flex-1">Confirm Approval</button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRejectSubmit} className="flex flex-col gap-4 animate-fade-in" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Structured Rejection Reason</label>
                  <select 
                    className="form-control"
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    disabled={submitting}
                  >
                    <option value="Insufficient Raw Materials">Insufficient Raw Materials</option>
                    <option value="Capacity Full">Capacity Full</option>
                    <option value="Dispatch Date Unachievable">Dispatch Date Unachievable</option>
                    <option value="Custom Packaging Unavailable">Custom Packaging Unavailable</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Detailed Explanation</label>
                  <textarea 
                    className="form-control" 
                    placeholder="Provide additional details regarding the rejection..."
                    rows="3"
                    required
                    value={rejectNotes}
                    onChange={(e) => setRejectNotes(e.target.value)}
                    disabled={submitting}
                  />
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setActionType(null)} className="btn btn-secondary btn-sm flex-1">Back</button>
                  <button type="submit" disabled={submitting} className="btn btn-danger btn-sm flex-1">Confirm Rejection</button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
