import React, { useState, useEffect, useRef } from 'react';
import api from '../../utils/api';
import { ClipboardList, UserCheck, Star, Calendar, Save, CheckCircle, AlertOctagon } from 'lucide-react';

export default function TaskQueueManagement() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Selection and update state
  const [selectedTask, setSelectedTask] = useState(null);
  const [assignedTo, setAssignedTo] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [dispatchDate, setDispatchDate] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState({ type: '', text: '' });

  const formRef = useRef(null);

  useEffect(() => {
    if (selectedTask && formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedTask]);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const list = await api.getOrders();
        const activeList = list.filter(o => ['accepted', 'in-progress'].includes(o.status));
        // Sort: Critical/High priorities first, then soonest dispatch date
        activeList.sort((a, b) => {
          const priorityScore = { 'Critical': 3, 'High': 2, 'Normal': 1 };
          const scoreA = priorityScore[a.priority || 'Normal'] || 1;
          const scoreB = priorityScore[b.priority || 'Normal'] || 1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return new Date(a.dispatchDate) - new Date(b.dispatchDate);
        });
        setTasks(activeList);
        setLoading(false);
      } catch (error) {
        console.error("Error subscribing to active tasks:", error);
        setLoading(false);
      }
    };

    fetchTasks();
    const interval = setInterval(fetchTasks, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleSelectTask = (task) => {
    setSelectedTask(task);
    setAssignedTo(task.assignedTo || '');
    setPriority(task.priority || 'Normal');
    // Format dispatchDate to YYYY-MM-DD
    let formattedDate = '';
    if (task.dispatchDate) {
      formattedDate = new Date(task.dispatchDate).toISOString().substring(0, 10);
    }
    setDispatchDate(formattedDate);
    setFormMsg({ type: '', text: '' });
  };

  const handleUpdateTask = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormMsg({ type: '', text: '' });

    try {
      await api.updateOrder(selectedTask.id, {
        assignedTo: assignedTo.trim(),
        priority,
        dispatchDate
      });

      setFormMsg({ type: 'success', text: 'Task assignment and priority changes saved!' });
      
      setTimeout(() => {
        setSelectedTask(null);
      }, 1200);

    } catch (err) {
      console.error("Task update failure:", err);
      setFormMsg({ type: 'error', text: 'Failed to update task configuration.' });
    } finally {
      setSubmitting(false);
    }
  };

  const getPriorityBadge = (prio) => {
    switch (prio) {
      case 'Critical': return <span className="badge badge-danger">Critical</span>;
      case 'High': return <span className="badge badge-warning">High</span>;
      default: return <span className="badge badge-primary">Normal</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Title */}
      <div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Factory Task Queue</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Assign jobs to operators, configure task urgency priorities, and adjust dispatch schedules.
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
          {formMsg.type === 'error' ? <AlertOctagon size={18} /> : <CheckCircle size={18} />}
          <span>{formMsg.text}</span>
        </div>
      )}

      {/* Panels */}
      <div className={`responsive-grid-split ${selectedTask ? 'cols-18-12' : ''}`}>
        
        {/* Active queue list */}
        <div className="card">
          <div className="p-4" style={{ borderBottom: '1px solid var(--border-color)', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
            <ClipboardList size={18} style={{ color: 'var(--color-primary)' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Task Queue Log</h3>
          </div>

          {loading ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              Subscribing to active jobs...
            </div>
          ) : tasks.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
              No manufacturing tasks scheduled.
            </div>
          ) : (
            <div className="table-container" style={{ margin: 0, border: 'none', borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Job ID</th>
                    <th>Company</th>
                    <th>Product</th>
                    <th>Priority</th>
                    <th>Assigned Operator</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <tr 
                      key={task.id}
                      onClick={() => handleSelectTask(task)}
                      style={{
                        cursor: 'pointer',
                        backgroundColor: selectedTask?.id === task.id ? 'var(--color-primary-light)' : 'transparent'
                      }}
                    >
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>#{task.id.substring(0, 5)}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{task.companyName}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Due: {new Date(task.dispatchDate).toLocaleDateString()}</div>
                      </td>
                      <td><span className="badge badge-secondary">{task.productType}</span></td>
                      <td>{getPriorityBadge(task.priority)}</td>
                      <td style={{ fontWeight: 600 }}>
                        {task.assignedTo ? (
                          <span className="flex align-center gap-1">
                            <UserCheck size={14} style={{ color: 'var(--color-success)' }} />
                            {task.assignedTo}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-tertiary)', fontStyle: 'italic' }}>Unassigned</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectTask(task);
                          }}
                          className="btn btn-secondary btn-sm"
                        >
                          Configure
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Configure Side Form */}
        {selectedTask && (
          <div ref={formRef} className="card p-6 flex flex-col gap-4 animate-fade-in" style={{ height: 'fit-content' }}>
            <div className="flex justify-between align-center" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Task Config #{selectedTask.id.substring(0, 5)}</h3>
              <button onClick={() => setSelectedTask(null)} className="btn btn-secondary btn-sm" style={{ padding: '0.25rem' }}>
                <X size={14} />
              </button>
            </div>

            <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <div style={{ fontWeight: 700 }}>{selectedTask.companyName}</div>
              <div style={{ color: 'var(--text-secondary)' }}>{selectedTask.productType} &bull; {selectedTask.quantity} units</div>
            </div>

            <form onSubmit={handleUpdateTask} className="flex flex-col gap-4">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Assign Operator / Line</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Line A Shift 1"
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Task Priority</label>
                <select 
                  className="form-control"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  disabled={submitting}
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High Urgency</option>
                  <option value="Critical">Critical Priority</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Requested Dispatch Date</label>
                <input 
                  type="date" 
                  className="form-control" 
                  value={dispatchDate}
                  onChange={(e) => setDispatchDate(e.target.value)}
                  disabled={submitting}
                />
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={submitting}
                style={{ width: '100%', marginTop: '0.5rem', display: 'flex', justifyContent: 'center', gap: '0.5rem' }}
              >
                <Save size={16} />
                {submitting ? 'Saving Config...' : 'Apply Changes'}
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
