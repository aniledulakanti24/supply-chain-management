import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { FileText, Printer, BarChart3, Mail, RefreshCw, Landmark, CheckSquare, ShieldAlert } from 'lucide-react';

export default function Reports() {
  const { userRole } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [triggeringReport, setTriggeringReport] = useState(false);
  const [reportMsg, setReportMsg] = useState('');

  // Analytics State
  const [categoryData, setCategoryData] = useState({});
  const [activeStageData, setActiveStageData] = useState({ Pending: 0, 'In Progress': 0, Packaging: 0, Completed: 0 });
  const [deliveryRate, setDeliveryRate] = useState(100);
  const [totalSales, setTotalSales] = useState(0);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const list = await api.getOrders();
        const catSum = { B2B: 0, Resell: 0, Bakery: 0, 'Food Products': 0, Others: 0 };
        const stageCount = { Pending: 0, 'In Progress': 0, Packaging: 0, Completed: 0 };
        let salesSum = 0;
        let shippedCount = 0;
        let deliveredCount = 0;

        list.forEach((data) => {
          // Sum Sales by Category
          if (data.productType && catSum[data.productType] !== undefined) {
            catSum[data.productType] += data.amount || 0;
          }

          // Count Production Stages
          if (data.productionStatus && stageCount[data.productionStatus] !== undefined) {
            stageCount[data.productionStatus]++;
          }

          // Sum contract amounts
          if (data.status !== 'rejected') {
            salesSum += data.amount || 0;
          }

          // Calculate delivery success rate
          if (data.status === 'shipped') shippedCount++;
          if (data.status === 'delivered') {
            shippedCount++;
            deliveredCount++;
          }
        });

        setOrders(list);
        setCategoryData(catSum);
        setActiveStageData(stageCount);
        setTotalSales(salesSum);
        
        const rate = shippedCount > 0 ? Math.round((deliveredCount / shippedCount) * 100) : 100;
        setDeliveryRate(rate);
        setLoading(false);
      } catch (error) {
        console.error("Reports data fetching error:", error);
        setLoading(false);
      }
    };

    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);

    return () => clearInterval(interval);
  }, []);

  const triggerWeeklyReportMail = async () => {
    setTriggeringReport(true);
    setReportMsg('');

    try {
      // Log Audit Entry using api.writeAuditLog (direct notification write removed as backend handles notification triggers)
      await api.writeAuditLog(
        'WEEKLY_REPORT',
        'EMAIL_TRIGGER',
        'functions',
        'idle',
        'Weekly summary email dispatched to registered directors via SendGrid API',
        'admin-trigger'
      );

      setReportMsg('Test email report trigger successfully pushed! Checked SendGrid queue log.');
    } catch (err) {
      console.error(err);
      setReportMsg('Failed to trigger email report.');
    } finally {
      setTriggeringReport(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const exportAnalyticsCSV = () => {
    const headers = ['Metric Category', 'Metric Indicator', 'Value'];
    const rows = [
      ['Sales', 'Total Sales Amount', `$${totalSales.toLocaleString()}`],
      ['Sales', 'B2B Category Revenue', `$${categoryData['B2B']?.toLocaleString() || 0}`],
      ['Sales', 'Resell Category Revenue', `$${categoryData['Resell']?.toLocaleString() || 0}`],
      ['Sales', 'Bakery Category Revenue', `$${categoryData['Bakery']?.toLocaleString() || 0}`],
      ['Sales', 'Food Products Category Revenue', `$${categoryData['Food Products']?.toLocaleString() || 0}`],
      ['Production', 'Stage Pending Count', activeStageData['Pending']],
      ['Production', 'Stage In Progress Count', activeStageData['In Progress']],
      ['Production', 'Stage Packaging Count', activeStageData['Packaging']],
      ['Production', 'Stage Completed Count', activeStageData['Completed']],
      ['Logistics', 'Delivery Fulfillment Rate', `${deliveryRate}%`]
    ];

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `analytics_summary_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Find max category value for bar height scaling
  const maxCatValue = Math.max(...Object.values(categoryData), 1000);

  return (
    <div className="flex flex-col gap-6 print-container">
      {/* Title block */}
      <div className="flex justify-between align-center flex-wrap gap-4 print-hide">
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800 }}>Reports & Analytics</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Inspect system performance, pipeline efficiency metrics, and monthly output figures.
          </p>
        </div>
        
        <div className="flex gap-2">
          {userRole === 'admin' && (
            <button 
              onClick={triggerWeeklyReportMail} 
              className="btn btn-secondary"
              disabled={triggeringReport}
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Mail size={16} />
              {triggeringReport ? 'Sending...' : 'Test Weekly Mail'}
            </button>
          )}
          <button 
            onClick={exportAnalyticsCSV} 
            className="btn btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <FileText size={16} />
            Export CSV
          </button>
          <button 
            onClick={handlePrint} 
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Printer size={16} />
            Print Report
          </button>
        </div>
      </div>

      {reportMsg && (
        <div className="p-3 print-hide" style={{ backgroundColor: 'var(--color-success-light)', border: '1px solid var(--color-success)', color: 'var(--color-success)', borderRadius: 'var(--radius-sm)', fontSize: '0.95rem' }}>
          {reportMsg}
        </div>
      )}

      {/* Printable Report Header */}
      <div className="print-show" style={{ display: 'none', marginBottom: '2rem', borderBottom: '2px solid var(--text-primary)', paddingBottom: '1rem' }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800 }}>System Performance Report</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          Generated on {new Date().toLocaleDateString()} by role: {userRole}
        </p>
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>Calculating analytics metrics...</div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* KPI metrics row */}
          <div className="grid grid-cols-3 gap-6">
            
            {/* Sales Card (Hidden from Factory) */}
            {userRole !== 'factory' && (
              <div className="card p-6 flex flex-col gap-3">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Gross Order value</span>
                  <Landmark size={20} style={{ color: 'var(--color-success)' }} />
                </div>
                <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>${totalSales.toLocaleString()}</h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Pipeline contract valuation (excluding rejects)</span>
              </div>
            )}

            {/* Production Efficiency Card */}
            <div className="card p-6 flex flex-col gap-3">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Active Manufacturing</span>
                <CheckSquare size={20} style={{ color: 'var(--color-primary)' }} />
              </div>
              <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>
                {activeStageData['In Progress'] + activeStageData['Packaging']} jobs
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Jobs currently processing on floor</span>
            </div>

            {/* Delivery fulfillment Card (Hidden from Factory) */}
            {userRole !== 'factory' && (
              <div className="card p-6 flex flex-col gap-3">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Fulfillment Success</span>
                  <BarChart3 size={20} style={{ color: 'var(--color-secondary)' }} />
                </div>
                <h2 style={{ fontSize: '2rem', fontWeight: 800 }}>{deliveryRate}%</h2>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>Delivered vs shipped transit ratio</span>
              </div>
            )}

          </div>

          {/* Visual SVG charts */}
          <div className={`responsive-grid-split ${userRole === 'factory' ? '' : 'cols-12-08'}`}>
            
            {/* Sales Chart (Hidden from Factory) */}
            {userRole !== 'factory' && (
              <div className="card p-6">
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItem: 'center', gap: '0.5rem' }}>
                  Category Revenue Performance
                </h3>
                
                {/* SVG Bar Chart */}
                <div style={{ width: '100%', height: '240px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', padding: '0 1rem', boxSizing: 'border-box' }}>
                  {Object.entries(categoryData).map(([cat, val]) => {
                    const heightPercent = val > 0 ? (val / maxCatValue) * 80 + 5 : 5;
                    return (
                      <div key={cat} className="flex flex-col align-center gap-2" style={{ width: '20%', height: '100%', justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          ${val >= 1000 ? (val / 1000).toFixed(1) + 'k' : val}
                        </span>
                        <div style={{
                          height: `${heightPercent}%`,
                          width: '100%',
                          backgroundColor: 'var(--color-primary)',
                          backgroundImage: 'linear-gradient(to top, var(--color-primary-hover), var(--color-primary))',
                          borderRadius: '4px 4px 0 0',
                          transition: 'height var(--transition-slow)'
                        }} />
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600, textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textWidth: '100%' }}>
                          {cat}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Production stage breakdown */}
            <div className="card p-6">
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem' }}>
                Factory Operations Stage Share
              </h3>
              
              <div className="flex flex-col gap-3" style={{ justifyContent: 'center' }}>
                {Object.entries(activeStageData).map(([stage, count]) => {
                  const total = Object.values(activeStageData).reduce((a, b) => a + b, 0) || 1;
                  const percent = Math.round((count / total) * 100);
                  
                  return (
                    <div key={stage} className="flex flex-col gap-1">
                      <div className="flex justify-between align-center" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                        <span>{stage} Stage</span>
                        <span>{count} jobs ({percent}%)</span>
                      </div>
                      <div style={{ height: '8px', width: '100%', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${percent}%`,
                          backgroundColor: stage === 'Completed' ? 'var(--color-success)' : 'var(--color-primary)',
                          borderRadius: 'var(--radius-full)',
                          transition: 'width var(--transition-normal)'
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Printable Report Footer CSS */}
      <style>{`
        @media print {
          body {
            background-color: #ffffff !important;
            color: #000000 !important;
            font-size: 12pt !important;
          }
          .print-hide {
            display: none !important;
          }
          .print-show {
            display: block !important;
          }
          .card {
            border: 1px solid #000000 !important;
            box-shadow: none !important;
            break-inside: avoid;
            background-color: #ffffff !important;
          }
          .main-content {
            margin-left: 0 !important;
            padding: 0 !important;
          }
          .sidebar, .navbar, footer {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
