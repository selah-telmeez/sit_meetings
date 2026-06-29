// client/src/App.jsx
import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import MeetingForm from './pages/MeetingForm';
import MeetingDashboard from './pages/MeetingDashboard';

const N = '#0D2137', T = '#0A7E8C', G = '#C9940A';

const LABELS = {
  en: { form: '📝 New meeting', dash: '📊 Analytics', brand: 'Selah El Telmeez', sub: 'Meeting Management System', hello: 'Hello', logout: 'Sign out', langBtn: 'العربية' },
  ar: { form: '📝 اجتماع جديد', dash: '📊 التحليلات', brand: 'سلاح التلميذ', sub: 'نظام إدارة الاجتماعات', hello: 'مرحبًا', logout: 'خروج', langBtn: 'English' },
};

export default function App() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState('dash');
  const [lang, setLang] = useState('en');
  const [dashKey, setDashKey] = useState(0); // ← NEW: forces dashboard remount/refetch after save
  const L = LABELS[lang];
  const ar = lang === 'ar';

  if (!user) return <Login />;

  return (
    <div style={{ fontFamily: 'Cairo,sans-serif', direction: ar ? 'rtl' : 'ltr',
      minHeight: '100vh', background: '#F0F4F8' }}>

      {/* ── Topbar ── */}
      <div style={{ background: N, height: 54, display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', padding: '0 20px',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 2px 12px rgba(0,0,0,.25)' }}>

        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: G, borderRadius: 7,
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17 }}>📚</div>
          <div>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 14, lineHeight: 1.2 }}>{L.brand}</div>
            <div style={{ color: '#8FA8C0', fontSize: 10 }}>{L.sub}</div>
          </div>
        </div>

        {/* Nav tabs */}
        <div style={{ display: 'flex', gap: 2 }}>
          {[['dash', L.dash], ['form', L.form]].map(([id, lbl]) => (
            <button key={id} onClick={() => setPage(id)} style={{
              background: page === id ? 'rgba(255,255,255,.12)' : 'transparent',
              border: 'none',
              borderBottom: page === id ? `2px solid ${T}` : '2px solid transparent',
              color: page === id ? '#fff' : '#8FA8C0',
              padding: '14px 16px', fontFamily: 'Cairo,sans-serif', fontSize: 13,
              cursor: 'pointer', transition: 'all .15s',
            }}>{lbl}</button>
          ))}
        </div>

        {/* Right controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Lang toggle */}
          <button onClick={() => setLang(l => l === 'en' ? 'ar' : 'en')} style={{
            background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)',
            borderRadius: 8, padding: '5px 12px', color: '#fff',
            fontFamily: 'Cairo,sans-serif', fontSize: 12, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            🌐 {L.langBtn}
          </button>
          <div style={{ color: '#8FA8C0', fontSize: 12 }}>
            {L.hello}, {user?.name?.split(' ')[0]}
          </div>
          <button onClick={logout} style={{
            background: '#8C1A1A', border: 'none', borderRadius: 7,
            padding: '5px 12px', color: '#fff', fontFamily: 'Cairo,sans-serif',
            fontSize: 12, cursor: 'pointer',
          }}>{L.logout}</button>
        </div>
      </div>

      {/* ── Pages ── */}
      {page === 'dash' && <MeetingDashboard lang={lang} key={dashKey} />}
      {page === 'form' && (
        <MeetingForm
          lang={lang}
          onSaved={() => {
            setDashKey(k => k + 1); // ← forces fresh remount + data refetch
            setPage('dash');
          }}
        />
      )}
    </div>
  );
}
