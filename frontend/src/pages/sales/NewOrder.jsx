import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../utils/api';
import { ClipboardCheck, Upload, AlertCircle, CheckCircle, FileText } from 'lucide-react';

export default function NewOrder() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Form State
  const [clientName, setClientName] = useState('');
  const [clientMobile, setClientMobile] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [productType, setProductType] = useState('B2B');
  const [quantity, setQuantity] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const [amount, setAmount] = useState('');
  const [comments, setComments] = useState('');
  const [salespersonName, setSalespersonName] = useState(currentUser?.displayName || currentUser?.email || '');
  const [piFile, setPiFile] = useState(null);

  // Status State
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setPiFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!clientName || !clientMobile || !clientEmail || !companyName || !quantity || !dispatchDate || !amount) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    setSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      const formData = new FormData();
      formData.append('clientName', clientName.trim());
      formData.append('clientMobile', clientMobile.trim());
      formData.append('clientEmail', clientEmail.toLowerCase().trim());
      formData.append('companyName', companyName.trim());
      formData.append('productType', productType);
      formData.append('quantity', parseInt(quantity, 10));
      formData.append('dispatchDate', dispatchDate);
      formData.append('amount', parseFloat(amount));
      formData.append('priority', 'Normal');
      formData.append('comments', comments.trim());
      formData.append('salespersonName', salespersonName.trim());
      if (piFile) {
        formData.append('piFile', piFile);
      }

      await api.createOrder(formData);

      setMessage({ type: 'success', text: 'Order submitted successfully! Redirecting...' });
      
      setTimeout(() => {
        navigate('/sales/orders');
      }, 1500);

    } catch (err) {
      console.error("Order creation failed:", err);
      setMessage({ type: 'error', text: err.message || 'Failed to submit order.' });
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6" style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>New Client Order intake</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Enter client details, order requirements, and upload the Proforma Invoice.
        </p>
      </div>

      {message.text && (
        <div className={`flex align-center gap-3 p-4`} style={{
          backgroundColor: message.type === 'error' ? 'var(--color-danger-light)' : 'var(--color-success-light)',
          border: `1px solid ${message.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
          borderRadius: 'var(--radius-sm)',
          fontSize: '0.95rem',
          color: message.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'
        }}>
          {message.type === 'error' ? <AlertCircle size={20} /> : <CheckCircle size={20} />}
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 flex flex-col gap-6">
        {/* Company & Product details */}
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>
            1. B2B Client Details
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Company Name</label>
              <input 
                type="text" 
                required 
                className="form-control" 
                placeholder="Apex Food Labs"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contact Name</label>
              <input 
                type="text" 
                required 
                className="form-control" 
                placeholder="Jane Smith"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contact Mobile</label>
              <input 
                type="tel" 
                required 
                className="form-control" 
                placeholder="+1 555-0199"
                value={clientMobile}
                onChange={(e) => setClientMobile(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contact Email</label>
              <input 
                type="email" 
                required 
                className="form-control" 
                placeholder="jane@apex.com"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Salesperson Name</label>
              <input 
                type="text" 
                required 
                className="form-control" 
                placeholder="John Doe"
                value={salespersonName}
                onChange={(e) => setSalespersonName(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>
        </div>

        {/* Order specs */}
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>
            2. Order Requirements
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Product Category</label>
              <select 
                className="form-control"
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                disabled={submitting}
              >
                <option value="B2B">B2B Raw Material</option>
                <option value="Resell">Resell Finished Products</option>
                <option value="Bakery">Bakery Items</option>
                <option value="Food Products">Packaged Food Products</option>
                <option value="Others">Others</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Quantity (Units)</label>
              <input 
                type="number" 
                min="1"
                required 
                className="form-control" 
                placeholder="500"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contract Amount ($)</label>
              <input 
                type="number" 
                min="0.01" 
                step="0.01"
                required 
                className="form-control" 
                placeholder="15000.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Requested Dispatch Date</label>
              <input 
                type="date" 
                required 
                className="form-control" 
                value={dispatchDate}
                onChange={(e) => setDispatchDate(e.target.value)}
                disabled={submitting}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
              <label className="form-label">Special Comments / Raw Materials Details</label>
              <textarea 
                className="form-control" 
                placeholder="Enter raw material specifications, e.g. 'he want mv 25% and Allulose'..."
                rows="3"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                disabled={submitting}
              />
            </div>
          </div>
        </div>

        {/* PI Upload */}
        <div>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem', color: 'var(--color-primary)' }}>
            3. Document Attachment
          </h3>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Proforma Invoice (PI)</label>
            <div style={{
              border: '2px dashed var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              padding: '2rem',
              textAlign: 'center',
              cursor: 'pointer',
              position: 'relative',
              backgroundColor: 'var(--bg-tertiary)',
              transition: 'border-color var(--transition-fast)'
            }} className="pi-dropzone">
              <input 
                type="file" 
                accept=".pdf,.doc,.docx,.jpg,.png"
                onChange={handleFileChange}
                style={{
                  position: 'absolute',
                  inset: 0,
                  opacity: 0,
                  cursor: 'pointer'
                }}
                disabled={submitting}
              />
              <div className="flex flex-col align-center gap-2">
                <Upload size={32} style={{ color: 'var(--text-secondary)' }} />
                {piFile ? (
                  <div>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{piFile.name}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>
                      ({(piFile.size / 1024).toFixed(1)} KB) - Click to replace file
                    </span>
                  </div>
                ) : (
                  <div>
                    <span style={{ fontWeight: 600 }}>Click to choose a Proforma Invoice</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block' }}>
                      Supports PDF, DOC, PNG, JPG up to 10MB
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem', marginTop: '1rem' }}>
          <button 
            type="button" 
            className="btn btn-secondary"
            onClick={() => navigate('/sales/orders')}
            disabled={submitting}
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={submitting}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <ClipboardCheck size={18} />
            {submitting ? 'Submitting Order...' : 'Submit Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
