`tsx
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AiAssistant } from './AiAssistant';
const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';
type User = { id: string; email: string; displayName: string };
type Conversation = { id: string; type: 'DIRECT'|'GROUP'; participants: Array<{userId:string}>; messages: Array<{body:string;createdAt:string}> };
type Message = { id: string; senderId: string; body: string; createdAt: string; sender?: {displayName?:string} };
async function api<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', Bearer ${token});
  let response = await fetch(${API}${path}, { ...init, headers });
  if (response.status === 401 && token && !['/auth/login','/auth/register','/auth/refresh','/auth/verify-email','/auth/resend-verification','/auth/forgot-password','/auth/reset-password'].includes(path)) {
    const refresh = sessionStorage.getItem('ofoq_refresh_token');
    if (refresh) {
      const renewed = await fetch(${API}/auth/refresh, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: refresh }) });
      if (renewed.ok) {
        const pair = await renewed.json();
        sessionStorage.setItem('ofoq_access_token', pair.accessToken);
        sessionStorage.setItem('ofoq_refresh_token', pair.refreshToken);
        window.dispatchEvent(new CustomEvent('ofoq-token-renewed', { detail: pair }));
        headers.set('Authorization', Bearer ${pair.accessToken});
        response = await fetch(${API}${path}, { ...init, headers });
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
  const [section, setSection] = useState<'home'|'ai'|'community'|'security'>('home');
  const [messages, setMessages] = useState<Message[]>([]);
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [displayName, setDisplayName] = useState('');
  const [message, setMessage] = useState(''); const [participantId, setParticipantId] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  const signOut = useCallback(async () => {
    if (refre
