import { useEffect, useState } from 'react';
import { listMembers, checkIn } from '../services/api';

export default function QuickCheckIn() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [recentCheckins, setRecentCheckins] = useState([]);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMembers({ status: 'active', limit: 500 })
      .then(r => setMembers(r.data.members))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!search.trim()) { setFiltered([]); return; }
    const s = search.toLowerCase();
    const matches = members.filter(m =>
      m.name.toLowerCase().includes(s) ||
      m.phone.includes(s) ||
      (m.member_code && m.member_code.toLowerCase().includes(s))
    ).slice(0, 8);
    setFiltered(matches);
  }, [search, members]);

  const handleCheckIn = async (member) => {
    try {
      const r = await checkIn(member.customer_id);
      setMsg(`✅ ${member.name} checked in! ${r.data.message}`);
      setSearch('');
      setRecentCheckins(prev => [{
        ...member,
        time: new Date().toLocaleTimeString('en-IN'),
        streak: r.data.streak?.current_streak || 0,
        message: r.data.message
      }, ...prev].slice(0, 10));
    } catch (err) {
      setMsg('❌ ' + (err.response?.data?.error || 'Failed'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>⚡ Quick Check-In</h2>
          <p>Mark walk-in member attendance from reception desk</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card">
        <div className="form-group">
          <label style={{ fontSize: 16 }}>Search member by name, phone, or member code</label>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Type to search..."
            autoFocus
            style={{ fontSize: 18, padding: '14px 18px' }}
          />
        </div>

        {filtered.length > 0 && (
          <div style={{ marginTop: 16 }}>
            {filtered.map(m => (
              <div key={m.customer_id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: 14, marginBottom: 8,
                background: 'var(--charcoal-3)', borderRadius: 8,
                border: '1px solid var(--charcoal-4)',
              }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 600 }}>{m.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {m.member_code} · {m.phone} · Expiry: {m.expiry_date ? new Date(m.expiry_date).toLocaleDateString('en-IN') : '—'}
                  </div>
                </div>
                <button className="btn btn-primary" onClick={() => handleCheckIn(m)}>
                  ✓ Check-In
                </button>
              </div>
            ))}
          </div>
        )}

        {loading && <div className="loading">Loading members...</div>}
        {!loading && search && filtered.length === 0 && (
          <div className="empty-state"><p>No members match "{search}"</p></div>
        )}
      </div>

      {recentCheckins.length > 0 && (
        <div className="card">
          <div className="card-header">
            <div className="card-title">📋 Just Checked In ({recentCheckins.length})</div>
          </div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr><th>Time</th><th>Member</th><th>Streak</th><th>Status</th></tr>
              </thead>
              <tbody>
                {recentCheckins.map((c, i) => (
                  <tr key={i}>
                    <td>{c.time}</td>
                    <td><strong>{c.name}</strong><br/><small>{c.member_code}</small></td>
                    <td>🔥 {c.streak}</td>
                    <td style={{ fontSize: 12, color: 'var(--brand-green)' }}>{c.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
