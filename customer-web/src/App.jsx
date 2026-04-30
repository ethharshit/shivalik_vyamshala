import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Profile from './pages/Profile.jsx';
import BMI from './pages/BMI.jsx';
import Diet from './pages/Diet.jsx';
import Payments from './pages/Payments.jsx';
import Calendar from './pages/Calendar.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Offers from './pages/Offers.jsx';
import Notifications from './pages/Notifications.jsx';
import Messages from './pages/Messages.jsx';
import Feedback from './pages/Feedback.jsx';
import Stats from './pages/Stats.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  // Block staff from accessing customer portal
  if (user.userType !== 'customer') {
    localStorage.clear();
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/bmi" element={<BMI />} />
        <Route path="/diet" element={<Diet />} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/calendar" element={<Calendar />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/feedback" element={<Feedback />} />
        <Route path="/stats" element={<Stats />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
