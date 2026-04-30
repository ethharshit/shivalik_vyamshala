import { useEffect, useState } from 'react';
import { revenueReport, membersGrowth, attendanceTrends } from '../services/api';

export default function Reports() {
  const today = new Date().toISOString().split('T')[0];
  const monthStart = new Date(new Date().setDate(1)).toISOString().split('T')[0];

  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [revenue, setRevenue] = useState(null);
  const [growth, setGrowth] = useState(null);
  const [trends, setTrends] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [r, g, t] = await Promise.all([
        revenueReport({ from, to }),
        membersGrowth({ from, to }),
        attendanceTrends({ days: 30 })
      ]);
      setRevenue(r.data);
      setGrowth(g.data);
      setTrends(t.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const setQuickRange = (days) => {
    const f = new Date();
    f.setDate(f.getDate() - days);
    setFrom(f.toISOString().split('T')[0]);
    setTo(today);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>📊 Reports & Analytics</h2>
          <p>Revenue, member growth, attendance trends</p>
        </div>
      </div>

      {/* Date Range */}
      <div className="card">
        <div style={{display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap'}}>
          <div className="form-group" style={{margin: 0}}>
            <label>From</label>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </div>
          <div className="form-group" style={{margin: 0}}>
            <label>To</label>
            <input type="date" value={to} onChange={e => setTo(e.target.value)} />
          </div>
          <button className="btn btn-primary" onClick={load}>Apply</button>
          <button className="btn btn-outline btn-sm" onClick={() => setQuickRange(7)}>Last 7 days</button>
          <button className="btn btn-outline btn-sm" onClick={() => setQuickRange(30)}>Last 30 days</button>
          <button className="btn btn-outline btn-sm" onClick={() => setQuickRange(90)}>Last 90 days</button>
        </div>
      </div>

      {loading && <div className="loading">Loading reports...</div>}

      {/* Revenue Summary */}
      {revenue && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="label">Total Revenue</div>
              <div className="value" style={{color: 'var(--brand-green)'}}>
                ₹{revenue.summary.total_revenue.toLocaleString('en-IN')}
              </div>
              <div className="sub">in selected period</div>
            </div>
            <div className="stat-card saffron">
              <div className="label">Total Payments</div>
              <div className="value">{revenue.summary.total_payments}</div>
              <div className="sub">transactions</div>
            </div>
            <div className="stat-card gold">
              <div className="label">Avg Per Payment</div>
              <div className="value">
                ₹{revenue.summary.total_payments > 0
                  ? Math.round(revenue.summary.total_revenue / revenue.summary.total_payments).toLocaleString('en-IN')
                  : 0}
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Active Members</div>
              <div className="value">
                {growth?.status_breakdown?.find(s => s.membership_status === 'active')?.count || 0}
              </div>
            </div>
          </div>

          {/* Payment Mode Breakdown */}
          <div className="card">
            <div className="card-header"><div className="card-title">💳 Payment Mode Breakdown</div></div>
            <div className="form-row">
              {revenue.by_mode.map(m => (
                <div key={m.payment_mode} style={{
                  background: 'var(--charcoal-3)', padding: 16, borderRadius: 10,
                  borderLeft: '4px solid var(--brand-green)'
                }}>
                  <div style={{fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase'}}>{m.payment_mode}</div>
                  <div style={{fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', marginTop: 4}}>
                    ₹{parseFloat(m.total).toLocaleString('en-IN')}
                  </div>
                  <div style={{fontSize: 11, color: 'var(--text-muted)'}}>{m.count} payments</div>
                </div>
              ))}
            </div>
          </div>

          {/* By Plan */}
          <div className="card">
            <div className="card-header"><div className="card-title">📋 Revenue by Plan</div></div>
            <div className="table-wrap" style={{boxShadow: 'none'}}>
              <table>
                <thead><tr><th>Plan</th><th>Count</th><th>Revenue</th><th>% of Total</th></tr></thead>
                <tbody>
                  {revenue.by_plan.map((p, i) => {
                    const pct = revenue.summary.total_revenue > 0
                      ? Math.round((parseFloat(p.total) / revenue.summary.total_revenue) * 100) : 0;
                    return (
                      <tr key={i}>
                        <td><strong>{p.plan_name}</strong></td>
                        <td>{p.count}</td>
                        <td><strong>₹{parseFloat(p.total).toLocaleString('en-IN')}</strong></td>
                        <td>
                          <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            <div style={{width: 80, height: 8, background: 'var(--charcoal-4)', borderRadius: 4, overflow: 'hidden'}}>
                              <div style={{width: `${pct}%`, height: '100%', background: 'var(--brand-green)'}} />
                            </div>
                            <span>{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* By Branch (admin) */}
          {revenue.by_branch && (
            <div className="card">
              <div className="card-header"><div className="card-title">🏢 Revenue by Branch</div></div>
              <div className="table-wrap" style={{boxShadow: 'none'}}>
                <table>
                  <thead><tr><th>Branch</th><th>Payments</th><th>Revenue</th></tr></thead>
                  <tbody>
                    {revenue.by_branch.map((b, i) => (
                      <tr key={i}>
                        <td><strong>{b.branch_name}</strong> ({b.code})</td>
                        <td>{b.count}</td>
                        <td><strong style={{color: 'var(--brand-green)'}}>₹{parseFloat(b.total).toLocaleString('en-IN')}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Daily Trend - simple bar viz */}
          {revenue.daily?.length > 0 && (
            <div className="card">
              <div className="card-header"><div className="card-title">📈 Daily Revenue Trend</div></div>
              <div style={{display: 'flex', gap: 4, alignItems: 'flex-end', height: 180, padding: '16px 0', overflowX: 'auto'}}>
                {revenue.daily.map((d, i) => {
                  const max = Math.max(...revenue.daily.map(x => parseFloat(x.revenue)));
                  const h = max > 0 ? (parseFloat(d.revenue) / max) * 100 : 0;
                  return (
                    <div key={i} style={{flex: '0 0 32px', textAlign: 'center'}} title={`₹${parseFloat(d.revenue).toLocaleString('en-IN')}`}>
                      <div style={{height: `${h}%`, minHeight: 2, background: 'var(--brand-green)',
                        borderRadius: '4px 4px 0 0', marginBottom: 4}} />
                      <div style={{fontSize: 9, color: 'var(--text-muted)', whiteSpace: 'nowrap'}}>
                        {new Date(d.date).getDate()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Members Growth */}
      {growth && (
        <div className="card">
          <div className="card-header"><div className="card-title">👥 Member Growth</div></div>
          <div className="form-row">
            {growth.status_breakdown.map(s => (
              <div key={s.membership_status} style={{
                background: 'var(--charcoal-3)', padding: 12, borderRadius: 10
              }}>
                <div style={{fontSize: 11, color: 'var(--text-muted)', textTransform: 'capitalize'}}>{s.membership_status}</div>
                <div style={{fontSize: 22, fontWeight: 700}}>{s.count}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attendance Trends */}
      {trends && trends.trends.length > 0 && (
        <div className="card">
          <div className="card-header"><div className="card-title">📅 Attendance (last 30 days)</div></div>
          <div style={{display: 'flex', gap: 4, alignItems: 'flex-end', height: 120}}>
            {trends.trends.map((d, i) => {
              const max = Math.max(...trends.trends.map(x => parseInt(x.checkins)));
              const h = max > 0 ? (parseInt(d.checkins) / max) * 100 : 0;
              return (
                <div key={i} style={{flex: 1, textAlign: 'center'}} title={`${d.checkins} check-ins, ${d.unique_members} unique`}>
                  <div style={{height: `${h}%`, minHeight: 2, background: 'var(--saffron)',
                    borderRadius: '3px 3px 0 0'}} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
