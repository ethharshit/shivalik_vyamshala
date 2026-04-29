import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Members from './pages/Members';
import AddMember from './pages/AddMember';
import MemberDetail from './pages/MemberDetail';
import PendingMembers from './pages/PendingMembers';
import Payments from './pages/Payments';
import RecordPayment from './pages/RecordPayment';
import Branches from './pages/Branches';
import Pricing from './pages/Pricing';
import Leaderboard from './pages/Leaderboard';
import Offers from './pages/Offers';
import Staff from './pages/Staff';
import Reports from './pages/Reports';
import Quotes from './pages/Quotes';
import Lockers from './pages/Lockers';
import Holidays from './pages/Holidays';
import Feedback from './pages/Feedback';
import GuestPasses from './pages/GuestPasses';
import QuickCheckIn from './pages/QuickCheckIn';
import TrainerHome from './pages/TrainerHome';
import Equipment from './pages/Equipment';
import Announcements from './pages/Announcements';
import ManagerInsights from './pages/ManagerInsights';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminOnly({ children }) {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function ManagerPlus({ children }) {
  const { user } = useAuth();
  if (!['admin', 'manager'].includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

function ReceptionistPlus({ children }) {
  const { user } = useAuth();
  if (!['admin', 'receptionist'].includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

function TrainerPlus({ children }) {
  const { user } = useAuth();
  if (!['admin', 'trainer'].includes(user?.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/members" element={<Members />} />
        <Route path="/members/new" element={<AddMember />} />
        <Route path="/members/:id" element={<MemberDetail />} />
        <Route path="/pending" element={<AdminOnly><PendingMembers /></AdminOnly>} />
        <Route path="/payments" element={<Payments />} />
        <Route path="/payments/new" element={<RecordPayment />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/offers" element={<Offers />} />
        <Route path="/lockers" element={<Lockers />} />
        <Route path="/feedback" element={<ManagerPlus><Feedback /></ManagerPlus>} />
        <Route path="/holidays" element={<Holidays />} />
        <Route path="/staff" element={<ManagerPlus><Staff /></ManagerPlus>} />
        <Route path="/reports" element={<ManagerPlus><Reports /></ManagerPlus>} />
        <Route path="/branches" element={<AdminOnly><Branches /></AdminOnly>} />
        <Route path="/pricing" element={<AdminOnly><Pricing /></AdminOnly>} />
        <Route path="/quotes" element={<AdminOnly><Quotes /></AdminOnly>} />
        <Route path="/checkin" element={<ReceptionistPlus><QuickCheckIn /></ReceptionistPlus>} />
        <Route path="/guest-passes" element={<ReceptionistPlus><GuestPasses /></ReceptionistPlus>} />
        <Route path="/trainer" element={<TrainerPlus><TrainerHome /></TrainerPlus>} />
        <Route path="/equipment" element={<ManagerPlus><Equipment /></ManagerPlus>} />
        <Route path="/announcements" element={<ManagerPlus><Announcements /></ManagerPlus>} />
        <Route path="/insights" element={<ManagerPlus><ManagerInsights /></ManagerPlus>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
