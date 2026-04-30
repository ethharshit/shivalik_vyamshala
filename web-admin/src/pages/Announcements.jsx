import { useEffect, useState } from 'react';
import { listAllAnnouncements, createAnnouncement, deleteAnnouncement, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TYPE_COLORS = {
  general: 'var(--brand-green)',
  urgent: 'var(--red)',
  event: 'var(--saffron)',
  closure: '#9D7BFE',
  celebration: 'var(--gold)',
};

const TYPE_EMOJIS = {
  general: '📢',
  urgent: '🚨',
  event: '🎉',
  closure: '🚫',
  celebration: '🎊',
};

export default function Announcements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    title: '', body: '', type: 'general', audience: 'all',
    branch_id: user.branch_id || '', valid_till: '', is_pinned: false
  });
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    listAllAnnouncements()
      .then(r => setAnnouncements(r.data.announcements))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, branch_id: form.branch_id || null, valid_till: form.valid_till || null };
      await createAnnouncement(payload);
      setMsg('✅ Announcement posted');
      setShowAdd(false);
      setForm({ title: '', body: '', type: 'general', audience: 'all', branch_id: user.branch_id || '', valid_till: '', is_pinned: false });
      load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      await deleteAnnouncement(id);
      setMsg('Removed');
      load();
    } catch (err) { setMsg('Error'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>📢 Announcements</h2>
          <p>Send messages to members and staff in your branch</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
          {showAdd ? 'Cancel' : '➕ New Announcement'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {showAdd && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>New Announcement</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
              <input value={form.title} onChange={e => setForm({...form, title: e.target.value})} required maxLength={200} placeholder="e.g., Holi celebration on March 8th!" />
            </div>
            <div className="form-group">
              <label>Type</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="general">📢 General</option>
                <option value="urgent">🚨 Urgent</option>
                <option value="event">🎉 Event</option>
                <option value="closure">🚫 Closure</option>
                <option value="celebration">🎊 Celebration</option>
              </select>
            </div>
            <div className="form-group">
              <label>Audience</label>
              <select value={form.audience} onChange={e => setForm({...form, audience: e.target.value})}>
                <option value="all">Everyone</option>
                <option value="customers">Customers only</option>
                <option value="staff">Staff only</option>
              </select>
            </div>
            {user.role === 'admin' && (
              <div className="form-group">
                <label>Branch (blank = all branches)</label>
                <select value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})}>
                  <option value="">All Branches</option>
                  {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>Expires On (optional)</label>
              <input type="datetime-local" value={form.valid_till}
                onChange={e => setForm({...form, valid_till: e.target.value})} />
            </div>
          </div>
          <div className="form-group">
            <label>Message *</label>
            <textarea value={form.body} onChange={e => setForm({...form, body: e.target.value})} rows={4} required
              placeholder="Write your announcement here..." />
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input type="checkbox" checked={form.is_pinned}
                onChange={e => setForm({...form, is_pinned: e.target.checked})}
                style={{ width: 'auto' }} />
              📌 Pin to top
            </label>
          </div>
          <button type="submit" className="btn btn-primary">Post Announcement</button>
        </form>
      )}

      {loading ? <div className="loading">Loading...</div> :
       announcements.length === 0 ? (
        <div className="card empty-state"><h3>No announcements yet</h3><p>Click "New Announcement" to post one</p></div>
      ) : (
        <div>
          {announcements.map(a => {
            const isExpired = a.valid_till && new Date(a.valid_till) < new Date();
            return (
              <div key={a.announcement_id} className="card" style={{
                borderLeft: `4px solid ${TYPE_COLORS[a.type]}`,
                opacity: isExpired ? 0.5 : 1
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <div>
                    <h3 style={{ fontSize: 18, color: TYPE_COLORS[a.type] }}>
                      {TYPE_EMOJIS[a.type]} {a.title}
                      {a.is_pinned && <span style={{ marginLeft: 8 }}>📌</span>}
                    </h3>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      {a.posted_by_name} · {new Date(a.created_at).toLocaleString('en-IN')} · {a.branch_name || 'All branches'} · For: {a.audience}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {isExpired && <span className="badge badge-expired">EXPIRED</span>}
                    <button className="btn btn-outline btn-sm" onClick={() => handleDelete(a.announcement_id)} style={{ marginLeft: 8 }}>
                      Delete
                    </button>
                  </div>
                </div>
                <div style={{ background: 'var(--charcoal-3)', padding: 12, borderRadius: 6, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {a.body}
                </div>
                {a.valid_till && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                    Valid until: {new Date(a.valid_till).toLocaleString('en-IN')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
