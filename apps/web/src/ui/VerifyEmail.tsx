import { useState } from 'react';
const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
export function VerifyEmail() {
  const token = new URLSearchParams(window.location.search).get('token') ?? '';
  const [email, setEmail] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  async function verify() {
    setBusy(true); setNotice('');
    try {
      const r = await fetch(`${API}/auth/verify-email`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({token}) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message ?? 'پیوند تأیید معتبر نیست.');
      setNotice('ایمیل شما تأیید شد. اکنون می‌توانید وارد شوید.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'خطا در ارتباط با سرویس.'); }
    finally { setBusy(false); }
  }
  async function resend(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      const r = await fetch(`${API}/auth/resend-verification`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({email}) });
      const d = await r.json(); if (!r.ok) throw new Error(d.message ?? 'ارسال درخواست ممکن نشد.');
      setNotice(d.message ?? 'اگر حساب نیازمند تأیید باشد، ایمیل ارسال می‌شود.');
    } catch (e) { setNotice(e instanceof Error ? e.message : 'خطا در ارتباط با سرویس.'); }
    finally { setBusy(false); }
  }
  return <main className="shell"><header><span className="mark">ا</span><div><strong>افق کانکت</strong><small>تأیید نشانی ایمیل</small></div></header><section className="panel" style={{marginTop:48}}><h1>تأیید ایمیل</h1>{token ? <button className="primary" onClick={verify} disabled={busy}>{busy?'در حال بررسی…':'تأیید ایمیل من'}</button> : <form onSubmit={resend}><p>برای دریافت دوباره پیوند تأیید، ایمیل حساب را وارد کنید.</p><label>ایمیل<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label><button className="primary" disabled={busy}>{busy?'در حال ارسال…':'ارسال دوباره پیوند'}</button></form>}{notice && <p className="notice" role="status">{notice}</p>}<p className="privacy"><a href="/">بازگشت به ورود</a></p></section></main>;
}
