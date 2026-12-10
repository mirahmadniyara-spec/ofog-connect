import { useState, type FormEvent } from 'react';

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
type ChatMessage = { role: 'user' | 'assistant'; content: string };
type ChatResult = { answer: string; model: string; usage?: { total_tokens?: number } | null };

export function AiAssistant({ token }: { token: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [model, setModel] = useState('');
  const [usage, setUsage] = useState<number | null>(null);
  async function send(e: FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;
    const next = [...messages, { role: 'user' as const, content: text }];
    setMessages(next); setPrompt(''); setBusy(true); setError('');
    try {
      const response = await fetch(`${API}/ai/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ messages: next.slice(-20) }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'ارتباط با سرویس هوش مصنوعی برقرار نشد.');
      const result = data as ChatResult;
      setMessages(rows => [...rows, { role: 'assistant', content: result.answer }]);
      setModel(result.model || ''); setUsage(result.usage?.total_tokens ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطای نامشخص در ارتباط با دستیار.');
      setMessages(rows => rows.slice(0, -1)); setPrompt(text);
    } finally { setBusy(false); }
  }
  return <section className="ai-workspace">
    <div className="ai-intro panel"><div className="ai-symbol">✳</div><div><p className="eyebrow">OFOQ AI · نسخه نخست</p><h2>دستیار مرکزی افق اندیشه</h2><p>برای اندیشیدن، نوشتن، تحلیل و طراحی راهکارهای پروژه با زبان طبیعی گفتگو کنید.</p></div><button className="quiet" onClick={() => { setMessages([]); setError(''); setUsage(null); }}>گفت‌وگوی تازه</button></div>
    <div className="ai-chat panel"><div className="ai-status"><span className="status-dot"/><span>درگاه هوش مصنوعی</span><small>{model ? `مدل: ${model}` : 'آماده اتصال به مدل'}</small></div>
      <div className="ai-messages" aria-live="polite">
        {messages.length === 0 ? <div className="ai-empty"><div className="ai-orbit">ا</div><h3>از کجا شروع کنیم؟</h3><p>می‌توانید درباره پروژه افق اندیشه، بازار آهن، تولید محتوا یا طراحی یک قابلیت تازه سؤال کنید.</p><div className="prompt-chips"><button onClick={() => setPrompt('برای توسعه هسته هوش مصنوعی افق اندیشه یک نقشه راه مرحله‌ای پیشنهاد بده.')}>نقشه راه توسعه هسته</button><button onClick={() => setPrompt('برای سایت بازار آهن یک دستیار هوشمند مشتریان طراحی کن.')}>دستیار بازار آهن</button><button onClick={() => setPrompt('برای اپیزود بعدی پادکست افق اندیشه چند ایده محتوایی پیشنهاد بده.')}>ایده پادکست</button></div></div> : messages.map((m,i) => <article key={i} className={`ai-message ${m.role}`}><span>{m.role === 'user' ? 'شما' : 'دستیار افق'}</span><p>{m.content}</p></article>)}
        {busy && <div className="ai-thinking"><span/><span/><span/> در حال پردازش درخواست…</div>}
      </div>
      <form className="ai-compose" onSubmit={send}><textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="درخواست خود را بنویسید…" rows={3} maxLength={12000} disabled={busy}/><div><small>کلید مدل در مرورگر استفاده نمی‌شود؛ ارتباط از سرور انجام می‌شود.</small><button className="primary" disabled={busy || !prompt.trim()}>{busy ? 'در حال پاسخ…' : 'ارسال درخواست'}</button></div></form>
      {error && <p className="notice error" role="alert">{error}</p>}{usage !== null && <p className="ai-meta">مصرف این پاسخ: {usage.toLocaleString('fa-IR')} توکن</p>}
    </div>
    <div className="agent-note"><strong>قابلیت عامل اجرایی:</strong> این رابط برای توسعه عامل‌ها آماده شده است. در نسخه فعلی پاسخ‌گویی متنی فعال می‌شود؛ اجرای عملیات روی وردپرس، انتشار محتوا یا دست‌کاری داده‌ها تا زمان اتصال ابزارهای مجاز و تعریف تأییدهای لازم فعال نیست.</div>
  </section>;
}