import { useCallback, useEffect, useState } from 'react';

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
type Stats = { users: number; activeUsers: number; suspendedUsers: number; conversations: number; messages: number };
type Member = { id: string; email: string; displayName: string; status: 'ACTIVE'|'SUSPENDED'|'DELETED'; emailVerifiedAt: string|null; createdAt: string };

async function request<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...init.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'دریافت اطلاعات مدیریت ناموفق بود.');
  return data as T;
}

export function AdminPanel({ token }: { token: string }) {
  const [stats, setStats] = useState<Stats|null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (term = '') => {
    setLoading(true);
    try {
      const [summary, rows] = await Promise.all([
        request<Stats>('/admin/overview', token),
        request<Member[]>(`/admin/users${term ? `?search=${encodeURIComponent(term)}` : ''}`, token),
      ]);
      setStats(summary);
      setMembers(rows);
      setNotice('');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'خطای دریافت اطلاعات.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  async function changeStatus(member: Member) {
    const status = member.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    setBusyId(member.id);
    try {
      await request<Member>(`/admin/users/${encodeURIComponent(member.id)}/status`, token, {
        method: 'PATCH', body: JSON.stringify({ status }),
      });
      await load(search);
      setNotice(status === 'ACTIVE' ? 'حساب کاربر فعال شد.' : 'حساب کاربر تعلیق شد.');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'تغییر وضعیت انجام نشد.');
    } finally {
      setBusyId('');
    }
  }

  return <section className="admin-workspace" dir="rtl">
    <div className="admin-heading"><div><p className="eyebrow">مدیریت سامانه</p><h2>پنل مدیریت افق کانکت</h2><p>نمای کلی کاربران و ارتباطات ثبت‌شده در سامانه</p></div><button className="quiet" onClick={() => void load(search)} disabled={loading}>به‌روزرسانی</button></div>
    {stats && <div className="admin-stats">
      <article><span>کل کاربران</span><strong>{stats.users.toLocaleString('fa-IR')}</strong></article>
      <article><span>کاربران فعال</span><strong>{stats.activeUsers.toLocaleString('fa-IR')}</strong></article>
      <article><span>کاربران تعلیق‌شده</span><strong>{stats.suspendedUsers.toLocaleString('fa-IR')}</strong></article>
      <article><span>گفت‌وگوها</span><strong>{stats.conversations.toLocaleString('fa-IR')}</strong></article>
      <article><span>پیام‌ها</span><strong>{stats.messages.toLocaleString('fa-IR')}</strong></article>
    </div>}
    <div className="panel admin-members"><div className="admin-list-head"><h3>مدیریت کاربران</h3><form onSubmit={e => { e.preventDefault(); void load(search); }}><input value={search} onChange={e => setSearch(e.target.value)} placeholder="جست‌وجو با نام یا ایمیل"/><button className="primary" disabled={loading}>جست‌وجو</button></form></div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {loading ? <p className="privacy">در حال دریافت اطلاعات…</p> : members.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>کاربر</th><th>وضعیت</th><th>تأیید ایمیل</th><th>تاریخ عضویت</th><th>عملیات</th></tr></thead><tbody>{members.map(member => <tr key={member.id}><td><strong>{member.displayName}</strong><small>{member.email}</small></td><td><span className={`user-status ${member.status.toLowerCase()}`}>{member.status === 'ACTIVE' ? 'فعال' : member.status === 'SUSPENDED' ? 'تعلیق' : 'حذف‌شده'}</span></td><td>{member.emailVerifiedAt ? 'تأییدشده' : 'تأییدنشده'}</td><td>{new Date(member.createdAt).toLocaleDateString('fa-IR')}</td><td>{member.status !== 'DELETED' && <button className="quiet" disabled={busyId === member.id} onClick={() => void changeStatus(member)}>{member.status === 'SUSPENDED' ? 'فعال‌سازی' : 'تعلیق'}</button>}</td></tr>)}</tbody></table></div> : <p className="privacy">کاربری با این مشخصات پیدا نشد.</p>}
    </div>
    <p className="admin-footnote">دسترسی این بخش فقط برای ایمیل‌هایی فعال می‌شود که در تنظیمات امن سرور، در ADMIN_EMAILS ثبت شده باشند.</p>
  </section>;
}
