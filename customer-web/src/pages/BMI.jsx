import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyBMI } from '../services/api';

const bmiColor = (bmi) => {
  if (!bmi) return 'hero-dark';
  if (bmi < 18.5) return 'hero-blue';
  if (bmi < 25) return 'hero-green';
  if (bmi < 30) return 'hero-saffron';
  return 'hero-purple';
};

const bmiAdvice = (cat) => {
  const m = {
    underweight: 'Focus on calorie-dense nutrition + strength training',
    normal: 'Maintain your routine — you\'re on track!',
    overweight: 'Add cardio sessions — your trainer can help plan',
    obese: 'Work closely with your trainer for a customized plan',
  };
  return m[cat?.toLowerCase()] || 'Track changes monthly with your trainer';
};

export default function BMI() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      getMyBMI(user.id).then(r => setHistory(r.data.history || [])).catch(() => {}).finally(() => setLoading(false));
    }
  }, [user?.id]);

  const latest = history[0];
  const previous = history[1];
  const change = latest && previous
    ? (parseFloat(latest.weight_kg) - parseFloat(previous.weight_kg)).toFixed(1)
    : null;

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>⚖️ BMI Tracker</h2>
      </div>

      {loading ? <div className="loading">Loading...</div> : history.length === 0 ? (
        <>
          <div className="page-hero hero-dark">
            <span className="hero-watermark">⚖️</span>
            <div className="hero-label">No BMI Recorded Yet</div>
            <div className="hero-number" style={{ fontSize: 36 }}>—</div>
            <div className="hero-subtitle">Visit your trainer to get your first measurement</div>
          </div>
        </>
      ) : (
        <>
          <div className={`page-hero ${bmiColor(latest.bmi)}`}>
            <span className="hero-watermark">⚖️</span>
            <div className="hero-label">Latest BMI</div>
            <div className="hero-number">{parseFloat(latest.bmi).toFixed(1)}</div>
            <div className="hero-subtitle" style={{ textTransform: 'capitalize' }}>
              {latest.category} · {latest.weight_kg} kg
            </div>
            <div className="hero-pill">
              {new Date(latest.measured_at).toLocaleDateString('en-IN')}
            </div>
          </div>

          <div className="stat-blocks">
            <div className="stat-block">
              <div className="label">Current Weight</div>
              <div className="value">{latest.weight_kg}<span style={{fontSize:14, color:'var(--text-muted)', marginLeft:4}}>kg</span></div>
            </div>
            <div className="stat-block">
              <div className="label">Change</div>
              <div className="value" style={{
                color: change === null ? 'var(--text-primary)'
                  : parseFloat(change) < 0 ? 'var(--brand-green-light)'
                  : parseFloat(change) > 0 ? 'var(--saffron-light)'
                  : 'var(--text-primary)'
              }}>
                {change === null ? '—' : (parseFloat(change) > 0 ? '+' : '') + change}
                <span style={{fontSize:14, color:'var(--text-muted)', marginLeft:4}}>kg</span>
              </div>
              <div className="sub">{change === null ? 'first reading' : 'since last'}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">💡 Trainer's Tip</div>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {bmiAdvice(latest.category)}
            </div>
          </div>

          <div className="section-header">
            <h3>History ({history.length})</h3>
          </div>
          {history.map((r, i) => (
            <div key={i} className="list-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="item-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  BMI {parseFloat(r.bmi).toFixed(1)}
                  <span className={`badge badge-${
                    r.category?.toLowerCase() === 'normal' ? 'success'
                    : r.category?.toLowerCase() === 'underweight' ? 'warning'
                    : 'warning'
                  }`}>{r.category}</span>
                </div>
                <div className="item-subtitle">{r.weight_kg} kg</div>
              </div>
              <div className="item-right">
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {new Date(r.measured_at).toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })}
                </div>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}
