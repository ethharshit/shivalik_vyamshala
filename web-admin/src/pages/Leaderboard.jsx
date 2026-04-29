import { useEffect, useState } from 'react';
import { leaderboard, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [branches, setBranches] = useState([]);
  const [branchId, setBranchId] = useState(user.branch_id);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  useEffect(() => {
    setLoading(true);
    leaderboard(branchId).then(r => setRows(r.data.leaderboard)).finally(() => setLoading(false));
  }, [branchId]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>🏆 Streak Leaderboard</h2>
          <p>Top members by current streak</p>
        </div>
        {user.role === 'admin' && (
          <select value={branchId} onChange={e => setBranchId(e.target.value)}
            style={{ padding: '10px 14px', minWidth: 200 }}>
            {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
          </select>
        )}
      </div>

      {loading ? <div className="loading">Loading...</div> : rows.length === 0 ? (
        <div className="card empty-state"><h3>No active members yet</h3></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th style={{ width: 80 }}>Rank</th>
                <th>Member</th>
                <th>Code</th>
                <th>🔥 Current</th>
                <th>🏆 Best</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => {
                const medal = r.rank === 1 ? '🥇' : r.rank === 2 ? '🥈' : r.rank === 3 ? '🥉' : null;
                return (
                  <tr key={r.customer_id}>
                    <td>
                      {medal ? (
                        <span style={{ fontSize: 24 }}>{medal}</span>
                      ) : (
                        <strong style={{ color: 'var(--text-muted)' }}>#{r.rank}</strong>
                      )}
                    </td>
                    <td><strong>{r.name}</strong></td>
                    <td><code style={{ color: 'var(--brand-green)' }}>{r.member_code}</code></td>
                    <td>
                      <strong style={{ fontSize: 18, color: 'var(--brand-green)' }}>
                        {r.current_streak}
                      </strong> days
                    </td>
                    <td>{r.longest_streak} days</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
