import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { myAlerts, requestRenewal } from '../services/api';

export default function Notifications() {
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    myAlerts().then(r => setAlerts(r.data.alerts || [])).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleRenewal = async () => {
    setRequesting(true);
    try {
      await requestRenewal();
      setRequested(true);
    } catch (e) {
      alert('Failed to send renewal request');
    } finally {
      setRequesting(false);
    }
  };

  const expiring = alerts.find(a => a.type === 'membership_expiring' || a.type === 'expiring_soon');

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>🔔 Notifications</h2>
      </div>

      {expiring && !requested && (
        <div className="card" style={{ borderColor: 'var(--saffron)' }}>
          <div className="card-title">⚠️ Membership Expiring Soon</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
            {expiring.message || `Your plan expires in ${expiring.days_context || 'a few'} days. Renew to keep your streak going!`}
          </div>
          <button className="btn-primary" onClick={handleRenewal} disabled={requesting}>
            {requesting ? 'Sending...' : 'Request Renewal'}
          </button>
        </div>
      )}

      {requested && (
        <div className="alert alert-success" style={{ margin: 16 }}>
          ✅ Renewal request sent. Reception will contact you shortly.
        </div>
      )}

      {loading ? <div className="loading">Loading...</div> : alerts.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">🔔</span>
          <h3>No notifications</h3>
        </div>
      ) : (
        alerts.map(a => (
          <div key={a.alert_id} className="list-item">
            <div className="item-title">{a.title || a.type}</div>
            <div className="item-subtitle" style={{ marginTop: 4 }}>{a.message}</div>
            {a.created_at && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                {new Date(a.created_at).toLocaleString('en-IN')}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
