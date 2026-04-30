import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { unreadAlerts } from '../services/api';
import AIAssistantBadge from './AIAssistantBadge';

const ROLE_LABEL = {
  admin: 'Gym Owner',
  manager: 'Branch Manager',
  receptionist: 'Receptionist',
  trainer: 'Trainer',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) return;
    unreadAlerts().then(r => setUnread(r.data.count || 0)).catch(() => {});
    const interval = setInterval(() => {
      unreadAlerts().then(r => setUnread(r.data.count || 0)).catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, [user]);

  if (!user) return null;

  const role = user.role;
  const isAdmin = role === 'admin';
  const isManager = role === 'manager';
  const isReceptionist = role === 'receptionist';
  const isTrainer = role === 'trainer';

  const initials = (user.name || 'U').split(' ').map(s => s[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div style={{
            width: 44, height: 44, borderRadius: 10,
            background: 'var(--grad-hero)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 800, color: 'white',
            boxShadow: '0 4px 12px var(--brand-green-glow)',
            letterSpacing: 1, flexShrink: 0
          }}>SV</div>
          <div style={{ minWidth: 0 }}>
            <h1>Shivalik Vyamshala</h1>
            <p className="hindi">शिवालिक व्यामशाला</p>
          </div>
        </div>

        <nav>
          <NavLink to="/" end className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            🏠 Dashboard
          </NavLink>

          <div className="nav-section">Members</div>
          <NavLink to="/members" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            👥 All Members
          </NavLink>
          {isAdmin && (
            <NavLink to="/pending" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              ⏳ Pending Approvals
            </NavLink>
          )}
          {(isAdmin || isReceptionist) && (
            <NavLink to="/members/new" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              ➕ Add New Member
            </NavLink>
          )}
          <NavLink to="/leaderboard" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            🏆 Leaderboard
          </NavLink>

          {(isAdmin || isManager || isReceptionist) && (
            <>
              <div className="nav-section">Payments</div>
              <NavLink to="/payments" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                💳 Payments
              </NavLink>
              {(isAdmin || isReceptionist) && (
                <NavLink to="/payments/new" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                  ➕ Record Payment
                </NavLink>
              )}
            </>
          )}

          {(isAdmin || isReceptionist) && (
            <>
              <div className="nav-section">Reception Desk</div>
              <NavLink to="/checkin" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                ⚡ Quick Check-In
              </NavLink>
              <NavLink to="/guest-passes" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                🎟️ Guest Passes
              </NavLink>
            </>
          )}

          {(isAdmin || isTrainer) && (
            <>
              <div className="nav-section">Trainer</div>
              <NavLink to="/trainer" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                💪 My Members
              </NavLink>
            </>
          )}

          <div className="nav-section">Operations</div>
          <NavLink to="/offers" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            🎉 Offers
          </NavLink>
          <NavLink to="/lockers" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            🔐 Lockers
          </NavLink>
          <NavLink to="/holidays" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            📅 Holidays
          </NavLink>
          {(isAdmin || isManager) && (
            <NavLink to="/feedback" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
              💬 Feedback
            </NavLink>
          )}

          {(isAdmin || isManager) && (
            <>
              <div className="nav-section">Management</div>
              <NavLink to="/insights" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                📊 Branch Insights
              </NavLink>
              <NavLink to="/staff" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                👔 Staff
              </NavLink>
              <NavLink to="/announcements" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                📢 Announcements
              </NavLink>
              <NavLink to="/equipment" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                🏋️ Equipment
              </NavLink>
              <NavLink to="/reports" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                📈 Reports
              </NavLink>
            </>
          )}

          {isAdmin && (
            <>
              <div className="nav-section">Admin</div>
              <NavLink to="/branches" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                🏢 Branches
              </NavLink>
              <NavLink to="/pricing" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                💰 Pricing
              </NavLink>
              <NavLink to="/quotes" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
                💭 Quotes
              </NavLink>
            </>
          )}
        </nav>

        <div className="user-card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%',
              background: 'var(--grad-hero)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 13, fontWeight: 800, color: 'white',
              flexShrink: 0
            }}>{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="user-name" style={{
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'
              }}>{user.name}</div>
              <div className="user-role">
                {ROLE_LABEL[role] || role}
                {user.branch_code ? ` · ${user.branch_code}` : ''}
              </div>
            </div>
          </div>
          {unread > 0 && (
            <div style={{
              marginTop: 10, padding: '6px 10px',
              background: 'var(--saffron-soft)',
              color: 'var(--saffron-light)',
              border: '1px solid var(--saffron)',
              borderRadius: 10, fontSize: 11, textAlign: 'center', fontWeight: 700,
              letterSpacing: 0.3
            }}>
              🔔 {unread} unread alert{unread > 1 ? 's' : ''}
            </div>
          )}
          <button className="logout-btn" onClick={logout}>↪ Logout</button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>

      <AIAssistantBadge />
    </div>
  );
}
