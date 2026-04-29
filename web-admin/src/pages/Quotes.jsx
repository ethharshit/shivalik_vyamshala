import { useEffect, useState } from 'react';
import { listQuotes, createQuote, updateQuote, deleteQuote } from '../services/api';

const listQuotesAPI = async () => {
  // re-use admin endpoint via fetch (already exported)
  return await listQuotes();
};

export default function Quotes() {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ text: '', text_hindi: '', category: 'mindset' });
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    listQuotes().then(r => setQuotes(r.data.quotes || [])).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const resetForm = () => {
    setForm({ text: '', text_hindi: '', category: 'mindset' });
    setShowAdd(false); setEditing(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateQuote(editing, form);
        setMsg('✅ Quote updated');
      } else {
        await createQuote(form);
        setMsg('✅ Quote added');
      }
      resetForm(); load();
    } catch (err) { setMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const startEdit = (q) => {
    setEditing(q.quote_id);
    setForm({ text: q.text, text_hindi: q.text_hindi || '', category: q.category || 'mindset' });
    setShowAdd(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this quote?')) return;
    try {
      await deleteQuote(id);
      setMsg('Quote deactivated');
      load();
    } catch (err) { setMsg('Error'); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💭 Motivational Quotes Library</h2>
          <p>{quotes.length} quotes · One is shown to customers daily as "Quote of the Day"</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowAdd(!showAdd); }}>
          {showAdd ? 'Cancel' : '➕ Add Quote'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {showAdd && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>{editing ? 'Edit Quote' : 'New Quote'}</h3>
          <div className="form-group">
            <label>English Text *</label>
            <textarea value={form.text} onChange={e => setForm({...form, text: e.target.value})} rows={2} required
              placeholder="The body achieves what the mind believes." />
          </div>
          <div className="form-group">
            <label>Hindi Translation (optional)</label>
            <textarea value={form.text_hindi} onChange={e => setForm({...form, text_hindi: e.target.value})} rows={2}
              placeholder="शरीर वही हासिल करता है जो मन मानता है।" />
          </div>
          <div className="form-group">
            <label>Category</label>
            <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
              <option value="mindset">Mindset</option>
              <option value="fitness">Fitness</option>
              <option value="discipline">Discipline</option>
              <option value="motivation">Motivation</option>
              <option value="festival">Festival</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add Quote'}</button>
        </form>
      )}

      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Quote</th><th>Hindi</th><th>Category</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {quotes.map(q => (
                <tr key={q.quote_id}>
                  <td style={{ maxWidth: 300 }}>{q.text}</td>
                  <td style={{ maxWidth: 250, fontFamily: "'Noto Sans Devanagari', sans-serif" }}>{q.text_hindi || '—'}</td>
                  <td><span className="badge badge-pending">{q.category}</span></td>
                  <td><span className={`badge badge-${q.is_active ? 'active' : 'expired'}`}>{q.is_active ? 'active' : 'inactive'}</span></td>
                  <td>
                    <button className="btn btn-outline btn-sm" onClick={() => startEdit(q)}>Edit</button>
                    {q.is_active && <button className="btn btn-outline btn-sm" onClick={() => handleDelete(q.quote_id)} style={{ marginLeft: 4 }}>Deactivate</button>}
                  </td>
                </tr>
              ))}
              {quotes.length === 0 && <tr><td colSpan={5} className="empty-state"><h3>No quotes yet</h3></td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
