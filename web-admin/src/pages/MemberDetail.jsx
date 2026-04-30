import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getMember, getBMIHistory, listPayments, approveMember,
  getStreak, getStreakStats, sendMessage, listMessages,
  listStaff, updateMember
} from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MemberDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [bmiHistory, setBmiHistory] = useState(null);
  const [payments, setPayments] = useState([]);
  const [streak, setStreak] = useState(null);
  const [stats, setStats] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [showMessageForm, setShowMessageForm] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [trainers, setTrainers] = useState([]);
  const [showAssignTrainer, setShowAssignTrainer] = useState(false);
  const [selectedTrainer, setSelectedTrainer] = useState('');
  const [assigningTrainer, setAssigningTrainer] = useState(false);

  const loadAll = () => {
    Promise.all([
      getMember(id),
      getBMIHistory(id).catch(() => ({ data: null })),
      listPayments({ customer_id: id }).catch(() => ({ data: { payments: [] } })),
      getStreak(id).catch(() => ({ data: { streak: null }})),
      getStreakStats(id).catch(() => ({ data: { stats: null }})),
      listMessages(id).catch(() => ({ data: { messages: [] }})),
    ])
      .then(([m, b, p, s, st, msgs]) => {
        setMember(m.data.member);
        setBmiHistory(b.data);
        setPayments(p.data.payments);
        setStreak(s.data.streak);
        setStats(st.data.stats);
        setMessages(msgs.data.messages || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(loadAll, [id]);

  const handleApprove = async () => {
    try {
      await approveMember(id);
      setMsg('✅ Member approved successfully!');
      loadAll();
    } catch (err) { setMsg('Failed to approve'); }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageText.trim()) return;
    try {
      await sendMessage({ customer_id: parseInt(id), message: messageText, type: 'personal' });
      setMsg('💬 Message sent!');
      setMessageText('');
      setShowMessageForm(false);
      loadAll();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed to send'));
    }
  };

  const openAssignTrainer = async () => {
    setShowAssignTrainer(true);
    setSelectedTrainer(member?.assigned_trainer_id || '');
    if (trainers.length === 0) {
      try {
        const r = await listStaff({ role: 'trainer', branch_id: member.branch_id });
        setTrainers(r.data.staff || []);
      } catch (err) {
        setMsg('Failed to load trainers');
      }
    }
  };

  const handleAssignTrainer = async () => {
    setAssigningTrainer(true);
    try {
      await updateMember(id, {
        assigned_trainer_id: selectedTrainer === '' ? null : parseInt(selectedTrainer),
      });
      setMsg('✅ Trainer assignment updated');
      setShowAssignTrainer(false);
      loadAll();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed to assign'));
    } finally {
      setAssigningTrainer(false);
    }
  };

  if (loading) return <div className="loading">Loading...</div>;
  if (!member) return <div className="empty-state"><h3>Member not found</h3></div>;

  const canSendMessage = ['admin', 'manager', 'trainer'].includes(user.role);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>{member.name}</h2>
          <p>{member.member_code} · {member.branch_name}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canSendMessage && (
            <button className="btn btn-outline" onClick={() => setShowMessageForm(!showMessageForm)}>
              💬 {showMessageForm ? 'Cancel' : 'Send Message'}
            </button>
          )}
          {member.membership_status === 'pending' && user.role === 'admin' && (
            <button className="btn btn-primary" onClick={handleApprove}>✅ Approve Member</button>
          )}
          {(user.role === 'admin' || user.role === 'receptionist') && member.membership_status !== 'pending' && (
            <button className="btn btn-saffron" onClick={() => navigate(`/payments/new?customer_id=${id}`)}>
              💳 Record Payment
            </button>
          )}
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {showMessageForm && (
        <form onSubmit={handleSendMessage} className="card">
          <h3 style={{ marginBottom: 12 }}>💬 Send Motivational Message</h3>
          <div className="form-group">
            <textarea
              placeholder="Type your motivational message... (e.g., 'Great progress this week! Keep pushing 💪')"
              value={messageText}
              onChange={e => setMessageText(e.target.value)}
              rows={3}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Send Message</button>
        </form>
      )}

      {/* Streak Highlight */}
      {streak && stats && (
        <div className="card" style={{ borderLeft: '4px solid var(--brand-green)' }}>
          <div className="card-header">
            <div className="card-title">🔥 Streak & Activity</div>
          </div>
          <div className="form-row">
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Current Streak</div>
              <div style={{ fontSize: 28, color: 'var(--brand-green)', fontWeight: 700 }}>
                {streak.current_streak} days
              </div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Personal Best</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{streak.longest_streak} days</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Total Visits</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.total_checkins}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>This Week</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.this_week_checkins}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Branch Rank</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>#{stats.rank_in_branch}</div>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Consistency</div>
              <div style={{ fontSize: 28, fontWeight: 700 }}>{stats.consistency_rate}%</div>
            </div>
          </div>

          {streak.badges?.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>BADGES EARNED</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {streak.badges.map((b, i) => (
                  <span key={i} className="badge badge-active">
                    {b.icon} {b.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {streak.streak_at_risk && (
            <div className="alert alert-warning" style={{ marginTop: 12 }}>
              ⚠️ Streak at risk! This member hasn't checked in today.
            </div>
          )}
        </div>
      )}

      <div className="form-row">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Personal Info</h3>
          <p><strong>Phone:</strong> {member.phone}</p>
          <p><strong>Age:</strong> {member.age || '—'}</p>
          <p><strong>Gender:</strong> {member.gender || '—'}</p>
          <p><strong>Emergency:</strong> {member.emergency_contact || '—'}</p>
          <p><strong>Address:</strong> {member.address || '—'}</p>
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Membership</h3>
          <p><strong>Status:</strong> <span className={`badge badge-${member.membership_status}`}>{member.membership_status}</span></p>
          <p><strong>Joined:</strong> {new Date(member.admission_date).toLocaleDateString('en-IN')}</p>
          <p><strong>Expiry:</strong> {member.expiry_date ? new Date(member.expiry_date).toLocaleDateString('en-IN') : '—'}</p>
          <div style={{ marginTop: 8 }}>
            <strong>Trainer:</strong>{' '}
            <span>{member.trainer_name || 'Not assigned'}</span>
            {['admin', 'manager'].includes(user.role) && !showAssignTrainer && (
              <button
                onClick={openAssignTrainer}
                style={{
                  marginLeft: 8, padding: '4px 10px', fontSize: 12,
                  background: 'var(--brand-green)', color: 'white',
                  border: 'none', borderRadius: 6, cursor: 'pointer'
                }}
              >
                {member.trainer_name ? 'Change' : '+ Assign'}
              </button>
            )}
          </div>
          {showAssignTrainer && (
            <div style={{ marginTop: 12, padding: 12, background: 'var(--charcoal-3)', borderRadius: 8 }}>
              <select
                value={selectedTrainer}
                onChange={e => setSelectedTrainer(e.target.value)}
                style={{
                  width: '100%', padding: 8, marginBottom: 8,
                  background: 'var(--charcoal-2)', color: 'var(--text-primary)',
                  border: '1px solid var(--charcoal-4)', borderRadius: 6
                }}
              >
                <option value="">— No trainer —</option>
                {trainers.map(t => (
                  <option key={t.staff_id} value={t.staff_id}>
                    {t.name} ({t.phone})
                  </option>
                ))}
              </select>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={handleAssignTrainer}
                  disabled={assigningTrainer}
                  style={{
                    flex: 1, padding: '6px', fontSize: 13,
                    background: 'var(--brand-green)', color: 'white',
                    border: 'none', borderRadius: 6, cursor: 'pointer'
                  }}
                >
                  {assigningTrainer ? 'Saving...' : 'Save'}
                </button>
                <button
                  onClick={() => setShowAssignTrainer(false)}
                  style={{
                    flex: 1, padding: '6px', fontSize: 13,
                    background: 'transparent', color: 'var(--text-secondary)',
                    border: '1px solid var(--charcoal-4)', borderRadius: 6, cursor: 'pointer'
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Body Metrics</h3>
          <p><strong>Height:</strong> {member.height_cm} cm</p>
          <p><strong>Initial Weight:</strong> {member.initial_weight} kg</p>
          <p><strong>Current Weight:</strong> {bmiHistory?.progress?.current_weight || member.initial_weight} kg</p>
          <p><strong>Initial BMI:</strong> {member.initial_bmi}</p>
          <p><strong>Current BMI:</strong> {bmiHistory?.progress?.current_bmi || member.initial_bmi}</p>
        </div>
      </div>

      {messages.length > 0 && (
        <div className="card">
          <div className="card-header"><div className="card-title">💬 Recent Messages ({messages.length})</div></div>
          {messages.slice(0, 5).map(m => (
            <div key={m.id} style={{
              padding: 12, marginBottom: 8,
              background: 'var(--charcoal-3)', borderRadius: 8,
              borderLeft: '3px solid var(--brand-green)'
            }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>
                {m.sender_name} · {new Date(m.sent_at).toLocaleString('en-IN')}
              </div>
              <div style={{ color: 'var(--text-primary)' }}>{m.message}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-header"><div className="card-title">💳 Payment History ({payments.length})</div></div>
        {payments.length === 0 ? (
          <div className="empty-state"><p>No payments recorded yet</p></div>
        ) : (
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr>
                  <th>Receipt</th><th>Date</th><th>Plan</th><th>Amount</th>
                  <th>Mode</th><th>Status</th><th>Expiry</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(p => (
                  <tr key={p.payment_id}>
                    <td>{p.receipt_number}</td>
                    <td>{new Date(p.created_at).toLocaleDateString('en-IN')}</td>
                    <td>{p.plan_name}</td>
                    <td><strong>₹{p.final_amount_paid}</strong></td>
                    <td style={{ textTransform: 'capitalize' }}>{p.payment_mode}</td>
                    <td><span className={`badge badge-${p.status === 'paid' ? 'active' : 'pending'}`}>{p.status}</span></td>
                    <td>{new Date(p.expiry_date).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {bmiHistory && bmiHistory.history?.length > 0 && (
        <div className="card">
          <div className="card-header"><div className="card-title">📊 BMI History</div></div>
          <div className="table-wrap" style={{ boxShadow: 'none' }}>
            <table>
              <thead>
                <tr><th>Date</th><th>Weight</th><th>BMI</th><th>Category</th><th>Notes</th></tr>
              </thead>
              <tbody>
                {bmiHistory.history.map(b => (
                  <tr key={b.id}>
                    <td>{new Date(b.recorded_at).toLocaleDateString('en-IN')}</td>
                    <td>{b.weight} kg</td>
                    <td><strong>{b.bmi}</strong></td>
                    <td>{b.category}</td>
                    <td>{b.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
