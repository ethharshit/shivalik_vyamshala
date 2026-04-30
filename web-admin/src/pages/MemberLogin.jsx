import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendOTP, verifyOTP } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function MemberLogin() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState('phone');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError(''); setInfo(''); setLoading(true);
    try {
      const res = await sendOTP(phone, 'customer');
      setInfo(res.data.devOTP ? `Dev mode — OTP: ${res.data.devOTP}` : 'OTP sent to your phone');
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Please check your phone number.');
    } finally { setLoading(false); }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await verifyOTP(phone, code, 'customer');
      login(res.data.accessToken, res.data.refreshToken, res.data.user);
      navigate('/member/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="logo-text">
          <h1>Shivalik Vyamshala</h1>
          <p className="hindi">शिवालिक व्यामशाला</p>
          <p style={{ marginTop: 8, color: 'var(--brand-green)' }}>Member Portal</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        {step === 'phone' ? (
          <form onSubmit={handleSendOTP}>
            <div className="form-group">
              <label>Your Phone Number</label>
              <input type="tel" value={phone} onChange={e => setPhone(e.target.value)}
                placeholder="Enter 10-digit mobile" required maxLength={10} pattern="[0-9]{10}" autoFocus />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Sending...' : 'Get OTP'}
            </button>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 16 }}>
              Not a member yet? Visit reception to register.
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            <div className="form-group">
              <label>Enter 6-digit OTP</label>
              <input type="text" value={code} onChange={e => setCode(e.target.value)}
                placeholder="123456" required maxLength={6} autoFocus inputMode="numeric" />
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Verifying...' : 'Login'}
            </button>
            <button type="button" className="btn btn-outline"
              style={{ width: '100%', marginTop: 8 }}
              onClick={() => { setStep('phone'); setCode(''); setError(''); }}>
              ← Change Phone
            </button>
          </form>
        )}

        <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 24 }}>
          स्वस्थ रहो, मजबूत रहो 💪
        </p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 8 }}>
          <a href="/login" style={{ color: 'var(--text-muted)' }}>Staff login →</a>
        </p>
      </div>
    </div>
  );
}
