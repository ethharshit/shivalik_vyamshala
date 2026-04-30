import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPendingMembers, approveMember } from '../services/api';

export default function PendingMembers() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    getPendingMembers().then(r => setPending(r.data.pending)).finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleApprove = async (id) => {
    try {
      await approveMember(id);
      setMsg(`✅ Member approved`);
      load();
      setTimeout(() => setMsg(''), 3000);
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed to approve'));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>⏳ Pending Approvals</h2>
          <p>{pending.length} members awaiting your approval</p>
        </div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      {loading ? <div className="loading">Loading...</div> :
       pending.length === 0 ? (
        <div className="card empty-state"><h3>All caught up! 🎉</h3><p>No pending member approvals</p></div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member ID</th><th>Name</th><th>Phone</th><th>Branch</th>
                <th>Added By</th><th>Submitted</th><th></th>
              </tr>
            </thead>
            <tbody>
              {pending.map(m => (
                <tr key={m.customer_id}>
                  <td><strong>{m.member_code}</strong></td>
                  <td>{m.name}</td>
                  <td>{m.phone}</td>
                  <td>{m.branch_name}</td>
                  <td>{m.added_by_name || '—'}</td>
                  <td>{new Date(m.created_at).toLocaleDateString('en-IN')}</td>
                  <td>
                    <Link to={`/members/${m.customer_id}`} className="btn btn-outline btn-sm" style={{ marginRight: 8 }}>View</Link>
                    <button className="btn btn-primary btn-sm" onClick={() => handleApprove(m.customer_id)}>Approve</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
