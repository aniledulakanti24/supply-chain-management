import React, { useState } from 'react';
import { Calendar } from 'lucide-react';

export default function DateFilter({ onFilterChange }) {
  const [rangeType, setRangeType] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const calculateDates = (type, startVal = '', endVal = '') => {
    let startDate = null;
    let endDate = null;
    const now = new Date();
    // set to boundaries of days
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    switch (type) {
      case 'today':
        startDate = startOfToday;
        endDate = endOfToday;
        break;
      case 'yesterday':
        startDate = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
        endDate = new Date(endOfToday.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week': { // Last 7 days
        startDate = new Date(startOfToday.getTime() - 7 * 24 * 60 * 60 * 1000);
        endDate = endOfToday;
        break;
      }
      case 'month': { // Last 30 days
        startDate = new Date(startOfToday.getTime() - 30 * 24 * 60 * 60 * 1000);
        endDate = endOfToday;
        break;
      }
      case 'this-month': {
        startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        endDate = endOfToday;
        break;
      }
      case 'last-month': {
        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
        endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999); // last day of previous month
        break;
      }
      case 'custom':
        if (startVal) startDate = new Date(startVal + 'T00:00:00');
        if (endVal) endDate = new Date(endVal + 'T23:59:59');
        break;
      default:
        break;
    }
    return { startDate, endDate };
  };

  const handleRangeChange = (e) => {
    const val = e.target.value;
    setRangeType(val);
    if (val !== 'custom') {
      const dates = calculateDates(val);
      onFilterChange(dates);
    } else {
      const dates = calculateDates(val, customStart, customEnd);
      onFilterChange(dates);
    }
  };

  const handleCustomDateChange = (start, end) => {
    const dates = calculateDates('custom', start, end);
    onFilterChange(dates);
  };

  return (
    <div className="flex align-center gap-3 flex-wrap" style={{ fontSize: '0.9rem' }}>
      <div className="flex align-center gap-2" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', padding: '0.25rem 0.75rem' }}>
        <Calendar size={16} style={{ color: 'var(--text-secondary)' }} />
        <select 
          className="form-control" 
          style={{ border: 'none', padding: 0, width: 'auto', background: 'transparent', fontWeight: 600, outline: 'none' }}
          value={rangeType}
          onChange={handleRangeChange}
        >
          <option value="all">📅 All Time</option>
          <option value="today">Today</option>
          <option value="yesterday">Yesterday</option>
          <option value="week">Last 7 Days</option>
          <option value="month">Last 30 Days</option>
          <option value="this-month">This Month</option>
          <option value="last-month">Last Month</option>
          <option value="custom">Custom Range...</option>
        </select>
      </div>

      {rangeType === 'custom' && (
        <div className="flex align-center gap-2 animate-fade-in">
          <input 
            type="date" 
            className="form-control" 
            style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }} 
            value={customStart}
            onChange={(e) => {
              setCustomStart(e.target.value);
              handleCustomDateChange(e.target.value, customEnd);
            }}
          />
          <span style={{ color: 'var(--text-tertiary)' }}>to</span>
          <input 
            type="date" 
            className="form-control" 
            style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.85rem' }} 
            value={customEnd}
            onChange={(e) => {
              setCustomEnd(e.target.value);
              handleCustomDateChange(customStart, e.target.value);
            }}
          />
        </div>
      )}
    </div>
  );
}
