import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listPayments } from '../services/api';

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listPayments().then(r => setPayments(r.data.payments)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💳 Payments</h2>
          <p>{payments.length} payment records</p>
        </div>
        <Link to="/payments/new" className="btn btn-primary">➕ Record New Payment</Link>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Receipt</th><th>Date</th><th>Member</th><th>Plan</th>
                <th>Amount</th><th>Mode</th><th>Status</th><th>Recorded By</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p.payment_id}>
                  <td><strong>{p.receipt_number}</strong></td>
                  <td>{new Date(p.created_at).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td>
                    <Link to={`/members/${p.customer_id}`} style={{ color: 'var(--brand-green)', textDecoration: 'none' }}>
                      {p.customer_name}<br /><small>{p.member_code}</small>
                    </Link>
                  </td>
                  <td>{p.plan_name}</td>
                  <td><strong>₹{p.final_amount_paid}</strong></td>
                  <td style={{ textTransform: 'capitalize' }}>{p.payment_mode}</td>
                  <td><span className={`badge badge-${p.status === 'paid' ? 'active' : 'pending'}`}>{p.status}</span></td>
                  <td>{p.recorded_by_name || '—'}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={8} className="empty-state"><h3>No payments yet</h3></td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
