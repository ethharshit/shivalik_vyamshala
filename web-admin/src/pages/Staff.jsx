import { useEffect, useState } from 'react';
import { listStaff, createStaff, updateStaff, listBranches } from '../services/api';

export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [branches, setBranches] = useState([]);
  const [filterRole, setFilterRole] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({
    name: '', phone: '', email: '', role: 'trainer', branch_id: '', salary: ''
  });

  const load = () => {
    listStaff({ role: filterRole || undefined }).then(r => setStaff(r.data.staff));
  };

  useEffect(() => { load(); }, [filterRole]);
  useEffect(() => {
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  const resetForm = () => {
    setForm({ name: '', phone: '', email: '', role: 'trainer', branch_id: '', salary: '' });
    setEditing(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        branch_id: parseInt(form.branch_id),
        salary: parseFloat(form.salary) || 0
      };
      if (editing) {
        await updateStaff(editing, payload);
        setMsg('Staff updated');
      } else {
        await createStaff(payload);
        setMsg('Staff added — they can now login with phone OTP');
      }
      setShowForm(false);
      resetForm();
      load();
    } catch (err) {
      setMsg('Error: ' + (err.response?.data?.error || 'Failed'));
    }
  };

  const startEdit = (s) => {
    setEditing(s.staff_id);
    setForm({
      name: s.name, phone: s.phone, email: s.email || '',
      role: s.role, branch_id: s.branch_id || '', salary: s.salary || ''
    });
    setShowForm(true);
  };

  const toggleStatus = async (s) => {
    const newStatus = s.status === 'active' ? 'inactive' : 'active';
    if (!confirm(`Mark ${s.name} as ${newStatus}?`)) return;
    try {
      await updateStaff(s.staff_id, { status: newStatus });
      setMsg('Status updated');
      load();
    } catch (err) {
      setMsg('Error');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>👥 Staff Management</h2>
          <p>{staff.length} staff member(s) — managers, receptionists, trainers</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(!showForm); }}>
          {showForm ? 'Cancel' : '➕ Add Staff'}
        </button>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="card">
        <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
          <label style={{fontSize: 13, fontWeight: 500}}>Filter by role:</label>
          <select value={filterRole} onChange={e => setFilterRole(e.target.value)}
            style={{padding: '8px 12px', borderRadius: 6}}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="receptionist">Receptionist</option>
            <option value="trainer">Trainer</option>
          </select>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card">
          <h3 style={{marginBottom: 16}}>{editing ? 'Edit Staff' : 'Add New Staff'}</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            </div>
            <div className="form-group">
              <label>Phone *</label>
              <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})}
                required maxLength={10} disabled={!!editing} />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
            </div>
            <div className="form-group">
              <label>Role *</label>
              <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} required disabled={!!editing}>
                <option value="manager">Manager</option>
                <option value="receptionist">Receptionist</option>
                <option value="trainer">Trainer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div className="form-group">
              <label>Branch *</label>
              <select value={form.branch_id} onChange={e => setForm({...form, branch_id: e.target.value})} required>
                <option value="">Select branch</option>
                {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Salary (₹/month)</label>
              <input type="number" value={form.salary} onChange={e => setForm({...form, salary: e.target.value})} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add'} Staff</button>
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th><th>Phone</th><th>Role</th><th>Branch</th>
              <th>Salary</th><th>Last Login</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.staff_id}>
                <td><strong>{s.name}</strong>{s.email && <><br /><span style={{fontSize: 11, color: 'var(--text-muted)'}}>{s.email}</span></>}</td>
                <td>{s.phone}</td>
                <td><span className="badge badge-active" style={{textTransform: 'capitalize'}}>{s.role}</span></td>
                <td>{s.branch_name || '—'}</td>
                <td>{s.salary > 0 ? `₹${parseFloat(s.salary).toLocaleString('en-IN')}` : '—'}</td>
                <td style={{fontSize: 12}}>
                  {s.last_login ? new Date(s.last_login).toLocaleDateString('en-IN') : 'Never'}
                </td>
                <td><span className={`badge badge-${s.status === 'active' ? 'active' : 'expired'}`}>{s.status}</span></td>
                <td>
                  <button className="btn btn-outline btn-sm" onClick={() => startEdit(s)}>Edit</button>
                  <button className="btn btn-outline btn-sm" style={{marginLeft: 4}} onClick={() => toggleStatus(s)}>
                    {s.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr><td colSpan={8} className="empty-state"><h3>No staff yet</h3></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
