import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function MemberDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState({ member: null, streak: null, quote: null, offers: [], expiry: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api.get(`/members/${user.id}`).catch(() => ({ data: { member: null } })),
      api.get(`/streaks/${user.id}`).catch(() => ({ data: { streak: null } })),
      api.get('/quotes/today').catch(() => ({ data: { quote: null } })),
      api.get('/offers/active').catch(() => ({ data: { offers: [] } })),
    ]).then(([m, s, q, o]) => {
      setData({
        member: m.data.member,
        streak: s.data.streak,
        quote: q.data.quote,
        offers: o.data.offers || [],
      });
    }).finally(() => setLoading(false));
  }, [user]);

  if (loading) return <div className="loading" style={{ padding: 40 }}>Loading...</div>;

  const m = data.member || {};
  const streak = data.streak || { current_streak: 0, longest_streak: 0 };
  const streakEmoji = streak.current_streak === 0 ? '💤'
    : streak.current_streak >= 90 ? '👑'
    : streak.current_streak >= 30 ? '🔥🔥' : '🔥';

  const expiryDate = m.expiry_date ? new Date(m.expiry_date) : null;
  const daysToExpiry = expiryDate ? Math.ceil((expiryDate - new Date()) / 86400000) : null;
  const expiryWarning = daysToExpiry !== null && daysToExpiry <= 7;

  return (
    <div className="member-shell">
      {/* Header */}
      <header className="member-header">
        <div>
          <h1 style={{ fontSize: 18, margin: 0 }}>{m.name || 'Member'}</h1>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '2px 0 0' }}>
            {m.member_code} · {m.branch_name}
          </p>
        </div>
        <div className="streak-pill" onClick={() => navigate('/member/calendar')}>
          <span style={{ fontSize: 18 }}>{streakEmoji}</span>
          <span>{streak.current_streak}</span>
        </div>
      </header>

      {/* Expiry warning */}
      {expiryWarning && (
        <div className="alert alert-warning" style={{ margin: '12px 16px' }}>
          ⚠️ Your membership expires in {daysToExpiry} day{daysToExpiry !== 1 ? 's' : ''}. Visit reception to renew.
        </div>
      )}

      {/* Quote of the day */}
      {data.quote && (
        <div className="member-card quote-card">
          <p className="quote-text">"{data.quote.text}"</p>
          {data.quote.text_hindi && <p className="quote-hindi">"{data.quote.text_hindi}"</p>}
        </div>
      )}

      {/* Stats grid */}
      <div className="member-stats-grid">
        <div className="member-stat" onClick={() => navigate('/member/stats')}>
          <div className="value">{streak.current_streak}</div>
          <div className="label">🔥 Current Streak</div>
        </div>
        <div className="member-stat">
          <div className="value">{streak.longest_streak}</div>
          <div className="label">🏆 Best Streak</div>
        </div>
        <div className="member-stat" onClick={() => navigate('/member/bmi')}>
          <div className="value">{m.initial_bmi || '—'}</div>
          <div className="label">📊 BMI</div>
        </div>
        <div className="member-stat">
          <div className="value">{daysToExpiry !== null ? daysToExpiry : '—'}</div>
          <div className="label">📅 Days Left</div>
        </div>
      </div>

      {/* Offers banner */}
      {data.offers.length > 0 && (
        <div className="offers-banner" onClick={() => navigate('/member/offers')}>
          <div>
            <strong>🎉 {data.offers.length} active offer{data.offers.length > 1 ? 's' : ''}</strong>
            <p style={{ fontSize: 12, margin: '4px 0 0', color: 'var(--text-secondary)' }}>
              Tap to view festival deals
            </p>
          </div>
          <span style={{ fontSize: 20 }}>→</span>
        </div>
      )}

      {/* Menu grid */}
      <div className="member-menu">
        <div className="menu-tile" onClick={() => navigate('/member/calendar')}>
          <div className="emoji">📅</div>
          <div>Calendar</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/leaderboard')}>
          <div className="emoji">🏆</div>
          <div>Leaderboard</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/payments')}>
          <div className="emoji">💳</div>
          <div>Payments</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/bmi')}>
          <div className="emoji">📊</div>
          <div>BMI History</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/offers')}>
          <div className="emoji">🎁</div>
          <div>Offers</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/feedback')}>
          <div className="emoji">💬</div>
          <div>Feedback</div>
        </div>
        <div className="menu-tile" onClick={() => navigate('/member/profile')}>
          <div className="emoji">👤</div>
          <div>Profile</div>
        </div>
        <div className="menu-tile" onClick={logout}>
          <div className="emoji">🚪</div>
          <div>Logout</div>
        </div>
      </div>

      <p style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-muted)', marginTop: 24, paddingBottom: 24 }}>
        स्वस्थ रहो, मजबूत रहो 💪
      </p>
    </div>
  );
}
