import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyPayments } from '../services/api';

export default function Payments() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      getMyPayments({ customer_id: user.id })
        .then(r => setPayments(r.data.payments || []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user?.id]);

  const totalPaid = payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const lifetimeMonths = payments.length;

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>💳 Payment History</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : payments.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">💳</span>
          <h3>No payments yet</h3>
          <p>Your receipts will appear here.</p>
        </div>
      ) : (
        <>
          <div className="page-hero hero-green">
            <span className="hero-watermark">💳</span>
            <div className="hero-label">Lifetime Investment</div>
            <div className="hero-number">₹{totalPaid.toLocaleString('en-IN')}</div>
            <div className="hero-subtitle">in your fitness journey</div>
            <div className="hero-pill">{lifetimeMonths} PAYMENT{lifetimeMonths !== 1 ? 'S' : ''}</div>
          </div>

          <div className="section-header">
            <h3>Recent Receipts</h3>
          </div>

          {payments.map(p => (
            <div key={p.payment_id} className="payment-item">
              <div className="left">
                <div className="plan-name">{p.plan_name || 'Membership Payment'}</div>
                <div className="meta">{(p.payment_mode || 'cash').toUpperCase()} · #{p.receipt_no}</div>
                <div className="date">{new Date(p.payment_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
              </div>
              <div>
                <div className="amount">₹{parseFloat(p.amount).toLocaleString('en-IN')}</div>
                {p.expiry_date && (
                  <div className="expiry">
                    Valid till {new Date(p.expiry_date).toLocaleDateString('en-IN')}
                  </div>
                )}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
