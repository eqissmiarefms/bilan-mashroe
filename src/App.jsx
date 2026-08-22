import { useEffect, useState } from 'react';
import { watchAuth, logout } from './firebase';
import { whoami } from './api';
import Login from './components/Login';
import ProvinceForm from './components/ProvinceForm';
import AcademyDashboard from './components/AcademyDashboard';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = جارٍ التحقق، null = غير مسجّل
  const [profile, setProfile] = useState(null); // { role: 'coordinator'|'academy', province? }
  const [profileError, setProfileError] = useState('');

  useEffect(() => watchAuth(u => setUser(u || null)), []);

  useEffect(() => {
    if (!user) { setProfile(null); return; }
    setProfileError('');
    whoami()
      .then(setProfile)
      .catch(() => setProfileError('حسابكم غير مُدرج في قائمة المستخدمين المخوّلين. تواصلوا مع مسؤول المنصة بالأكاديمية.'));
  }, [user]);

  if (user === undefined) {
    return <div className="center-loading"><div className="spinner"></div>جارٍ التحقق من تسجيل الدخول...</div>;
  }

  return (
    <>
      <div className="topbar">
        <div className="brand">
          <svg className="star" viewBox="0 0 100 100" fill="none">
            <g fill="#E8C878">
              <path d="M50 4 L58 34 L50 50 L42 34 Z" /><path d="M96 50 L66 58 L50 50 L66 42 Z" />
              <path d="M50 96 L42 66 L50 50 L58 66 Z" /><path d="M4 50 L34 42 L50 50 L34 58 Z" />
              <path d="M83 17 L60 39 L50 50 L61 39 Z" opacity=".85" /><path d="M83 83 L61 61 L50 50 L61 61 Z" opacity=".85" />
              <path d="M17 83 L39 61 L50 50 L39 61 Z" opacity=".85" /><path d="M17 17 L39 39 L50 50 L39 39 Z" opacity=".85" />
            </g>
          </svg>
          <div className="brand-text">
            <h1>حصيلة مشروع المؤسسة</h1>
            <span>أكاديمية جهة مراكش – آسفي</span>
          </div>
        </div>
        {profile && (
          <div className="ctx">
            <span className="pill">{profile.role === 'academy' ? 'الأكاديمية الجهوية' : `منسق إقليمي — ${profile.province}`}</span>
            <button className="link-btn" onClick={logout}>تسجيل الخروج</button>
          </div>
        )}
      </div>

      {!user && <Login />}

      {user && !profile && !profileError && (
        <div className="center-loading"><div className="spinner"></div>جارٍ التحقق من الصلاحيات...</div>
      )}

      {user && profileError && (
        <div className="wrap">
          <div className="banner err">{profileError}</div>
          <button className="btn btn-outline" onClick={logout}>تسجيل الخروج</button>
        </div>
      )}

      {user && profile && profile.role === 'coordinator' && (
        <ProvinceForm province={profile.province} onLogout={logout} />
      )}
      {user && profile && profile.role === 'academy' && (
        <AcademyDashboard onLogout={logout} />
      )}
    </>
  );
}
