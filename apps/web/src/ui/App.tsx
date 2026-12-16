import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AiAssistant } from './AiAssistant';
import { AdminPanel } from './AdminPanel';
const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
type User = { id: string; email: string; displayName: string; isAdmin?: boolean };
type Conversation = { id: string; type: 'DIRECT'|'GROUP'; participants: Array<{userId:string}>; messages: Array<{body:string;createdAt:string}> };
type Message = { id: string; senderId: string; body: string; createdAt: string; sender?: {displayName?:string} };
async function api<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  let response = await fetch(`${API}${path}`, { ...init, headers });
  if (response.status === 401 && token && !['/auth/login','/auth/register','/auth/refresh','/auth/verify-email','/auth/resend-verification','/auth/forgot-password','/auth/reset-password'].includes(path)) {
    const refresh = sessionStorage.getItem('ofoq_refresh_token');
    if (refresh) {
      const renewed = await fetch(`${API}/auth/refresh`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: refresh }) });
      if (renewed.ok) {
        const pair = await renewed.json();
        sessionStorage.setItem('ofoq_access_token', pair.accessToken);
        sessionStorage.setItem('ofoq_refresh_token', pair.refreshToken);
        window.dispatchEvent(new CustomEvent('ofoq-token-renewed', { detail: pair }));
        headers.set('Authorization', `Bearer ${pair.accessToken}`);
        response = await fetch(`${API}${path}`, { ...init, headers });
      }
    }
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join('، ') : data.message || 'درخواست انجام نشد.');
  return data as T;
}
export function App() {
  const [mode, setMode] = useState<'login'|'register'>('login');
  const [token, setToken] = useState(() => sessionStorage.getItem('ofoq_access_token') || '');
  const [refreshToken, setRefreshToken] = useState(() => sessionStorage.getItem('ofoq_refresh_token') || '');
  const [user, setUser] = useState<User|null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState('');
  const [section, setSection] = useState<'home'|'ai'|'community'|'admin'>('home');
  const [messages, setMessages] = useState<Message[]>([]);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [displayName, setDisplayName] = useState('');
  const [message, setMessage] = useState(''); const [participantId, setParticipantId] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  const signOut = useCallback(async () => {
    if (refreshToken) { try { await api('/auth/logout', {method:'POST',body:JSON.stringify({refreshToken})}); } catch {} }
    sessionStorage.removeItem('ofoq_access_token'); sessionStorage.removeItem('ofoq_refresh_token');
    setToken(''); setRefreshToken(''); setUser(null); setConversations([]); setMessages([]); setSelected('');
  }, [refreshToken]);
  const loadWorkspace = useCallback(async (access: string) => {
    const [me, chats] = await Promise.all([api<User>('/auth/me', {}, access), api<Conversation[]>('/conversations', {}, access)]);
    setUser(me); setConversations(chats);
    if (selected && !chats.some(c => c.id === selected)) setSelected('');
  }, [selected]);
  useEffect(() => {
    const renew = (event: Event) => { const pair = (event as CustomEvent<{accessToken:string;refreshToken:string}>).detail; setToken(pair.accessToken); setRefreshToken(pair.refreshToken); };
    window.addEventListener('ofoq-token-renewed', renew);
    return () => window.removeEventListener('ofoq-token-renewed', renew);
  }, []);
  useEffect(() => { if (token) loadWorkspace(token).catch(() => signOut()); }, [token, loadWorkspace, signOut]);
  useEffect(() => {
    if (!token || !selected) { setMessages([]); return; }
    api<Message[]>(`/conversations/${encodeURIComponent(selected)}/messages`, {}, token)
      .then(rows => setMessages(rows)).catch(err => setNotice(err.message));
  }, [token, selected]);
  async function submitAuth(e: FormEvent) {
    e.preventDefault(); setBusy(true); setNotice('');
    try {
      if (mode === 'register') {
        const data = await api<{message:string}>('/auth/register', {method:'POST',body:JSON.stringify({email,password,displayName})});
        setNotice(data.message || 'در صورت ایجاد حساب، پیوند تأیید ایمیل ارسال می‌شود.');
      } else {
        const data = await api<{accessToken:string;refreshToken:string}>('/auth/login', {method:'POST',body:JSON.stringify({email,password})});
        sessionStorage.setItem('ofoq_access_token',data.accessToken); sessionStorage.setItem('ofoq_refresh_token',data.refreshToken);
        setRefreshToken(data.refreshToken); setToken(data.accessToken); setNotice('ورود موفق بود.');
      }
    } catch (err) { setNotice(err instanceof Error ? err.message : 'خطای ارتباط با سرویس.'); }
    finally { setBusy(false); }
  }
  async function startConversation(e: FormEvent) {
    e.preventDefault(); if (!participantId.trim()) return; setBusy(true);
    try {
      const created = await api<Conversation>('/conversations/direct', {method:'POST',body:JSON.stringify({peerUserId:participantId.trim()})}, token);
      setConversations(rows => [created, ...rows]); setSelected(created.id); setParticipantId(''); setNotice('گفت‌وگو ایجاد شد.');
    } catch (err) { setNotice(err instanceof Error ? err.message : 'ایجاد گفت‌وگو ناموفق بود.'); }
    finally { setBusy(false); }
  }
  async function sendMessage(e: FormEvent) {
    e.preventDefault(); if (!selected || !message.trim()) return; setBusy(true);
    try {
      const created = await api<Message>(`/conversations/${encodeURIComponent(selected)}/messages`, {method:'POST',body:JSON.stringify({body:message})}, token);
      setMessages(rows => [...rows, created]); setMessage('');
    } catch (err) { setNotice(err instanceof Error ? err.message : 'ارسال پیام ناموفق بود.'); }
    finally { setBusy(false); }
  }
  if (token && user) return <main className="shell workspace">
    <header><span className="mark">ا</span><div><strong>افق کانکت</strong><small>خوش آمدید، {user.displayName || user.email}</small></div><button className="quiet" onClick={signOut}>خروج</button></header>
    <section className="hero compact"><p className="eyebrow">زیست‌بوم افق اندیشه</p><h1>دستیار هوشمند و فضای همکاری</h1><p>یک هسته مستقل برای گفت‌وگو و اتصال تدریجی ابزارهای افق اندیشه و بازار آهن.</p></section>
    <nav className="workspace-tabs" aria-label="بخش‌های افق کانکت"><button className={section==='home'?'selected':''} onClick={()=>setSection('home')}>پیشخوان</button><button className={section==='ai'?'selected':''} onClick={()=>setSection('ai')}>دستیار هوشمند</button><button className={section==='community'?'selected':''} onClick={()=>setSection('community')}>گفت‌وگوها</button>{user.isAdmin && <button className={section==='admin'?'selected':''} onClick={()=>setSection('admin')}>مدیریت</button>}</nav>
    {section==='home' ? <section className="home-dashboard"><div className="welcome-panel"><div><p className="eyebrow">فضای شخصی شما</p><h2>به افق کانکت خوش آمدید</h2><p>اینجا نقطهٔ اتصال اندیشه، ارتباط و همکاری در زیست‌بوم افق است.</p></div><div className="welcome-emblem">ا</div></div><div className="dashboard-grid"><button className="feature-card feature-ai" onClick={()=>setSection('ai')}><span className="feature-icon">✳</span><strong>دستیار هوشمند</strong><span>گفتگو، تحلیل، ایده‌پردازی و همراهی در کارها</span><small>ورود به دستیار ←</small></button><button className="feature-card" onClick={()=>setSection('community')}><span className="feature-icon">◎</span><strong>گفتگو و ارتباط</strong><span>پیام‌رسانی مستقیم و پیگیری گفتگوهای شما</span><small>{conversations.length.toLocaleString('fa-IR')} گفتگوی ثبت‌شده · مشاهده ←</small></button><article className="feature-card future-card"><span className="feature-icon">⌘</span><strong>انجمن‌ها و گروه‌ها</strong><span>فضای شکل‌گیری گروه‌های موضوعی و انجمن پیشگامان</span><small>در نقشه توسعه</small></article><article className="feature-card future-card"><span className="feature-icon">▤</span><strong>یادگیری و مهارت‌ها</strong><span>مسیرهای خودشناسی، مهارت‌های زندگی و اندیشه</span><small>در نقشه توسعه</small></article><article className="feature-card future-card"><span className="feature-icon">◉</span><strong>رسانه و رویدادها</strong><span>محتوا، برنامه‌ها و گردهمایی‌های زیست‌بوم</span><small>در نقشه توسعه</small></article><article className="feature-card future-card"><span className="feature-icon">⟡</span><strong>اتصال چندرابطی</strong><span>آماده اتصال مرحله‌ای به وب‌سایت‌ها و برنامه‌های دیگر</span><small>پس از آماده‌سازی زیرساخت</small></article></div><div className="dashboard-principle"><span>اندیشهٔ فردی، گفتگو و خرد جمعی</span><strong>جامعهٔ آرمانی یافتنی نیست؛ ساختنی است.</strong></div></section> : section==='ai' ? <AiAssistant token={token}/> : section==='admin' && user.isAdmin ? <AdminPanel token={token}/> : <section className="chat-layout">
      <aside className="panel chat-list"><h2>گفت‌وگوها</h2><form className="new-chat" onSubmit={startConversation}><label>شناسه کاربر مقصد<input value={participantId} onChange={e=>setParticipantId(e.target.value)} placeholder="UUID کاربر" required/></label><button className="primary" disabled={busy}>گفت‌وگوی تازه</button></form>{conversations.length ? conversations.map(c => <button key={c.id} className={`chat-item ${selected===c.id?'chosen':''}`} onClick={()=>setSelected(c.id)}><strong>{c.type==='GROUP'?'گروه':'گفت‌وگوی مستقیم'}</strong><small>{c.messages?.[0]?.body || 'هنوز پیامی ثبت نشده'}</small></button>) : <p className="privacy">هنوز گفت‌وگویی ندارید.</p>}</aside>
      <section className="panel chat-room"><h2>{selected?'پیام‌ها':'یک گفت‌وگو را انتخاب کنید'}</h2>{selected ? <><div className="messages">{messages.map(m=><article key={m.id} className={`bubble ${m.senderId===user.id?'mine':''}`}><small>{m.sender?.displayName || (m.senderId===user.id?'شما':'عضو')}</small><p>{m.body}</p><time>{new Date(m.createdAt).toLocaleString('fa-IR')}</time></article>)}</div><form className="send-form" onSubmit={sendMessage}><input aria-label="متن پیام" value={message} onChange={e=>setMessage(e.target.value)} maxLength={5000} placeholder="پیام خود را بنویسید…" required/><button className="primary" disabled={busy}>ارسال</button></form></> : <p className="privacy">برای شروع پیام‌رسانی، یک گفت‌وگوی موجود را انتخاب کنید. ایجاد گروه و دعوت اعضا در مرحله بعدی توسعه قرار دارد.</p>}</section>
    </section>}
    {notice && <p className="notice" role="status">{notice}</p>}<footer>جامعهٔ آرمانی یافتنی نیست؛ ساختنی است.</footer>
  </main>;
  return <main className="shell"><header><span className="mark">ا</span><div><strong>افق کانکت</strong><small>گفت‌وگو، همکاری، یادگیری</small></div></header>
    <section className="hero"><p className="eyebrow">زیست‌بوم افق اندیشه</p><h1>اندیشه‌ها را به هم پیوند بزنیم.</h1><p>فضایی مستقل و چندرابطی برای ارتباط اجتماعی، انجمن‌ها و ابزارهای هوشمند.</p></section>
    <section className="panel"><div className="tabs"><button className={mode==='login'?'active':''} onClick={()=>setMode('login')}>ورود</button><button className={mode==='register'?'active':''} onClick={()=>setMode('register')}>ساخت حساب</button></div>
      <form onSubmit={submitAuth}>{mode==='register' && <label>نام نمایشی<input value={displayName} onChange={e=>setDisplayName(e.target.value)} minLength={2} maxLength={60} required/></label>}
        <label>ایمیل<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email"/></label>
        <label>گذرواژه<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={mode==='register'?12:1} required autoComplete={mode==='register'?'new-password':'current-password'}/></label>
        <button className="primary" disabled={busy}>{busy?'در حال ارسال…':mode==='login'?'ورود به افق کانکت':'ایجاد حساب'}</button></form>{mode==='login' && <p className="privacy"><a href="/forgot-password">گذرواژه‌ام را فراموش کرده‌ام</a> · <a href="/verify-email">تأیید ایمیل</a></p>}
      {notice && <p className="notice" role="status">{notice}</p>}<p className="privacy">نسخه توسعه‌ای است؛ اطلاعات حساس یا اسناد محرمانه وارد نکنید.</p></section><footer>جامعهٔ آرمانی یافتنی نیست؛ ساختنی است.</footer></main>;
}
