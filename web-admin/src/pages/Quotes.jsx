import { useEffect, useState } from 'react';
import {
  listQuotes, createQuote, updateQuote, deleteQuote,
  pinQuote, unpinQuote, listUpcomingPins
} from '../services/api';

export default function Quotes() {
  const [quotes, setQuotes] = useState([]);
  const [pinnedToday, setPinnedToday] = useState(null);
  const [upcomingPins, setUpcomingPins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ text: '', text_hindi: '', category: 'mindset' });
  const [msg, setMsg] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [pinTarget, setPinTarget] = useState(null); // { quote, date }

  const load = async () => {
    setLoading(true);
    try {
      const [qRes, pRes] = await Promise.all([
        listQuotes(),
        listUpcomingPins().catch(() => ({ data: { pins: [] } }))
      ]);
      setQuotes(qRes.data.quotes || []);
      setPinnedToday(qRes.data.pinned_today || null);
      setUpcomingPins(pRes.data.pins || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const resetForm = () => {
    setForm({ text: '', text_hindi: '', category: 'mindset' });
    setShowAdd(false); setEditing(null);
  };

  const showMsg = (text) => {
    setMsg(text);
    setTimeout(() => setMsg(''), 4000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await updateQuote(editing, form);
        showMsg('✅ Quote updated');
      } else {
        await createQuote(form);
        showMsg('✅ Quote added');
      }
      resetForm();
      load();
    } catch (err) { showMsg('Error: ' + (err.response?.data?.error || 'Failed')); }
  };

  const startEdit = (q) => {
    setEditing(q.quote_id);
    setForm({ text: q.text, text_hindi: q.text_hindi || '', category: q.category || 'mindset' });
    setShowAdd(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this quote? It will no longer appear in rotation.')) return;
    try {
      await deleteQuote(id);
      showMsg('Quote deactivated');
      load();
    } catch (err) { showMsg('Error deleting'); }
  };

  const handlePinNow = async (quote) => {
    try {
      await pinQuote(quote.quote_id);
      showMsg(`📌 "${quote.text.slice(0, 40)}${quote.text.length > 40 ? '...' : ''}" pinned for today`);
      load();
    } catch (err) {
      showMsg('Error pinning: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const handlePinForDate = async () => {
    if (!pinTarget?.quote || !pinTarget?.date) return;
    try {
      await pinQuote(pinTarget.quote.quote_id, { date: pinTarget.date });
      showMsg(`📌 Pinned for ${new Date(pinTarget.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}`);
      setPinTarget(null);
      load();
    } catch (err) {
      showMsg('Error: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const handleUnpin = async (date) => {
    if (!confirm(`Remove pin for ${date}? Customers will see the rotation quote instead.`)) return;
    try {
      await unpinQuote(date);
      showMsg('Pin removed');
      load();
    } catch (err) { showMsg('Error removing pin'); }
  };

  // Apply filter + search
  const visibleQuotes = quotes.filter(q => {
    if (filter === 'active' && !q.is_active) return false;
    if (filter === 'inactive' && q.is_active) return false;
    if (filter !== 'all' && filter !== 'active' && filter !== 'inactive' && q.category !== filter) return false;
    if (search && !q.text.toLowerCase().includes(search.toLowerCase())
      && !(q.text_hindi || '').includes(search)) return false;
    return true;
  });

  const today = new Date().toISOString().slice(0, 10);
  const minPinDate = today;
  const todayQuoteDisplay = pinnedToday
    ? quotes.find(q => q.quote_id === pinnedToday.quote_id)
    : null;

  return (
    <div>
      <div className="page-title">💭 Motivational Quotes Library</div>
      <div className="page-subtitle">
        {quotes.length} quotes · One shown to customers daily as "Quote of the Day"
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {/* Today's pinned quote highlight */}
      <div className="card" style={{
        background: pinnedToday ? 'var(--grad-card-saffron)' : 'var(--grad-card-green)',
        border: `1px solid ${pinnedToday ? 'rgba(255,107,0,0.4)' : 'rgba(34,168,69,0.4)'}`,
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute', top: -30, right: -10,
          fontSize: 140, fontFamily: 'Georgia, serif',
          color: pinnedToday ? 'rgba(255, 107, 0, 0.08)' : 'rgba(34, 168, 69, 0.08)',
          fontWeight: 900, pointerEvents: 'none'
        }}>{pinnedToday ? '📌' : '"'}</div>

        <div style={{
          fontSize: 11, color: pinnedToday ? 'var(--saffron-light)' : 'var(--brand-green-light)',
          textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 800, marginBottom: 8
        }}>
          {pinnedToday ? '📌 Pinned for Today' : '🔄 Auto-Rotation Today'}
        </div>

        {todayQuoteDisplay ? (
          <>
            <div style={{ fontSize: 17, fontWeight: 600, fontStyle: 'italic', lineHeight: 1.5, marginBottom: 6 }}>
              "{todayQuoteDisplay.text}"
            </div>
            {todayQuoteDisplay.text_hindi && (
              <div className="hindi" style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                "{todayQuoteDisplay.text_hindi}"
              </div>
            )}
            <div style={{ marginTop: 12 }}>
              <button className="btn btn-outline btn-sm" onClick={() => handleUnpin(today)}>
                ❌ Unpin (back to auto-rotation)
              </button>
            </div>
          </>
        ) : (
          <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            Today's quote is auto-selected from the active quotes below. Click 📌 on any quote to override.
          </div>
        )}
      </div>

      {/* Upcoming pins */}
      {upcomingPins.length > 1 && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ margin: 0 }}>📅 Scheduled Quotes ({upcomingPins.length - (pinnedToday ? 1 : 0)} upcoming)</h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcomingPins.filter(p => p.quote_date !== today).slice(0, 10).map(p => (
              <div key={p.override_id} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
                padding: 10, background: 'var(--bg-elevated)', borderRadius: 10
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'var(--saffron-light)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                    {new Date(p.quote_date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    "{p.quote_text}"
                  </div>
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => handleUnpin(p.quote_date)}>Remove</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pin-to-date modal */}
      {pinTarget && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 1000, padding: 20
        }} onClick={() => setPinTarget(null)}>
          <div className="card" style={{ maxWidth: 480, width: '100%', margin: 0 }} onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 16 }}>📌 Schedule Quote for a Date</h3>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12, fontStyle: 'italic' }}>
              "{pinTarget.quote.text}"
            </div>
            <div className="form-group">
              <label>Show on this date</label>
              <input
                type="date"
                value={pinTarget.date}
                min={minPinDate}
                onChange={e => setPinTarget({ ...pinTarget, date: e.target.value })}
              />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-primary" onClick={handlePinForDate} disabled={!pinTarget.date}>
                📌 Schedule This Quote
              </button>
              <button className="btn btn-outline" onClick={() => setPinTarget(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit form */}
      <div className="section-row">
        <h2>All Quotes ({quotes.length})</h2>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowAdd(!showAdd); }}>
          {showAdd ? '✕ Cancel' : '➕ Add Quote'}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{ marginBottom: 16 }}>{editing ? '✏️ Edit Quote' : '✨ New Quote'}</h3>
          <div className="form-group">
            <label>English Text *</label>
            <textarea
              value={form.text}
              onChange={e => setForm({...form, text: e.target.value})}
              rows={2}
              required
              placeholder="The body achieves what the mind believes."
            />
          </div>
          <div className="form-group">
            <label>Hindi Translation (optional)</label>
            <textarea
              value={form.text_hindi}
              onChange={e => setForm({...form, text_hindi: e.target.value})}
              rows={2}
              className="hindi"
              placeholder="शरीर वही हासिल करता है जो मन मानता है।"
            />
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
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="submit" className="btn btn-primary">{editing ? '💾 Update' : '✨ Add Quote'}</button>
            <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel</button>
          </div>
        </form>
      )}

      {/* Filter bar */}
      <div className="filter-bar">
        <input
          type="text"
          placeholder="🔍 Search quotes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ flex: 1, maxWidth: 320 }}
        />
        <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">All quotes</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive</option>
          <option value="mindset">Mindset</option>
          <option value="fitness">Fitness</option>
          <option value="discipline">Discipline</option>
          <option value="motivation">Motivation</option>
          <option value="festival">Festival</option>
        </select>
      </div>

      {/* Quotes table */}
      {loading ? <div className="loading">Loading...</div> : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th style={{ width: 40 }}></th>
                <th>Quote</th>
                <th>Hindi</th>
                <th>Category</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleQuotes.map(q => (
                <tr key={q.quote_id} style={q.is_pinned_today ? { background: 'var(--saffron-soft)' } : {}}>
                  <td>{q.is_pinned_today ? '📌' : ''}</td>
                  <td style={{ maxWidth: 320 }}>
                    <div style={{ fontWeight: 500 }}>"{q.text}"</div>
                  </td>
                  <td className="hindi" style={{ maxWidth: 220, color: 'var(--text-secondary)' }}>
                    {q.text_hindi || <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td><span className="badge badge-info" style={{ textTransform: 'capitalize' }}>{q.category}</span></td>
                  <td><span className={`badge badge-${q.is_active ? 'active' : 'expired'}`}>{q.is_active ? 'active' : 'inactive'}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    {q.is_active && !q.is_pinned_today && (
                      <button className="btn btn-saffron btn-sm" onClick={() => handlePinNow(q)} title="Pin as today's quote" style={{ marginRight: 4 }}>
                        📌 Pin Today
                      </button>
                    )}
                    {q.is_active && (
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => setPinTarget({ quote: q, date: today })}
                        title="Schedule for a future date"
                        style={{ marginRight: 4 }}
                      >
                        📅 Schedule
                      </button>
                    )}
                    <button className="btn btn-outline btn-sm" onClick={() => startEdit(q)} style={{ marginRight: 4 }}>Edit</button>
                    {q.is_active && (
                      <button className="btn btn-outline btn-sm" onClick={() => handleDelete(q.quote_id)}>Deactivate</button>
                    )}
                  </td>
                </tr>
              ))}
              {visibleQuotes.length === 0 && (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <span className="emoji">💭</span>
                    <h3>{search || filter !== 'all' ? 'No matching quotes' : 'No quotes yet'}</h3>
                    <p>{search || filter !== 'all' ? 'Try a different filter' : 'Add your first inspirational quote'}</p>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
