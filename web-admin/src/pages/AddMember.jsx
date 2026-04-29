import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createMember, listBranches } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AddMember() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({
    name: '', phone: '', age: '', gender: 'Male',
    address: '', emergency_contact: '', medical_notes: '',
    height_cm: '', weight_kg: '', branch_id: user.branch_id || ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    listBranches().then(r => setBranches(r.data.branches));
  }, []);

  const calcBMI = () => {
    const h = parseFloat(form.height_cm), w = parseFloat(form.weight_kg);
    if (!h || !w) return null;
    const m = h / 100;
    return (w / (m * m)).toFixed(1);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      const res = await createMember({
        ...form,
        age: parseInt(form.age) || null,
        height_cm: parseFloat(form.height_cm),
        weight_kg: parseFloat(form.weight_kg),
        branch_id: parseInt(form.branch_id),
      });
      setSuccess(`Member added! ID: ${res.data.member.member_code}. Pending admin approval.`);
      setTimeout(() => navigate(`/members/${res.data.member.customer_id}`), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add member');
    } finally { setLoading(false); }
  };

  const bmi = calcBMI();

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>➕ Add New Member</h2>
          <p>Fill in member details. Admin approval required before activation.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit} className="card">
        <h3 style={{ marginBottom: 16 }}>Personal Information</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Full Name *</label>
            <input name="name" value={form.name} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Phone Number *</label>
            <input name="phone" type="tel" value={form.phone} onChange={handleChange} required maxLength={10} />
          </div>
          <div className="form-group">
            <label>Age</label>
            <input name="age" type="number" value={form.age} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Gender</label>
            <select name="gender" value={form.gender} onChange={handleChange}>
              <option>Male</option><option>Female</option><option>Other</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Address</label>
          <textarea name="address" value={form.address} onChange={handleChange} rows={2} />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Emergency Contact</label>
            <input name="emergency_contact" type="tel" value={form.emergency_contact} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Branch *</label>
            <select name="branch_id" value={form.branch_id} onChange={handleChange} required
              disabled={user.role !== 'admin'}>
              <option value="">Select branch</option>
              {branches.map(b => <option key={b.branch_id} value={b.branch_id}>{b.name}</option>)}
            </select>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 16 }}>Body Measurements</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Height (cm) *</label>
            <input name="height_cm" type="number" step="0.1" value={form.height_cm} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Weight (kg) *</label>
            <input name="weight_kg" type="number" step="0.1" value={form.weight_kg} onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>BMI (auto-calculated)</label>
            <input value={bmi || '—'} readOnly />
          </div>
        </div>

        <div className="form-group">
          <label>Medical Notes (allergies, conditions, etc.)</label>
          <textarea name="medical_notes" value={form.medical_notes} onChange={handleChange} rows={2} />
        </div>

        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : 'Save Member'}
          </button>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/members')}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
