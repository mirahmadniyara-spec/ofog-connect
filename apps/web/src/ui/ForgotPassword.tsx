import { useState, type FormEvent } from 'react';
const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      const r = await fetch(`${API}/auth/forgot-password`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email}) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message ?? 'درخواست انجام نشد.');
      setNotice(d.message ?? 'اگر حساب فعالی با این ایمیل وجود داشته باشد، راهنمای بازیابی ارسال می‌شود.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'خطا در ارتباط با سرویس.'); }
    finally { setBusy(false); }
  }
  return <main className="shell"><header><span className="mark">ا</span><div><strong>افق کانکت</strong><small>بازیابی گذرواژه</small></div></header><section className="panel" style={{marginTop:48}}><h1>گذرواژه را فراموش کرده‌اید؟</h1><p>ایمیل حساب را وارد کنید تا در صورت وجود حساب فعال، پیوند بازیابی ارسال شود.</p><form onSubmit={submit}><label>ایمیل<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label><button className="primary" disabled={busy}>{busy?'در حال ارسال…':'ارسال پیوند بازیابی'}</button></form>{notice && <p className="notice" role="status">{notice}</p>}<p className="privacy"><a href="/">بازگشت به ورود</a></p></section></main>;
}
