import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { managerDashboard } from '../services/api';

export default function ManagerInsights() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    managerDashboard()
      .then(r => setData(r.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (!data) return <div className="empty-state"><h3>No data</h3></div>;

  const { trainers, member_stats, revenue, equipment, open_feedback, checkin_trend } = data;

  const maxCheckIn = Math.max(...checkin_trend.map(d => parseInt(d.count)), 1);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>📊 Branch Insights</h2>
          <p>Detailed performance analytics for your branch</p>
        </div>
      </div>

      {/* Member Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Active Members</div>
          <div className="value">{member_stats.active}</div>
          <div className="sub">+ {member_stats.new_30d} new this month</div>
        </div>
        <div className="stat-card saffron">
          <div className="label">Pending Approval</div>
          <div className="value">{member_stats.pending}</div>
          <div className="sub">awaiting admin</div>
        </div>
        <div className="stat-card red">
          <div className="label">Expired</div>
          <div className="value">{member_stats.expired}</div>
          <div className="sub">need follow-up</div>
        </div>
        <div className="stat-card gold">
          <div className="label">Frozen</div>
          <div className="value">{member_stats.frozen}</div>
          <div className="sub">on pause</div>
        </div>
      </div>

      {/* Revenue Comparison */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">💰 Revenue Comparison</div>
        </div>
        <div className="form-row">
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Last Month</div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>₹{revenue.last_month.toLocaleString('en-IN')}</div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>This Month</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--brand-green)' }}>
              ₹{revenue.this_month.toLocaleString('en-IN')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Change</div>
            <div style={{
              fontSize: 24, fontWeight: 700,
              color: revenue.change_percent >= 0 ? 'var(--brand-green)' : 'var(--red)'
            }}>
              {revenue.change_percent >= 0 ? '↑' : '↓'} {Math.abs(revenue.change_percent)}%
            </div>
          </div>
        </div>
      </div>

      {/* Check-in Trend */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">📈 Daily Check-ins (Last 7 Days)</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, padding: 8 }}>
          {checkin_trend.length === 0 ? (
            <div className="empty-state" style={{ width: '100%' }}><p>No check-in data yet</p></div>
          ) : checkin_trend.map((d, i) => {
            const height = (parseInt(d.count) / maxCheckIn) * 140;
            return (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ fontSize: 11, marginBottom: 4 }}>{d.count}</div>
                <div style={{
                  width: '100%', height: height || 4,
                  background: 'linear-gradient(to top, var(--brand-green), #4ED66C)',
                  borderRadius: '4px 4px 0 0',
                  minHeight: 4,
                  boxShadow: '0 0 8px rgba(34, 168, 69, 0.4)'
                }} />
                <div style={{ fontSize: 10, marginTop: 4, color: 'var(--text-muted)' }}>
                  {new Date(d.date).toLocaleDateString('en-IN', { weekday: 'short' })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Trainer Performance */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">👔 Trainer Performance</div>
        </div>
        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table>
            <thead>
              <tr>
                <th>Trainer</th><th>Phone</th>
                <th>Members</th><th>Workouts (7d)</th><th>BMI Logs (7d)</th>
              </tr>
            </thead>
            <tbody>
              {trainers.map(t => (
                <tr key={t.staff_id}>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.phone}</td>
                  <td>{t.members_count}</td>
                  <td>{t.exercises_this_week}</td>
                  <td>{t.bmi_logs_this_week}</td>
                </tr>
              ))}
              {trainers.length === 0 && <tr><td colSpan={5} className="empty-state"><p>No trainers in this branch</p></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Operational Health */}
      <div className="form-row">
        <div className="card">
          <h3 style={{ marginBottom: 8 }}>🏋️ Equipment Health</h3>
          <div style={{ display: 'flex', justifyContent: 'space-around', padding: 12 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--brand-green)' }}>{equipment.working || 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Working</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--saffron)' }}>{equipment.maintenance || 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Maintenance</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--red)' }}>{equipment.broken || 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Broken</div>
            </div>
          </div>
          <Link to="/equipment" className="btn btn-outline btn-sm" style={{ display: 'block', textAlign: 'center', marginTop: 8 }}>
            Manage Equipment →
          </Link>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 8 }}>💬 Open Feedback</h3>
          <div style={{ textAlign: 'center', padding: 24 }}>
            <div style={{ fontSize: 36, fontWeight: 700, color: 'var(--saffron)' }}>{open_feedback}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>customer messages awaiting response</div>
          </div>
          <Link to="/feedback" className="btn btn-outline btn-sm" style={{ display: 'block', textAlign: 'center' }}>
            View Feedback →
          </Link>
        </div>
      </div>
    </div>
  );
}
