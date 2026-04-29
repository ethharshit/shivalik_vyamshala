import { useEffect, useState } from 'react';
import { listFeedback, respondFeedback } from '../services/api';

const TYPE_COLORS = {
  general: '#22A845',
  complaint: '#E74C3C',
  suggestion: '#F5C842',
  compliment: '#22A845',
  equipment: '#FF8C32',
  staff: '#9D7BFE',
  cleanliness: '#3B82F6'
};

export default function Feedback() {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState({ total: 0, open: 0, in_progress: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: 'open', type: '' });
  const [respondTo, setRespondTo] = useState(null);
  const [responseForm, setResponseForm] = useState({ admin_response: '', status: 'resolved' });
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    const params = {};
    if (filter.status) params.status = filter.status;
    if (filter.type) params.type = filter.type;
    listFeedback(params)
      .then(r => { setFeedback(r.data.feedback); setStats(r.data.stats); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [filter]);

  const handleRespond = async (e) => {
    e.preventDefault();
    try {
      await respondFeedback(respondTo, responseForm);
      setRespondTo(null); setResponseForm({ admin_response: '', status: 'resolved' });
      setMsg('✅ Response sent');
      load();
    } catch (err) { setMsg('Error'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💬 Customer Feedback</h2>
          <p>Reviews, complaints, and suggestions from members</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="stats-grid">
        <div className="stat-card"><div className="label">Total</div><div className="value">{stats.total}</div></div>
        <div className="stat-card red"><div className="label">Open</div><div className="value">{stats.open}</div></div>
        <div className="stat-card saffron"><div className="label">In Progress</div><div className="value">{stats.in_progress}</div></div>
        <div className="stat-card"><div className="label">Resolved</div><div className="value">{stats.resolved}</div></div>
      </div>

      <div className="card" style={{ padding: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <select value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})} style={{ maxWidth: 200 }}>
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <select value={filter.type} onChange={e => setFilter({...filter, type: e.target.value})} style={{ maxWidth: 200 }}>
          <option value="">All Types</option>
          <option value="general">General</option>
          <option value="complaint">Complaint</option>
          <option value="suggestion">Suggestion</option>
          <option value="compliment">Compliment</option>
          <option value="equipment">Equipment</option>
          <option value="staff">Staff</option>
          <option value="cleanliness">Cleanliness</option>
        </select>
      </div>

      {loading ? <div className="loading">Loading...</div> :
       feedback.length === 0 ? (
        <div className="card empty-state"><h3>No feedback found</h3></div>
      ) : (
        <div>
          {feedback.map(f => (
            <div key={f.feedback_id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="badge" style={{ background: TYPE_COLORS[f.type] + '30', color: TYPE_COLORS[f.type] }}>
                      {f.type}
                    </span>
                    <span className={`badge badge-${f.status === 'open' ? 'expired' : f.status === 'in_progress' ? 'pending' : 'active'}`}>
                      {f.status.replace('_', ' ')}
                    </span>
                    {f.rating && <span style={{ color: '#FFD700' }}>{'⭐'.repeat(f.rating)}</span>}
                  </div>
                  {f.subject && <h3 style={{ marginTop: 8, fontSize: 16 }}>{f.subject}</h3>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{new Date(f.created_at).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 13 }}>
                    <strong>{f.customer_name}</strong>
                    {f.member_code && <span style={{ color: 'var(--text-muted)' }}> · {f.member_code}</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{f.branch_name}</div>
                </div>
              </div>

              <div style={{ background: 'var(--charcoal-3)', padding: 12, borderRadius: 6, fontSize: 14, lineHeight: 1.6 }}>
                {f.message}
              </div>

              {f.admin_response && (
                <div style={{ marginTop: 12, padding: 12, background: 'var(--brand-green-light)', borderRadius: 6, borderLeft: '3px solid var(--brand-green)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>
                    Response by {f.responded_by_name} · {new Date(f.responded_at).toLocaleDateString('en-IN')}
                  </div>
                  <div style={{ fontSize: 14, color: '#A8E5BB' }}>{f.admin_response}</div>
                </div>
              )}

              {f.status !== 'resolved' && f.status !== 'dismissed' && (
                <div style={{ marginTop: 12 }}>
                  <button className="btn btn-primary btn-sm" onClick={() => setRespondTo(f.feedback_id)}>Respond</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {respondTo && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={handleRespond} className="card" style={{ maxWidth: 600, width: '100%', margin: 0 }}>
            <h3 style={{ marginBottom: 16 }}>Respond to Feedback</h3>
            <div className="form-group">
              <label>Your response *</label>
              <textarea value={responseForm.admin_response} onChange={e => setResponseForm({...responseForm, admin_response: e.target.value})}
                rows={4} required placeholder="Thank you for your feedback..." />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={responseForm.status} onChange={e => setResponseForm({...responseForm, status: e.target.value})}>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="dismissed">Dismissed</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="btn btn-primary">Send Response</button>
              <button type="button" className="btn btn-outline" onClick={() => setRespondTo(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
