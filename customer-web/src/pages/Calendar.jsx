import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyCalendar } from '../services/api';

export default function Calendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      getMyCalendar(user.id).then(r => setDays(r.data.days || [])).catch(() => {}).finally(() => setLoading(false));
    }
  }, [user?.id]);

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const todayStr = today.toISOString().slice(0, 10);
  const monthName = today.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const checkInSet = new Set(days.filter(d => d.checked_in).map(d => d.date));
  const holidaySet = new Set(days.filter(d => d.is_holiday).map(d => d.date));

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ day: d, date: dateStr });
  }

  const dayLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const monthlyVisits = [...checkInSet].filter(d => d.startsWith(`${year}-${String(month + 1).padStart(2, '0')}`)).length;

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>📅 {monthName}</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : (
        <>
          <div className="page-hero hero-saffron">
            <span className="hero-watermark">📅</span>
            <div className="hero-label">This Month</div>
            <div className="hero-number">{monthlyVisits}<span className="hero-unit">visits</span></div>
            <div className="hero-subtitle">Keep showing up — every day counts!</div>
          </div>

          <div className="card" style={{ padding: 0 }}>
            <div className="calendar-grid">
              {dayLabels.map((l, i) => (
                <div key={`l${i}`} className="day-label">{l}</div>
              ))}
              {cells.map((c, i) => {
                if (!c) return <div key={`e${i}`} />;
                const isCheckedIn = checkInSet.has(c.date);
                const isHoliday = holidaySet.has(c.date);
                const isSunday = (i % 7) === 0;
                const isToday = c.date === todayStr;
                const cls = ['day'];
                if (isCheckedIn) cls.push('checked');
                else if (isHoliday) cls.push('holiday');
                else if (isSunday) cls.push('sunday');
                if (isToday) cls.push('today');
                return <div key={i} className={cls.join(' ')}>{c.day}</div>;
              })}
            </div>
          </div>

          <div className="calendar-legend">
            <div className="legend-item">
              <div className="legend-swatch" style={{ background: 'var(--brand-green)' }} />
              Checked in
            </div>
            <div className="legend-item">
              <div className="legend-swatch" style={{ background: 'var(--saffron)' }} />
              Holiday
            </div>
            <div className="legend-item">
              <div className="legend-swatch" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)' }} />
              Sunday
            </div>
            <div className="legend-item">
              <div className="legend-swatch" style={{ background: 'transparent', border: '2px solid var(--brand-green)' }} />
              Today
            </div>
          </div>
        </>
      )}
    </div>
  );
}
