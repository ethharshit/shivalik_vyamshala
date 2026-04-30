import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyDiet } from '../services/api';

const MEAL_INFO = {
  breakfast:    { emoji: '🌅', label: 'Breakfast',   time: '6:00 - 8:00 AM' },
  mid_morning:  { emoji: '🍎', label: 'Mid-Morning', time: '10:00 - 11:00 AM' },
  lunch:        { emoji: '🍱', label: 'Lunch',       time: '1:00 - 2:00 PM' },
  snack:        { emoji: '🥤', label: 'Snack',       time: '4:00 - 5:00 PM' },
  dinner:       { emoji: '🍽️', label: 'Dinner',      time: '7:00 - 8:00 PM' },
  night:        { emoji: '🌙', label: 'Night',       time: '9:00 - 10:00 PM' },
};

const ORDER = ['breakfast', 'mid_morning', 'lunch', 'snack', 'dinner', 'night'];

export default function Diet() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meals, setMeals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      getMyDiet(user.id)
        .then(r => {
          setMeals(r.data.diet || []);
          localStorage.setItem('svg_customer_diet_seen_at', new Date().toISOString());
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user?.id]);

  // Sort by predefined order
  const sorted = [...meals].sort(
    (a, b) => ORDER.indexOf(a.meal_type) - ORDER.indexOf(b.meal_type)
  );

  const totalCalories = sorted.reduce((s, m) => s + (parseFloat(m.calories) || 0), 0);

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>🥗 Diet Chart</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : sorted.length === 0 ? (
        <>
          <div className="page-hero hero-dark">
            <span className="hero-watermark">🥗</span>
            <div className="hero-label">No Diet Plan Yet</div>
            <div className="hero-number" style={{ fontSize: 36 }}>—</div>
            <div className="hero-subtitle">Your trainer will create a personalized plan for you.</div>
          </div>
        </>
      ) : (
        <>
          <div className="page-hero hero-green">
            <span className="hero-watermark">🥗</span>
            <div className="hero-label">Your Daily Plan</div>
            <div className="hero-number">{Math.round(totalCalories)}<span className="hero-unit">cal/day</span></div>
            <div className="hero-subtitle">{sorted.length} meals planned by your trainer</div>
            <div className="hero-pill">FOLLOW DAILY FOR BEST RESULTS</div>
          </div>

          {sorted.map((m, i) => {
            const info = MEAL_INFO[m.meal_type] || { emoji: '🍴', label: m.meal_type, time: '' };
            return (
              <div key={i} className="meal-card">
                <div className="meal-header">
                  <span className="meal-emoji">{info.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div className="meal-title">{info.label}</div>
                    <div className="meal-time">{info.time}</div>
                  </div>
                </div>
                <div className="items-list">{m.items}</div>
                {(m.calories || m.notes) && (
                  <div className="meal-footer">
                    {m.calories && <span className="calories">{m.calories} cal</span>}
                    {m.notes && <span className="meal-note">💡 {m.notes}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
