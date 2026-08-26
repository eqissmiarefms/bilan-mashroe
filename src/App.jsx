import { useEffect, useState } from 'react';
import { watchAuth, logout } from './firebase';
import { whoami } from './api';
import Login from './components/Login';
import ProvinceForm from './components/ProvinceForm';
import AcademyDashboard from './components/AcademyDashboard';
import BrandMark from './components/BrandMark';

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
          <BrandMark size={70} />
          <div className="brand-text">
            <h1>حصيلة مشروع المؤسسة المندمج</h1>
            <span>أكاديمية مراكش – آسفي</span>
          </div>
        </div>
        {profile && (
          <div className="ctx">
            <span className="pill">{profile.role === 'academy' ? 'المنسق الجهوي' : `منسق إقليمي — ${profile.province}`}</span>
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
