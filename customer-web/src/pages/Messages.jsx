import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { myMessages, markMessageRead } from '../services/api';

export default function Messages() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    myMessages().then(r => setMessages(r.data.messages || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleClick = async (m) => {
    if (!m.is_read) {
      try {
        await markMessageRead(m.id);
        setMessages(messages.map(x => x.id === m.id ? { ...x, is_read: true } : x));
      } catch (e) {}
    }
  };

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>💬 Messages</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : messages.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">💬</span>
          <h3>No messages yet</h3>
          <p>Your trainer will send motivation here.</p>
        </div>
      ) : (
        messages.map(m => (
          <div key={m.id} className="list-item" onClick={() => handleClick(m)} style={{
            borderColor: !m.is_read ? 'var(--brand-green)' : 'var(--charcoal-4)',
            cursor: 'pointer'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="item-title">From {m.sender_name || 'Trainer'}</div>
              {!m.is_read && <span className="badge badge-success">NEW</span>}
            </div>
            <div className="item-subtitle" style={{ marginTop: 6, color: 'var(--text-primary)' }}>
              {m.message}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
              {m.sent_at ? new Date(m.sent_at).toLocaleString('en-IN') : ''}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
