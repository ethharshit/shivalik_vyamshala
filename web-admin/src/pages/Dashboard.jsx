import { useEffect, useState } from 'react';
import { dashboardStats, expiringMembers, todayCollection, quoteOfDay } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [today, setToday] = useState(null);
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      dashboardStats(),
      expiringMembers().catch(() => ({ data: { expiring: [] }})),
      todayCollection().catch(() => ({ data: { summary: null }})),
      quoteOfDay().catch(() => ({ data: { quote: null }})),
    ])
      .then(([s, e, t, q]) => {
        setStats(s.data.stats);
        setExpiring(e.data.expiring || []);
        setToday(t.data.summary);
        setQuote(q.data.quote);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>नमस्ते, {user.name} 🙏</h2>
          <p>Here's what's happening at Shivalik Vyamshala today</p>
        </div>
      </div>

      {quote && (
        <div className="card" style={{
          borderLeft: '4px solid var(--saffron)',
          background: 'linear-gradient(90deg, var(--charcoal-2), var(--charcoal))'
        }}>
          <div style={{ fontSize: 11, color: 'var(--saffron)', fontWeight: 600, marginBottom: 6, letterSpacing: 1 }}>
            ✨ QUOTE OF THE DAY
          </div>
          <div style={{ fontSize: 16, fontStyle: 'italic', color: 'var(--text-primary)' }}>
            "{quote.text}"
          </div>
          {quote.text_hindi && quote.text_hindi !== quote.text && (
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 6, fontFamily: 'Noto Sans Devanagari, sans-serif' }}>
              {quote.text_hindi}
            </div>
          )}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Active Members</div>
          <div className="value">{stats?.active_members || 0}</div>
          <div className="sub">Currently active memberships</div>
        </div>
        <div className="stat-card saffron">
          <div className="label">Today's Collection</div>
          <div className="value">₹{(stats?.today_collection || 0).toLocaleString('en-IN')}</div>
          <div className="sub">{stats?.today_payments_count || 0} payments today</div>
        </div>
        <div className="stat-card gold">
          <div className="label">This Month</div>
          <div className="value">₹{(stats?.month_collection || 0).toLocaleString('en-IN')}</div>
          <div className="sub">{stats?.month_payments_count || 0} payments this month</div>
        </div>
        <div className="stat-card">
          <div className="label">Today's Check-ins</div>
          <div className="value">{stats?.today_checkins || 0}</div>
          <div className="sub">Members who came in today</div>
        </div>
        {stats?.pending_approvals > 0 && (
          <div className="stat-card saffron">
            <div className="label">⏳ Pending Approvals</div>
            <div className="value">{stats.pending_approvals}</div>
            <div className="sub">Awaiting admin review</div>
          </div>
        )}
        <div className="stat-card red">
          <div className="label">Expiring Soon (7 days)</div>
          <div className="value">{stats?.expiring_soon || 0}</div>
          <div className="sub">Members need renewal</div>
        </div>
        <div className="stat-card red">
          <div className="label">Expired</div>
          <div className="value">{stats?.expired || 0}</div>
          <div className="sub">Need follow-up</div>
        </div>
        {user.role === 'admin' && (
          <div className="stat-card">
            <div className="label">Active Branches</div>
            <div className="value">{stats?.branches || 0}</div>
            <div className="sub">Across the network</div>
          </div>
        )}
      </div>

      {today && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">💰 Today's Payment Breakdown</div>
          </div>
          <div className="form-row">
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Cash</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>₹{(today.cash || 0).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>UPI</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>₹{(today.upi || 0).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Card</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-primary)' }}>₹{(today.card || 0).toLocaleString('en-IN')}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total</div>
              <div style={{ fontSize: 22, fontWeight: 600, color: 'var(--brand-green)' }}>
                ₹{(today.total || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="card-title">⏰ Members Expiring / Expired</div>
        </div>
        {expiring.length === 0 ? (
          <div className="empty-state"><h3>All clear!</h3><p>No expiring memberships in the next 15 days</p></div>
        ) : (
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Phone</th>
                  <th>Branch</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {expiring.slice(0, 10).map(m => (
                  <tr key={m.customer_id}>
                    <td><strong>{m.name}</strong><br /><span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{m.member_code}</span></td>
                    <td>{m.phone}</td>
                    <td>{m.branch_name}</td>
                    <td>{new Date(m.expiry_date).toLocaleDateString('en-IN')}</td>
                    <td>
                      {m.days_remaining < 0
                        ? <span className="badge badge-expired">Expired {Math.abs(m.days_remaining)}d ago</span>
                        : m.days_remaining === 0
                          ? <span className="badge badge-expired">Expires today</span>
                          : <span className="badge badge-pending">{m.days_remaining}d left</span>}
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
