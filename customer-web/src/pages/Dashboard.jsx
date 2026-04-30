import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  quoteOfDay, listActiveOffers, getMyStats, getMyProfile,
  activeAnnouncements, getMyStreak
} from '../services/api';
import { useNotifications } from '../hooks/useNotifications';
import Toast from '../components/Toast.jsx';
import Weightlifter from '../components/Weightlifter.jsx';

const greetByHour = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
};

const streakState = (s) => {
  if (s === 0) return { cls: 'cold', label: 'Start your streak today', emoji: '💤' };
  if (s >= 90) return { cls: 'legend', label: 'Legend status 👑', emoji: '👑' };
  if (s >= 30) return { cls: 'hot', label: 'On fire!', emoji: '🔥' };
  if (s >= 7) return { cls: '', label: 'Keep going strong', emoji: '🔥' };
  return { cls: '', label: 'Building momentum', emoji: '🔥' };
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [quote, setQuote] = useState(null);
  const [offers, setOffers] = useState([]);
  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);
  const [streak, setStreak] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [seenAnnouncementIds, setSeenAnnouncementIds] = useState([]);
  const { counts, markAnnouncementsSeen } = useNotifications(user?.id);
  const [toastItems, setToastItems] = useState([]);
  const [toastShown, setToastShown] = useState(false);

  useEffect(() => {
    quoteOfDay().then(r => setQuote(r.data.quote)).catch(() => {});
    listActiveOffers().then(r => setOffers(r.data.offers || [])).catch(() => {});
    activeAnnouncements().then(r => setAnnouncements(r.data.announcements || [])).catch(() => {});

    try {
      const seen = JSON.parse(localStorage.getItem('svg_customer_seen_announcements') || '[]');
      setSeenAnnouncementIds(seen);
    } catch (e) {}

    if (user?.id) {
      getMyStats(user.id).then(r => setStats(r.data.stats)).catch(() => {});
      getMyProfile(user.id).then(r => setProfile(r.data.member)).catch(() => {});
      getMyStreak(user.id).then(r => setStreak(r.data.streak)).catch(() => {});
    }
  }, [user?.id]);

  useEffect(() => {
    if (toastShown || counts.total === 0) return;
    const items = [];
    if (counts.messages > 0) items.push({ icon: '💬', label: `${counts.messages} new message${counts.messages > 1 ? 's' : ''} from your trainer`, route: '/messages' });
    if (counts.announcements > 0) items.push({ icon: '📢', label: `${counts.announcements} new announcement${counts.announcements > 1 ? 's' : ''}`, route: '#announcements' });
    if (counts.dietNew) items.push({ icon: '🥗', label: 'Your diet chart has been updated', route: '/diet' });
    if (counts.alerts > 0) items.push({ icon: '🔔', label: `${counts.alerts} new alert${counts.alerts > 1 ? 's' : ''}`, route: '/notifications' });
    if (items.length > 0) { setToastItems(items); setToastShown(true); }
  }, [counts, toastShown]);

  const newAnnouncements = announcements.filter(a => !seenAnnouncementIds.includes(a.announcement_id));
  const handleViewAnnouncements = () => {
    markAnnouncementsSeen();
    setSeenAnnouncementIds(announcements.map(a => a.announcement_id));
  };

  const currentStreak = streak?.current_streak || 0;
  const sState = streakState(currentStreak);
  const expiryDays = profile?.expiry_date
    ? Math.ceil((new Date(profile.expiry_date) - new Date()) / 86400000)
    : null;

  return (
    <div>
      <Toast
        items={toastItems}
        onDismiss={() => setToastItems([])}
        onItemClick={(it) => {
          if (it.route === '#announcements') {
            handleViewAnnouncements();
            document.getElementById('announcements')?.scrollIntoView({ behavior: 'smooth' });
          } else navigate(it.route);
        }}
      />

      {/* Hero greeting + brand mark */}
      <div className="hero-header">
        <div className="hero-greeting">
          <div className="label">{greetByHour()}, champion</div>
          <div className="name">{user?.name || 'Member'} 💪</div>
        </div>
      </div>

      {/* Big streak hero card */}
      <div className={`streak-hero ${sState.cls}`}>
        <div className="lifter-corner">
          <Weightlifter size={70} color="white" opacity={0.92} />
        </div>
        <div className="label">Current Streak</div>
        <div className="number">
          {currentStreak}<span className="unit">days</span>
        </div>
        <div className="subtitle">{sState.label}</div>
        {streak?.best_streak > 0 && (
          <div className="badge-state">PERSONAL BEST: {streak.best_streak} DAYS</div>
        )}
      </div>

      {/* Quote of the day */}
      {quote && (
        <div className="quote-card">
          <div className="quote-label">DAILY MOTIVATION</div>
          <p>{quote.text}</p>
          {quote.text_hindi && <p className="hindi-quote">{quote.text_hindi}</p>}
        </div>
      )}

      {/* Stats grid - 3 colored tiles */}
      <div className="stats-grid">
        <div className="stat-tile tile-green">
          <span className="stat-icon">🏋️</span>
          <div className="stat-value">{stats?.total_visits || stats?.total_checkins || 0}</div>
          <div className="stat-label">Total Visits</div>
        </div>
        <div className="stat-tile tile-saffron">
          <span className="stat-icon">📅</span>
          <div className="stat-value">{stats?.this_month || stats?.this_month_checkins || 0}</div>
          <div className="stat-label">This Month</div>
        </div>
        <div className="stat-tile tile-purple">
          <span className="stat-icon">🏆</span>
          <div className="stat-value">{streak?.best_streak || 0}</div>
          <div className="stat-label">Best Streak</div>
        </div>
      </div>

      {/* Membership strip with smart info */}
      {profile && (
        <div className="membership-strip">
          <div>
            <div className="label">Member ID</div>
            <div className="value">{profile.member_code}</div>
          </div>
          {expiryDays !== null && (
            <div style={{ textAlign: 'right' }}>
              <div className="label">Plan Status</div>
              <div className={`value ${expiryDays < 7 ? 'warning' : 'green'}`}>
                {expiryDays > 0 ? `${expiryDays} days left` : 'Expired'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Announcements with NEW indicators */}
      {announcements.length > 0 && (
        <div id="announcements" className={`announce-card ${newAnnouncements.length > 0 ? 'has-new' : ''}`}>
          <div className="announce-header">
            <div className="title">
              📢 {newAnnouncements.length > 0
                ? `${newAnnouncements.length} New Announcement${newAnnouncements.length > 1 ? 's' : ''}`
                : 'Announcements'}
            </div>
            {newAnnouncements.length > 0 && (
              <button className="btn-mark-read" onClick={handleViewAnnouncements}>
                Mark all read
              </button>
            )}
          </div>
          {announcements.slice(0, 4).map(a => {
            const isNew = !seenAnnouncementIds.includes(a.announcement_id);
            return (
              <div key={a.announcement_id} className={`announce-item ${isNew ? 'new-item' : ''}`}>
                <div className="indicator" />
                <div className="body">
                  <strong>{a.title}</strong>
                  <p>{a.body}</p>
                  {a.created_at && (
                    <div className="meta">{new Date(a.created_at).toLocaleDateString('en-IN')}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Active Offers - horizontal scroll */}
      {offers.length > 0 && (
        <>
          <div className="section-header">
            <h3>🎁 Festival Offers</h3>
            <Link to="/offers" className="link">View all →</Link>
          </div>
          <div className="offers-strip">
            {offers.slice(0, 5).map(o => {
              const daysLeft = o.valid_till ? Math.ceil((new Date(o.valid_till) - new Date()) / 86400000) : null;
              const showEnding = daysLeft !== null && daysLeft <= 3 && daysLeft > 0;
              const discount = o.discount_value
                ? (o.offer_type === 'percent' ? `${o.discount_value}% OFF`
                  : o.offer_type === 'free_days' ? `+${o.discount_value} DAYS`
                  : `₹${o.discount_value} OFF`)
                : null;
              return (
                <Link to="/offers" key={o.offer_id} className="offer-tile" style={{ textDecoration: 'none', color: 'inherit' }}>
                  {showEnding && <span className="ending-soon">{daysLeft}D LEFT</span>}
                  {o.festival_tag && <span className="festival-tag">{o.festival_tag}</span>}
                  <div className="title">{o.title}</div>
                  <div className="description">{o.description || ''}</div>
                  {discount && <div className="discount-big">{discount}</div>}
                </Link>
              );
            })}
          </div>
        </>
      )}

      {/* Section header for menu */}
      <div className="section-header">
        <h3>Explore</h3>
      </div>

      {/* Menu grid */}
      <div className="menu-grid">
        <Link to="/stats" className="menu-card">
          <span className="menu-emoji">📊</span>
          <span className="menu-text">My Stats</span>
          <div className="menu-sub">Progress & visits</div>
        </Link>
        <Link to="/bmi" className="menu-card">
          <span className="menu-emoji">⚖️</span>
          <span className="menu-text">BMI Tracker</span>
          <div className="menu-sub">Body progress</div>
        </Link>
        <Link to="/diet" className="menu-card">
          {counts.dietNew && <span className="notif-badge-dot" />}
          <span className="menu-emoji">🥗</span>
          <span className="menu-text">Diet Chart</span>
          <div className="menu-sub">From your trainer</div>
        </Link>
        <Link to="/messages" className="menu-card">
          {counts.messages > 0 && <span className="notif-badge">{counts.messages}</span>}
          <span className="menu-emoji">💬</span>
          <span className="menu-text">Messages</span>
          <div className="menu-sub">Trainer notes</div>
        </Link>
        <Link to="/payments" className="menu-card">
          <span className="menu-emoji">💳</span>
          <span className="menu-text">Payments</span>
          <div className="menu-sub">Receipts</div>
        </Link>
        <Link to="/notifications" className="menu-card">
          {counts.alerts > 0 && <span className="notif-badge">{counts.alerts}</span>}
          <span className="menu-emoji">🔔</span>
          <span className="menu-text">Alerts</span>
          <div className="menu-sub">Important info</div>
        </Link>
        <Link to="/calendar" className="menu-card">
          <span className="menu-emoji">📅</span>
          <span className="menu-text">Calendar</span>
          <div className="menu-sub">Check-in history</div>
        </Link>
        <Link to="/feedback" className="menu-card">
          <span className="menu-emoji">📝</span>
          <span className="menu-text">Feedback</span>
          <div className="menu-sub">Tell us how we're doing</div>
        </Link>
      </div>
    </div>
  );
}
