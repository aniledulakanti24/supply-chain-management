import React, { useState, useEffect } from 'react';
import api from '../../utils/api';
import { FileSpreadsheet, Filter, Search, ShieldCheck, RefreshCw, Calendar, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function AuditLogs() {
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('All');

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        const list = await api.getAuditLogs();
        list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        setLogs(list);
        setLoading(false);
      } catch (error) {
        console.error("Audit log fetching failure:", error);
        setLoading(false);
      }
    };

    fetchAuditLogs();
    const interval = setInterval(fetchAuditLogs, 5000);

    return () => clearInterval(interval);
  }, []);

  const getActionColor = (action) => {
    switch (action) {
      case 'CREATE': return 'badge-success';
      case 'ACCEPT': return 'badge-primary';
      case 'REJECT': return 'badge-danger';
      case 'TASK_ASSIGN': return 'badge-secondary';
      case 'LOGISTICS_SHIP': return 'badge-primary';
      case 'DELIVERY_CONFIRM': return 'badge-success';
      default: return 'badge-secondary';
    }
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch = log.orderId?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          log.editor?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          log.newValue?.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesAction = actionFilter === 'All' || log.action === actionFilter;

    return matchesSearch && matchesAction;
  });

  const exportToCSV = () => {
    if (filteredLogs.length === 0) return;
    
    const headers = ['Log ID', 'Order ID', 'Action', 'Target Field', 'Old Value', 'New Value', 'Editor', 'Timestamp'];
    const rows = filteredLogs.map(log => [
      log.id,
      log.orderId || 'N/A',
      log.action,
      log.field || 'N/A',
      log.oldValue || 'N/A',
      log.newValue || 'N/A',
      log.editor,
      log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `audit_log_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div className="flex justify-between align-center flex-wrap gap-4">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Chronological Audit Log</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            System-wide transaction tracing. Monitor order creation, status alterations, and operator overrides.
          </p>
        </div>
        <button 
          onClick={exportToCSV} 
          className="btn btn-secondary"
          disabled={filteredLogs.length === 0}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <FileSpreadsheet size={18} />
          Export CSV Summary
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card p-4 flex flex-col md-flex-row gap-4" style={{ backgroundColor: 'var(--bg-secondary)' }}>
        <div className="flex flex-1 gap-3" style={{ flexWrap: 'wrap' }}>
          
          {/* Search Box */}
          <div style={{ position: 'relative', flex: '1 1 300px' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }}>
              <Search size={18} />
            </span>
            <input 
              type="text" 
              className="form-control"
              placeholder="Search by Order ID, Editor Email, or description..."
              style={{ paddingLeft: '2.5rem' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Action Filter */}
          <div className="flex align-center gap-2">
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              <Filter size={14} />
              Action:
            </span>
            <select 
              className="form-control"
              style={{ width: 'auto', padding: '0.4rem 1.5rem 0.4rem 0.75rem', fontSize: '0.85rem' }}
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="All">All Actions</option>
              <option value="CREATE">CREATE</option>
              <option value="ACCEPT">ACCEPT</option>
              <option value="REJECT">REJECT</option>
              <option value="TASK_ASSIGN">TASK_ASSIGN</option>
              <option value="LOGISTICS_SHIP">LOGISTICS_SHIP</option>
              <option value="DELIVERY_CONFIRM">DELIVERY_CONFIRM</option>
              <option value="INVENTORY_RESTOCK">INVENTORY_RESTOCK</option>
            </select>
          </div>

        </div>
      </div>

      {/* Logs Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            Retrieving system log records...
          </div>
        ) : filteredLogs.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            No audit records matching search criteria.
          </div>
        ) : (
          <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Order Reference</th>
                  <th>Description / Change details</th>
                  <th>User Editor</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className={`badge ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td>
                      {log.orderId && log.orderId.startsWith('user_') ? (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>User doc creation</span>
                      ) : log.orderId === 'INVENTORY_CREATE' ? (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Inventory add</span>
                      ) : log.orderId ? (
                        <button
                          onClick={() => navigate(`/sales/orders/${log.orderId}`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-primary)',
                            fontFamily: 'monospace',
                            fontWeight: 700,
                            cursor: 'pointer',
                            padding: 0
                          }}
                        >
                          #{log.orderId.substring(0, 7)}
                        </button>
                      ) : (
                        <span style={{ color: 'var(--text-tertiary)' }}>N/A</span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{log.newValue}</div>
                      {log.oldValue && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                          Old: <span style={{ textDecoration: 'line-through' }}>{log.oldValue}</span>
                        </div>
                      )}
                    </td>
                    <td>
                      <span className="flex align-center gap-1" style={{ fontSize: '0.85rem' }}>
                        <User size={12} style={{ color: 'var(--text-tertiary)' }} />
                        {log.editor}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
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
