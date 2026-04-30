import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotifications } from '../hooks/useNotifications';
import AIAssistantBadge from './AIAssistantBadge.jsx';

export default function Layout() {
  const { user } = useAuth();
  const { counts } = useNotifications(user?.id);
  const profileBadgeCount = counts.alerts + counts.messages;

  return (
    <div className="app-container">
      <Outlet />

      <AIAssistantBadge bottomOffset={92} />

      <nav className="bottom-nav">
        <NavLink to="/" end>
          {counts.total > 0 && <span className="notif-badge-dot" />}
          <span className="icon">🏠</span>
          <span>HOME</span>
        </NavLink>
        <NavLink to="/calendar">
          <span className="icon">📅</span>
          <span>CALENDAR</span>
        </NavLink>
        <NavLink to="/leaderboard">
          <span className="icon">🏆</span>
          <span>RANKS</span>
        </NavLink>
        <NavLink to="/offers">
          <span className="icon">🎁</span>
          <span>OFFERS</span>
        </NavLink>
        <NavLink to="/profile">
          {profileBadgeCount > 0 && <span className="notif-badge">{profileBadgeCount}</span>}
          <span className="icon">👤</span>
          <span>ME</span>
        </NavLink>
      </nav>
    </div>
  );
}
