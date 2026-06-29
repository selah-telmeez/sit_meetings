// client/src/pages/Login.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const N = '#0D2137', T = '#0A7E8C', G = '#C9940A';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm]     = useState({ username: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const [lang, setLang]     = useState('en');
  const ar = lang === 'ar';

  const submit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await login(form.username, form.password); }
    catch (err) { setError(err.response?.data?.error || (ar ? 'خطأ في الاتصال' : 'Connection error')); }
    finally { setLoading(false); }
  };

  const inp = { width: '100%', border: '1.5px solid #D0DDE8', borderRadius: 8,
    padding: '10px 12px', fontFamily: 'Cairo,sans-serif', fontSize: 14,
    outline: 'none', boxSizing: 'border-box' };

  return (
    <div style={{ minHeight: '100vh', background: N, display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Cairo,sans-serif', direction: ar ? 'rtl' : 'ltr' }}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '36px 32px',
        width: '100%', maxWidth: 400, boxShadow: '0 24px 64px rgba(0,0,0,.4)' }}>

        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 56, height: 56, background: G, borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28, margin: '0 auto 12px' }}>📚</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: N }}>
            {ar ? 'سلاح التلميذ' : 'Selah El Telmeez'}
          </div>
          <div style={{ fontSize: 12, color: '#8FA8C0', marginTop: 4 }}>
            {ar ? 'نظام إدارة الاجتماعات' : 'Meeting Management System'}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <button onClick={() => setLang(l => l === 'en' ? 'ar' : 'en')}
            style={{ background: '#F0F4F8', border: 'none', borderRadius: 8,
              padding: '5px 16px', cursor: 'pointer', fontSize: 12,
              fontFamily: 'Cairo,sans-serif', color: '#8FA8C0' }}>
            🌐 {ar ? 'English' : 'العربية'}
          </button>
        </div>

        {error && (
          <div style={{ background: '#FFEBEE', border: '1px solid #FFCDD2',
            borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#8C1A1A',
            marginBottom: 16, textAlign: 'center' }}>{error}</div>
        )}

        <form onSubmit={submit}>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: N,
              display: 'block', marginBottom: 6 }}>
              {ar ? 'اسم المستخدم' : 'Username'}
            </label>
            <input type="text" value={form.username} autoComplete="username"
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              placeholder="admin" style={inp} required />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: N,
              display: 'block', marginBottom: 6 }}>
              {ar ? 'كلمة المرور' : 'Password'}
            </label>
            <input type="password" value={form.password} autoComplete="current-password"
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="••••••••" style={inp} required />
          </div>
          <button type="submit" disabled={loading}
            style={{ width: '100%', background: loading ? '#8FA8C0' : T,
              color: 'white', border: 'none', borderRadius: 8, padding: 12,
              fontFamily: 'Cairo,sans-serif', fontSize: 15, fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer', transition: 'background .15s' }}>
            {loading ? (ar ? 'جارٍ الدخول...' : 'Signing in...') : (ar ? 'تسجيل الدخول' : 'Sign in')}
          </button>
        </form>

        <div style={{ marginTop: 20, padding: 12, background: '#F0F4F8',
          borderRadius: 8, fontSize: 11, color: '#8FA8C0', textAlign: 'center' }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {ar ? 'بيانات تجريبية' : 'Demo credentials'}:
          </div>
          <div>admin / admin123</div>
        </div>
      </div>
    </div>
  );
}
