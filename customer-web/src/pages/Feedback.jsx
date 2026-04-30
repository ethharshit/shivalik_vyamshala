import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitFeedback, myFeedback } from '../services/api';

const TYPES = [
  { v: 'general', l: 'General' },
  { v: 'complaint', l: 'Complaint' },
  { v: 'suggestion', l: 'Suggestion' },
  { v: 'compliment', l: 'Compliment' },
  { v: 'equipment', l: 'Equipment' },
  { v: 'staff', l: 'Staff' },
  { v: 'cleanliness', l: 'Cleanliness' },
];

export default function Feedback() {
  const navigate = useNavigate();
  const [type, setType] = useState('general');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [past, setPast] = useState([]);

  useEffect(() => { loadPast(); }, []);

  const loadPast = async () => {
    try {
      const r = await myFeedback();
      setPast(r.data.feedback || []);
    } catch (e) {}
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setSubmitting(true);
    try {
      await submitFeedback({ type, rating, message, is_anonymous: isAnonymous });
      setSuccess('Thank you! Your feedback has been submitted.');
      setMessage('');
      setRating(5);
      setType('general');
      setIsAnonymous(false);
      loadPast();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit');
    } finally { setSubmitting(false); }
  };

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>📝 Feedback</h2>
      </div>

      <form onSubmit={handleSubmit} className="card">
        <div className="card-title">Submit New</div>

        {success && <div className="alert alert-success">{success}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label>Type</label>
          <select value={type} onChange={e => setType(e.target.value)}>
            {TYPES.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label>Rating</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {[1, 2, 3, 4, 5].map(r => (
              <button type="button" key={r} onClick={() => setRating(r)} style={{
                background: rating >= r ? 'var(--saffron)' : 'var(--charcoal-3)',
                color: rating >= r ? 'white' : 'var(--text-muted)',
                width: 40, height: 40, padding: 0, borderRadius: 8, fontSize: 20
              }}>★</button>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label>Your message</label>
          <textarea value={message} onChange={e => setMessage(e.target.value)} rows={4} required
            placeholder="Share your thoughts..." />
        </div>

        <label style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={isAnonymous} onChange={e => setIsAnonymous(e.target.checked)} />
          Submit anonymously
        </label>

        <button type="submit" className="btn-primary" disabled={submitting} style={{ marginTop: 16 }}>
          {submitting ? 'Sending...' : 'Submit Feedback'}
        </button>
      </form>

      {past.length > 0 && (
        <>
          <div style={{ padding: '16px 16px 8px', fontSize: 14, color: 'var(--text-secondary)' }}>Past feedback</div>
          {past.map(f => (
            <div key={f.feedback_id} className="list-item">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div className="item-title" style={{ textTransform: 'capitalize' }}>{f.type}</div>
                <span className={`badge badge-${f.status === 'resolved' ? 'success' : 'warning'}`}>{f.status}</span>
              </div>
              <div className="item-subtitle" style={{ marginTop: 6 }}>{f.message}</div>
              {f.admin_response && (
                <div style={{ marginTop: 10, padding: 10, background: 'var(--brand-green-light)', borderRadius: 6, fontSize: 13 }}>
                  <strong style={{ color: 'var(--brand-green)' }}>Response:</strong> {f.admin_response}
                </div>
              )}
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
                {f.created_at ? new Date(f.created_at).toLocaleDateString('en-IN') : ''}
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
