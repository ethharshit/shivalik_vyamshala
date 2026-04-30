import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listMembers } from '../services/api';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [statusFilter]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await listMembers({ status: statusFilter, search });
      setMembers(res.data.members);
    } finally { setLoading(false); }
  };

  const handleSearch = (e) => { e.preventDefault(); load(); };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Members</h2>
          <p>{members.length} members loaded</p>
        </div>
        <Link to="/members/new" className="btn btn-primary">➕ Add New Member</Link>
      </div>

      <div className="card">
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <input style={{
            flex: 1, minWidth: 200, padding: '10px 14px',
            border: '1px solid var(--charcoal-4)',
            background: 'var(--charcoal-3)', color: 'var(--text-primary)',
            borderRadius: 6, fontSize: 14
          }} placeholder="Search by name, phone, or member code..."
            value={search} onChange={e => setSearch(e.target.value)} />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            style={{ padding: '10px 14px', border: '1px solid var(--charcoal-4)',
                     background: 'var(--charcoal-3)', color: 'var(--text-primary)',
                     borderRadius: 6, fontSize: 14 }}>
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="expired">Expired</option>
            <option value="frozen">Frozen</option>
          </select>
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member ID</th>
                <th>Name</th>
                <th>Phone</th>
                <th>Branch</th>
                <th>BMI</th>
                <th>Status</th>
                <th>Expiry</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.customer_id}>
                  <td><strong>{m.member_code}</strong></td>
                  <td>{m.name}</td>
                  <td>{m.phone}</td>
                  <td>{m.branch_name}</td>
                  <td>{m.initial_bmi}</td>
                  <td><span className={`badge badge-${m.membership_status}`}>{m.membership_status}</span></td>
                  <td>{m.expiry_date ? new Date(m.expiry_date).toLocaleDateString('en-IN') : '—'}</td>
                  <td>
                    <Link to={`/members/${m.customer_id}`} className="btn btn-outline btn-sm">View</Link>
                  </td>
                </tr>
              ))}
              {members.length === 0 && (
                <tr><td colSpan={8} className="empty-state"><h3>No members found</h3></td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
