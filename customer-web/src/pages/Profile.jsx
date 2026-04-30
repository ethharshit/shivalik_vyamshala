import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getMyProfile } from '../services/api';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (user?.id) getMyProfile(user.id).then(r => setProfile(r.data.member));
  }, [user?.id]);

  const initials = (user?.name || 'M').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();
  const expiryDays = profile?.expiry_date
    ? Math.ceil((new Date(profile.expiry_date) - new Date()) / 86400000)
    : null;

  return (
    <div>
      <div className="page-header">
        <button className="back-btn" onClick={() => navigate('/')}>←</button>
        <h2>👤 My Profile</h2>
      </div>

      {!profile ? <div className="loading">Loading...</div> : (
        <>
          <div className="page-hero hero-blue" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span className="hero-watermark">👤</span>
            <div style={{
              width: 70, height: 70, borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 800, flexShrink: 0,
              backdropFilter: 'blur(10px)',
              border: '2px solid rgba(255,255,255,0.3)'
            }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="hero-label">Member</div>
              <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4, letterSpacing: '-0.02em' }}>
                {profile.name}
              </div>
              <div className="hero-pill" style={{ marginTop: 8 }}>{profile.member_code}</div>
            </div>
          </div>

          <div className="stat-blocks">
            <div className="stat-block">
              <div className="label">📞 Phone</div>
              <div className="value" style={{ fontSize: 16 }}>{profile.phone}</div>
            </div>
            <div className="stat-block">
              <div className="label">🏢 Branch</div>
              <div className="value" style={{ fontSize: 16 }}>{profile.branch_name || '-'}</div>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Personal Info</div>
            <div className="card-row"><span className="label">Age</span><span className="value">{profile.age || '-'}</span></div>
            <div className="card-row"><span className="label">Gender</span><span className="value" style={{ textTransform: 'capitalize' }}>{profile.gender || '-'}</span></div>
            <div className="card-row"><span className="label">Joined</span><span className="value">{profile.admission_date ? new Date(profile.admission_date).toLocaleDateString('en-IN') : (profile.created_at ? new Date(profile.created_at).toLocaleDateString('en-IN') : '-')}</span></div>
          </div>

          <div className="card">
            <div className="card-title">💪 Body Metrics</div>
            <div className="card-row"><span className="label">Height</span><span className="value">{profile.height_cm ? profile.height_cm + ' cm' : '-'}</span></div>
            <div className="card-row"><span className="label">Initial Weight</span><span className="value">{profile.initial_weight_kg || profile.initial_weight ? (profile.initial_weight_kg || profile.initial_weight) + ' kg' : '-'}</span></div>
            <div className="card-row"><span className="label">Initial BMI</span><span className="value">{profile.initial_bmi ? parseFloat(profile.initial_bmi).toFixed(1) : '-'}</span></div>
          </div>

          <div className="card">
            <div className="card-title">🎟️ Membership</div>
            <div className="card-row">
              <span className="label">Status</span>
              <span className={`badge badge-${profile.membership_status === 'active' ? 'success' : 'warning'}`}>
                {profile.membership_status}
              </span>
            </div>
            <div className="card-row">
              <span className="label">Expires</span>
              <span className={`value ${expiryDays !== null && expiryDays < 7 ? '' : ''}`}
                    style={{ color: expiryDays !== null && expiryDays < 7 ? 'var(--saffron-light)' : 'var(--text-primary)' }}>
                {profile.expiry_date ? new Date(profile.expiry_date).toLocaleDateString('en-IN') : '-'}
                {expiryDays !== null && expiryDays > 0 && ` (${expiryDays}d)`}
              </span>
            </div>
            <div className="card-row">
              <span className="label">Trainer</span>
              <span className="value">{profile.trainer_name || profile.assigned_trainer_name || 'Not assigned'}</span>
            </div>
          </div>

          <div style={{ padding: 16, paddingBottom: 24 }}>
            <button
              onClick={logout}
              style={{
                width: '100%',
                background: 'transparent',
                border: '1px solid var(--red)',
                color: '#FFA0AB',
                padding: 14
              }}
            >
              🚪 Logout
            </button>
          </div>
        </>
      )}
    </div>
  );
}
