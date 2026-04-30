import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { listMembers, listPricing, recordPayment } from '../services/api';

export default function RecordPayment() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [admissionPlan, setAdmissionPlan] = useState(null);
  const [form, setForm] = useState({
    customer_id: params.get('customer_id') || '',
    plan_id: '',
    include_admission: false,
    diet_plan_id: '',
    locker_plan_id: '',
    pt_plan_id: '',
    discount_applied: '0',
    discount_reason: '',
    payment_mode: 'cash',
    dues_remaining: '0',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    listMembers({ status: 'active', limit: 200 }).then(r => setMembers(r.data.members));
    listPricing().then(r => {
      setPlans(r.data.plans);
      const adm = r.data.plans.find(p => p.plan_type === 'admission');
      setAdmissionPlan(adm);
    });
  }, []);

  const membershipPlans = plans.filter(p => p.plan_type === 'membership');
  const dietPlans = plans.filter(p => p.plan_type === 'diet');
  const lockerPlans = plans.filter(p => p.plan_type === 'locker');
  const ptPlans = plans.filter(p => p.plan_type === 'pt');

  const selected = plans.find(p => p.plan_id === parseInt(form.plan_id));
  const dietP = plans.find(p => p.plan_id === parseInt(form.diet_plan_id));
  const lockerP = plans.find(p => p.plan_id === parseInt(form.locker_plan_id));
  const ptP = plans.find(p => p.plan_id === parseInt(form.pt_plan_id));

  const subtotal =
    (parseFloat(selected?.price) || 0) +
    (form.include_admission && admissionPlan ? parseFloat(admissionPlan.price) : 0) +
    (parseFloat(dietP?.price) || 0) +
    (parseFloat(lockerP?.price) || 0) +
    (parseFloat(ptP?.price) || 0);

  const total = Math.max(0, subtotal - (parseFloat(form.discount_applied) || 0));

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    try {
      const payload = {
        customer_id: parseInt(form.customer_id),
        plan_id: parseInt(form.plan_id),
        include_admission: form.include_admission,
        diet_plan_id: form.diet_plan_id ? parseInt(form.diet_plan_id) : null,
        locker_plan_id: form.locker_plan_id ? parseInt(form.locker_plan_id) : null,
        pt_plan_id: form.pt_plan_id ? parseInt(form.pt_plan_id) : null,
        discount_applied: parseFloat(form.discount_applied) || 0,
        discount_reason: form.discount_reason,
        payment_mode: form.payment_mode,
        dues_remaining: parseFloat(form.dues_remaining) || 0,
        notes: form.notes
      };
      const res = await recordPayment(payload);
      setSuccess(res.data.message);
      setTimeout(() => navigate(`/members/${form.customer_id}`), 1500);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to record payment');
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>💳 Record Payment</h2>
          <p>Price will be snapshotted at this moment. Future price changes won't affect this record.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Member & Plan</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Member *</label>
              <select name="customer_id" value={form.customer_id} onChange={handleChange} required>
                <option value="">Select member</option>
                {members.map(m => (
                  <option key={m.customer_id} value={m.customer_id}>
                    {m.member_code} - {m.name} ({m.phone})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Membership Plan *</label>
              <select name="plan_id" value={form.plan_id} onChange={handleChange} required>
                <option value="">Select plan</option>
                {membershipPlans.map(p => (
                  <option key={p.plan_id} value={p.plan_id}>{p.plan_name} — ₹{p.price} ({p.duration_days} days)</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Add-Ons (Optional)</h3>

          {admissionPlan && (
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" name="include_admission" checked={form.include_admission} onChange={handleChange}
                  style={{ width: 'auto' }} />
                Include Admission Fee (₹{admissionPlan.price}) — for new members only
              </label>
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Diet Chart (paid service - unlocks chart)</label>
              <select name="diet_plan_id" value={form.diet_plan_id} onChange={handleChange}>
                <option value="">None</option>
                {dietPlans.map(p => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} — ₹{p.price}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Locker</label>
              <select name="locker_plan_id" value={form.locker_plan_id} onChange={handleChange}>
                <option value="">None</option>
                {lockerPlans.map(p => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} — ₹{p.price}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Personal Trainer</label>
              <select name="pt_plan_id" value={form.pt_plan_id} onChange={handleChange}>
                <option value="">None</option>
                {ptPlans.map(p => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} — ₹{p.price}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Payment Details</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Discount (₹)</label>
              <input name="discount_applied" type="number" step="0.01" value={form.discount_applied} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label>Discount Reason</label>
              <input name="discount_reason" value={form.discount_reason} onChange={handleChange} placeholder="e.g., Diwali offer" />
            </div>
            <div className="form-group">
              <label>Payment Mode *</label>
              <select name="payment_mode" value={form.payment_mode} onChange={handleChange}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
              </select>
            </div>
            <div className="form-group">
              <label>Dues Remaining (₹)</label>
              <input name="dues_remaining" type="number" step="0.01" value={form.dues_remaining} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea name="notes" value={form.notes} onChange={handleChange} rows={2} />
          </div>

          <div style={{
            marginTop: 16, padding: 16, background: 'var(--brand-green-light)',
            border: '1px solid var(--brand-green)',
            borderRadius: 8, fontSize: 16, color: 'var(--text-primary)'
          }}>
            <strong>Subtotal: ₹{subtotal.toLocaleString('en-IN')}</strong>
            {parseFloat(form.discount_applied) > 0 && (
              <div>Discount: −₹{parseFloat(form.discount_applied).toLocaleString('en-IN')}</div>
            )}
            <div style={{ fontSize: 24, color: '#7ED99A', marginTop: 8 }}>
              <strong>Final Amount: ₹{total.toLocaleString('en-IN')}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : `Record Payment ₹${total.toLocaleString('en-IN')}`}
            </button>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/payments')}>Cancel</button>
          </div>
        </div>
      </form>
    </div>
  );
}
