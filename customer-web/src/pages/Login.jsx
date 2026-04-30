import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendOTP, verifyOTP } from '../services/api';
import { useAuth } from '../context/AuthContext.jsx';

export default function Login() {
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
      const res = await sendOTP(phone);
      setInfo(res.data.devOTP ? `Dev mode — OTP: ${res.data.devOTP}` : 'OTP sent to your phone');
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Are you registered?');
    } finally { setLoading(false); }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const res = await verifyOTP(phone, code);
      if (res.data.user.userType !== 'customer') {
        setError('This is the member portal. Staff please use the admin panel.');
        setLoading(false);
        return;
      }
      login(res.data.accessToken, res.data.refreshToken, res.data.user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP');
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <div className="logo-circle">SV</div>
          <h1>Shivalik Vyamshala</h1>
          <p className="hindi">शिवालिक व्यामशाला</p>
          <span className="login-tag">MEMBER PORTAL</span>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-info">{info}</div>}

        {step === 'phone' ? (
          <form onSubmit={handleSendOTP}>
            <div className="form-group">
              <label>Your Registered Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile number"
                required
                maxLength={10}
                autoFocus
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', marginTop: 16 }}>
              Not a member yet? Visit reception to register first.
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerify}>
            <div className="form-group">
              <label>Enter 6-digit OTP</label>
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                required
                maxLength={6}
                autoFocus
                inputMode="numeric"
              />
            </div>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Verifying...' : 'Verify & Login'}
            </button>
            <button type="button" className="btn-outline" style={{ width: '100%', marginTop: 8 }}
              onClick={() => { setStep('phone'); setCode(''); setError(''); setInfo(''); }}>
              ← Change Phone
            </button>
          </form>
        )}

        <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 24 }}>
          स्वस्थ रहो, मजबूत रहो 💪
        </p>
      </div>
    </div>
  );
}
