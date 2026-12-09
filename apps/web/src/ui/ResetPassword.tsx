import { useState, type FormEvent } from 'react';
const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
export function ResetPassword() {
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      const r = await fetch(`${API}/auth/reset-password`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({token,newPassword:password}) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message ?? 'امکان تغییر گذرواژه وجود ندارد.');
      setNotice('گذرواژه تغییر کرد. اکنون می‌توانید به صفحه ورود برگردید.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'خطا در ارتباط با سرویس.'); }
    finally { setBusy(false); }
  }
  return <main className="shell"><header><span className="mark">ا</span><div><strong>افق کانکت</strong><small>بازیابی گذرواژه</small></div></header><section className="panel" style={{marginTop:48}}><h1>تعیین گذرواژه جدید</h1>{token ? <form onSubmit={submit}><label>گذرواژه جدید<input type="password" minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="primary" disabled={busy}>{busy?'در حال ثبت…':'ثبت گذرواژه جدید'}</button></form> : <p>پیوند بازیابی معتبر نیست.</p>}{notice && <p className="notice" role="status">{notice}</p>}</section></main>;
}
