import { useState } from 'react';
import { login } from '../firebase';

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
        <svg width="46" height="46" viewBox="0 0 100 100" fill="none" style={{ margin: '0 auto 14px' }}>
          <g fill="#C89B3C">
            <path d="M50 4 L58 34 L50 50 L42 34 Z" />
            <path d="M96 50 L66 58 L50 50 L66 42 Z" />
            <path d="M50 96 L42 66 L50 50 L58 66 Z" />
            <path d="M4 50 L34 42 L50 50 L34 58 Z" />
            <path d="M83 17 L60 39 L50 50 L61 39 Z" opacity=".85" />
            <path d="M83 83 L61 61 L50 50 L61 61 Z" opacity=".85" />
            <path d="M17 83 L39 61 L50 50 L39 61 Z" opacity=".85" />
            <path d="M17 17 L39 39 L50 50 L39 39 Z" opacity=".85" />
          </g>
        </svg>
        <h2>حصيلة مشروع المؤسسة</h2>
        <p className="sub">أكاديمية جهة مراكش – آسفي — تسجيل الدخول</p>
        <form onSubmit={handleSubmit}>
          <input
            type="email" placeholder="البريد الإلكتروني المهني" value={email}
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
