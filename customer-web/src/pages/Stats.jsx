import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyStats, getMyStreak } from '../services/api';

export default function Stats() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [streak, setStreak] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      Promise.all([
        getMyStats(user.id).then(r => setStats(r.data.stats)).catch(() => {}),
        getMyStreak(user.id).then(r => setStreak(r.data.streak)).catch(() => {}),
      ]).finally(() => setLoading(false));
    }
  }, [user?.id]);

  const total = stats?.total_visits ?? stats?.total_checkins ?? 0;
  const thisMonth = stats?.this_month ?? stats?.this_month_checkins ?? 0;
  const memberSince = stats?.member_since || stats?.admission_date;
  const daysActive = memberSince ? Math.floor((new Date() - new Date(memberSince)) / 86400000) : 0;
  const avgPerMonth = daysActive > 0 ? Math.round(total / (daysActive / 30) * 10) / 10 : 0;

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>📊 My Progress</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <>
          <div className="page-hero hero-green">
            <span className="hero-watermark">🏋️</span>
            <div className="hero-label">Lifetime Workouts</div>
            <div className="hero-number">{total}<span className="hero-unit">visits</span></div>
            <div className="hero-subtitle">
              {memberSince
                ? `Member for ${daysActive} days`
                : 'Keep showing up!'}
            </div>
            {streak?.best_streak > 0 && (
              <div className="hero-pill">⭐ BEST STREAK: {streak.best_streak} DAYS</div>
            )}
          </div>

          <div className="stat-blocks">
            <div className="stat-block">
              <div className="label">🔥 Current Streak</div>
              <div className="value" style={{ color: 'var(--brand-green-light)' }}>
                {streak?.current_streak || 0}
              </div>
              <div className="sub">days in a row</div>
            </div>
            <div className="stat-block">
              <div className="label">📅 This Month</div>
              <div className="value" style={{ color: 'var(--saffron-light)' }}>
                {thisMonth}
              </div>
              <div className="sub">visits so far</div>
            </div>
            <div className="stat-block">
              <div className="label">📈 Average</div>
              <div className="value">{avgPerMonth}</div>
              <div className="sub">visits / month</div>
            </div>
            <div className="stat-block">
              <div className="label">🎯 This Week</div>
              <div className="value">{stats?.this_week_checkins || 0}</div>
              <div className="sub">visits</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Member Journey</div>
            <div className="card-row">
              <span className="label">Member since</span>
              <span className="value">{memberSince ? new Date(memberSince).toLocaleDateString('en-IN') : '-'}</span>
            </div>
            <div className="card-row">
              <span className="label">Last visit</span>
              <span className="value">{stats?.last_visit ? new Date(stats.last_visit).toLocaleDateString('en-IN') : 'Never'}</span>
            </div>
            <div className="card-row">
              <span className="label">Branch rank</span>
              <span className="value">#{stats?.rank_in_branch || '-'}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
