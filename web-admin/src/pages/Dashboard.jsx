import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardStats, expiringMembers, todayCollection, quoteOfDay } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Weightlifter from '../components/Weightlifter';

const greetByHour = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
};

const ROLE_GRADIENT = {
  admin: '',           // green default
  manager: 'purple',
  receptionist: 'saffron',
  trainer: 'blue',
};

const ROLE_TAG = {
  admin: 'GYM OWNER',
  manager: 'BRANCH MANAGER',
  receptionist: 'FRONT DESK',
  trainer: 'CERTIFIED TRAINER',
};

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

  const role = user.role;
  const isAdmin = role === 'admin';
  const isReceptionist = role === 'receptionist';
  const isTrainer = role === 'trainer';
  const isManager = role === 'manager';

  const todayDate = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  const totalRevenue = stats?.this_month_revenue || stats?.total_revenue || 0;

  return (
    <div>
      {/* Welcome Banner */}
      <div className={`welcome-banner ${ROLE_GRADIENT[role] || ''}`}>
        <div className="left">
          <div className="greeting-label">{greetByHour()}</div>
          <h1>{user.name}</h1>
          <div className="branch-tag">
            {ROLE_TAG[role] || role.toUpperCase()}
            {user.branch_code && ` · ${user.branch_code}`}
          </div>
        </div>
        <div className="right" style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div>
            <div className="date">{todayDate.split(',')[0]}</div>
            <div className="day">{todayDate.split(',').slice(1).join(',').trim()}</div>
          </div>
          <div className="lifter-wrap">
            <Weightlifter size={90} color="white" opacity={0.9} />
          </div>
        </div>
      </div>

      {/* Quote of the Day */}
      {quote && (
        <div className="card" style={{
          background: 'var(--grad-card-saffron)',
          border: '1px solid rgba(255, 107, 0, 0.3)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{
            position: 'absolute', top: -30, right: -10,
            fontSize: 140, fontFamily: 'Georgia, serif',
            color: 'rgba(255, 107, 0, 0.08)', fontWeight: 900,
            pointerEvents: 'none'
          }}>"</div>
          <div style={{
            fontSize: 10, color: 'var(--saffron-light)',
            textTransform: 'uppercase', letterSpacing: 1.5,
            fontWeight: 700, marginBottom: 8
          }}>
            ✨ Daily Motivation
          </div>
          <div style={{ fontSize: 17, fontStyle: 'italic', fontWeight: 600, lineHeight: 1.5 }}>
            {quote.text}
          </div>
          {quote.text_hindi && (
            <div className="hindi" style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 8 }}>
              {quote.text_hindi}
            </div>
          )}
        </div>
      )}

      {/* Hero Stat Cards - role-specific */}
      <div className="dashboard-hero">
        {(isAdmin || isManager || isReceptionist) && (
          <>
            <div className="hero-stat green">
              <span className="icon">👥</span>
              <div className="label">Active Members</div>
              <div className="value">{stats?.active_members || 0}</div>
              <div className="sub">Currently on plan</div>
            </div>

            <div className="hero-stat saffron">
              <span className="icon">💰</span>
              <div className="label">Today's Collection</div>
              <div className="value">₹{(today?.total || 0).toLocaleString('en-IN')}</div>
              <div className="sub">{today?.count || 0} payment{today?.count === 1 ? '' : 's'}</div>
            </div>

            <div className="hero-stat purple">
              <span className="icon">🏋️</span>
              <div className="label">Today's Check-Ins</div>
              <div className="value">{stats?.today_checkins || 0}</div>
              <div className="sub">Members visited today</div>
            </div>

            <div className="hero-stat blue">
              <span className="icon">⏰</span>
              <div className="label">Expiring Soon</div>
              <div className="value">{stats?.expiring_soon || expiring.length || 0}</div>
              <div className="sub">In next 7 days</div>
            </div>
          </>
        )}

        {isTrainer && (
          <>
            <div className="hero-stat green">
              <span className="icon">💪</span>
              <div className="label">My Members</div>
              <div className="value">{stats?.my_members || 0}</div>
              <div className="sub">Assigned to you</div>
            </div>

            <div className="hero-stat saffron">
              <span className="icon">⚠️</span>
              <div className="label">At Risk</div>
              <div className="value">{stats?.at_risk || 0}</div>
              <div className="sub">Streak about to break</div>
            </div>

            <div className="hero-stat purple">
              <span className="icon">🏆</span>
              <div className="label">Top Performers</div>
              <div className="value">{stats?.top_performers || 0}</div>
              <div className="sub">30+ day streaks</div>
            </div>

            <div className="hero-stat blue">
              <span className="icon">📊</span>
              <div className="label">BMI Pending</div>
              <div className="value">{stats?.bmi_pending || 0}</div>
              <div className="sub">Need updates (30d+)</div>
            </div>
          </>
        )}
      </div>

      {/* Quick Actions Section */}
      <div className="section-row">
        <h2>⚡ Quick Actions</h2>
      </div>

      <div className="action-grid">
        {(isAdmin || isReceptionist) && (
          <Link to="/checkin" className="action-card">
            <span className="icon">⚡</span>
            <div className="title">Quick Check-In</div>
            <div className="desc">Mark members present at the gym</div>
          </Link>
        )}

        {(isAdmin || isReceptionist) && (
          <Link to="/members/new" className="action-card">
            <span className="icon">➕</span>
            <div className="title">Add Member</div>
            <div className="desc">Register a new gym member</div>
          </Link>
        )}

        {(isAdmin || isReceptionist) && (
          <Link to="/payments/new" className="action-card">
            <span className="icon">💳</span>
            <div className="title">Record Payment</div>
            <div className="desc">Process membership renewal</div>
          </Link>
        )}

        {(isAdmin || isReceptionist) && (
          <Link to="/guest-passes" className="action-card">
            <span className="icon">🎟️</span>
            <div className="title">Sell Guest Pass</div>
            <div className="desc">Day, week or trial pass</div>
          </Link>
        )}

        {isAdmin && (
          <Link to="/pending" className="action-card">
            <span className="icon">⏳</span>
            <div className="title">Pending Approvals</div>
            <div className="desc">Review new members</div>
          </Link>
        )}

        {isTrainer && (
          <Link to="/trainer" className="action-card">
            <span className="icon">💪</span>
            <div className="title">My Members</div>
            <div className="desc">View at-risk & active members</div>
          </Link>
        )}

        {(isAdmin || isManager) && (
          <Link to="/announcements" className="action-card">
            <span className="icon">📢</span>
            <div className="title">Post Announcement</div>
            <div className="desc">Share news with members</div>
          </Link>
        )}

        {(isAdmin || isManager) && (
          <Link to="/insights" className="action-card">
            <span className="icon">📊</span>
            <div className="title">Branch Insights</div>
            <div className="desc">Performance & analytics</div>
          </Link>
        )}

        {(isAdmin || isManager) && (
          <Link to="/feedback" className="action-card">
            <span className="icon">💬</span>
            <div className="title">Feedback Inbox</div>
            <div className="desc">Member complaints & suggestions</div>
          </Link>
        )}
      </div>

      {/* Expiring Members alert section */}
      {(isAdmin || isManager || isReceptionist) && expiring.length > 0 && (
        <>
          <div className="section-row">
            <h2>⏰ Members Expiring Soon</h2>
            <Link to="/members" className="btn btn-outline btn-sm">View all members</Link>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Phone</th>
                  <th>Plan</th>
                  <th>Expiry</th>
                  <th>Days Left</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {expiring.slice(0, 8).map(m => {
                  const daysLeft = Math.ceil((new Date(m.expiry_date) - new Date()) / 86400000);
                  return (
                    <tr key={m.customer_id || m.id}>
                      <td><strong>{m.name}</strong></td>
                      <td style={{ color: 'var(--text-secondary)' }}>{m.phone}</td>
                      <td>{m.plan_name || '-'}</td>
                      <td style={{ color: 'var(--text-secondary)' }}>{new Date(m.expiry_date).toLocaleDateString('en-IN')}</td>
                      <td>
                        <span className={`badge ${daysLeft <= 3 ? 'badge-danger' : 'badge-warning'}`}>
                          {daysLeft > 0 ? `${daysLeft} days` : 'Expired'}
                        </span>
                      </td>
                      <td>
                        <Link to={`/members/${m.customer_id || m.id}`} className="btn btn-outline btn-sm">View</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Empty state for trainer with no at-risk */}
      {isTrainer && stats?.my_members === 0 && (
        <div className="empty-state">
          <span className="emoji">💪</span>
          <h3>No members assigned yet</h3>
          <p>Ask your admin to assign members to you.</p>
        </div>
      )}
    </div>
  );
}
