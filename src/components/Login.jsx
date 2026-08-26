import { useState } from 'react';
import { login } from '../firebase';
import BrandMark from './BrandMark';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError('البريد الإلكتروني أو كلمة السر غير صحيحة.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div style={{ margin: '0 auto 14px', display: 'flex', justifyContent: 'center' }}>
          <BrandMark size={200} />
        </div>
        <h2>حصيلة مشروع المؤسسة المندمج</h2>
        <p className="sub">أكاديمية مراكش – آسفي — تسجيل الدخول</p>
        <form onSubmit={handleSubmit}>
          <input
            type="email" placeholder="البريد الإلكتروني" value={email}
            onChange={e => setEmail(e.target.value)} required
          />
          <input
            type="password" placeholder="كلمة السر" value={password}
            onChange={e => setPassword(e.target.value)} required
          />
          <div className="err">{error}</div>
          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
            {loading ? 'جارٍ الدخول...' : 'تسجيل الدخول'}
          </button>
        </form>
      </div>
    </div>
  );
}
