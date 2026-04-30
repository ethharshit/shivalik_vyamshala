import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { trainerDashboard, listMembers } from '../services/api';

export default function TrainerHome() {
  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      trainerDashboard(),
      listMembers({ status: 'active', limit: 100 }),
    ])
      .then(([d, m]) => {
        setData(d.data);
        setMembers(m.data.members);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading...</div>;
  if (!data) return <div className="empty-state"><h3>No data</h3></div>;

  const { stats, at_risk, inactive_members, top_performers, bmi_pending } = data;

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💪 Trainer Dashboard</h2>
          <p>Your assigned members and today's tasks</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">My Members</div>
          <div className="value">{stats.total_members}</div>
          <div className="sub">currently assigned</div>
        </div>
        <div className="stat-card red">
          <div className="label">⚠️ At Risk</div>
          <div className="value">{stats.at_risk_count}</div>
          <div className="sub">streak about to break</div>
        </div>
        <div className="stat-card saffron">
          <div className="label">😴 Inactive 7+ days</div>
          <div className="value">{stats.inactive_count}</div>
          <div className="sub">need follow-up</div>
        </div>
        <div className="stat-card gold">
          <div className="label">📊 BMI Pending</div>
          <div className="value">{stats.bmi_updates_pending}</div>
          <div className="sub">needs update (30+ days)</div>
        </div>
        <div className="stat-card">
          <div className="label">Today's Sessions</div>
          <div className="value">{stats.exercises_today}</div>
          <div className="sub">{stats.members_trained_today} unique members</div>
        </div>
      </div>

      {at_risk.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ color: '#FF8B7A' }}>⚠️ Streak at Risk — Reach Out!</div>
          </div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead><tr><th>Member</th><th>Phone</th><th>Streak</th><th>Last Seen</th><th></th></tr></thead>
              <tbody>
                {at_risk.map(m => (
                  <tr key={m.customer_id}>
                    <td><strong>{m.name}</strong><br/><small>{m.member_code}</small></td>
                    <td>{m.phone}</td>
                    <td>🔥 {m.current_streak} days</td>
                    <td>{m.last_checkin_date ? new Date(m.last_checkin_date).toLocaleDateString('en-IN') : '—'}</td>
                    <td><Link to={`/members/${m.customer_id}`} className="btn btn-outline btn-sm">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {bmi_pending.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">📊 BMI Updates Needed</div>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>
            These members haven't had their BMI updated in 30+ days
          </p>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead><tr><th>Member</th><th>Last BMI Update</th><th></th></tr></thead>
              <tbody>
                {bmi_pending.map(m => (
                  <tr key={m.customer_id}>
                    <td><strong>{m.name}</strong><br/><small>{m.member_code}</small></td>
                    <td>{m.last_bmi_date ? new Date(m.last_bmi_date).toLocaleDateString('en-IN') : '🆕 Never'}</td>
                    <td><Link to={`/members/${m.customer_id}`} className="btn btn-primary btn-sm">Update BMI</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {top_performers.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title" style={{ color: 'var(--brand-green)' }}>🏆 Your Top Performers</div>
          </div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead><tr><th>Rank</th><th>Member</th><th>Current Streak</th><th>Best</th></tr></thead>
              <tbody>
                {top_performers.map((m, i) => (
                  <tr key={m.customer_id}>
                    <td>#{i + 1} {i === 0 && '🥇'}{i === 1 && '🥈'}{i === 2 && '🥉'}</td>
                    <td><strong>{m.name}</strong><br/><small>{m.member_code}</small></td>
                    <td>🔥 {m.current_streak} days</td>
                    <td>{m.longest_streak} days</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div className="card-title">All My Members ({members.length})</div>
        </div>
        <div className="table-wrap" style={{ boxShadow: 'none' }}>
          <table>
            <thead><tr><th>Member</th><th>Phone</th><th>Status</th><th>BMI</th><th></th></tr></thead>
            <tbody>
              {members.slice(0, 30).map(m => (
                <tr key={m.customer_id}>
                  <td><strong>{m.name}</strong><br/><small>{m.member_code}</small></td>
                  <td>{m.phone}</td>
                  <td><span className={`badge badge-${m.membership_status}`}>{m.membership_status}</span></td>
                  <td>{m.initial_bmi}</td>
                  <td><Link to={`/members/${m.customer_id}`} className="btn btn-outline btn-sm">Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
