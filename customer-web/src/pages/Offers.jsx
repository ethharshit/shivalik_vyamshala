import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listActiveOffers } from '../services/api';

export default function Offers() {
  const navigate = useNavigate();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listActiveOffers()
      .then(r => {
        setOffers(r.data.offers || []);
        localStorage.setItem('svg_customer_offers_seen_at', new Date().toISOString());
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const formatDiscount = (o) => {
    if (!o.discount_value) return null;
    if (o.offer_type === 'percent') return `${o.discount_value}% OFF`;
    if (o.offer_type === 'flat') return `₹${o.discount_value} OFF`;
    if (o.offer_type === 'free_days') return `+${o.discount_value} FREE DAYS`;
    return `₹${o.discount_value} OFF`;
  };

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>🎁 Active Offers</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : offers.length === 0 ? (
        <div className="empty-state">
          <span className="emoji">🎁</span>
          <h3>No active offers right now</h3>
          <p>Check back during festivals!</p>
        </div>
      ) : (
        offers.map(o => {
          const daysLeft = o.valid_till ? Math.ceil((new Date(o.valid_till) - new Date()) / 86400000) : null;
          const discountText = formatDiscount(o);
          return (
            <div key={o.offer_id} className="card" style={{
              borderColor: 'var(--saffron)',
              background: 'linear-gradient(135deg, var(--saffron-light), transparent)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div className="card-title" style={{ marginBottom: 0 }}>{o.title}</div>
                {daysLeft !== null && daysLeft <= 3 && daysLeft > 0 && (
                  <span className="badge badge-danger">Ending in {daysLeft}d</span>
                )}
              </div>
              {o.festival_tag && (
                <div style={{ fontSize: 11, color: 'var(--saffron)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 }}>
                  {o.festival_tag}
                </div>
              )}
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {o.description}
              </div>
              {discountText && (
                <div style={{ marginTop: 8, fontSize: 16, fontWeight: 700, color: 'var(--saffron)' }}>
                  {discountText}
                </div>
              )}
              {o.valid_till && (
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                  Valid till {new Date(o.valid_till).toLocaleDateString('en-IN')}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
