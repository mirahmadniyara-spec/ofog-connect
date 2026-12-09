/** Platform-neutral TypeScript client for Web, PWA, React Native, and JS runtimes. */
export type OfoqUser = { id: string; email: string; status?: string };
export type OfoqSession = { user: OfoqUser; accessToken: string; refreshToken: string; tokenType: 'Bearer'; expiresIn: number };
export type OfoqConversation = { id: string; kind: 'DIRECT' | 'GROUP'; createdAt: string; participants: Array<{ userId: string }>; latestMessage?: unknown };
export type OfoqMessage = { id: string; conversationId: string; senderId: string; body: string; createdAt: string };
export type OfoqConnectOptions = {
  baseUrl: string;
  getAccessToken?: () => string | null | Promise<string | null>;
  onTokens?: (tokens: Pick<OfoqSession, 'accessToken' | 'refreshToken'>) => void | Promise<void>;
};
export class OfoqConnectClient {
  private readonly baseUrl: string;
  constructor(private readonly options: OfoqConnectOptions) { this.baseUrl = options.baseUrl.replace(/\/$/, ''); }
  private async request<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
    const headers = new Headers(init.headers);
    if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    if (authenticated) {
      const token = await this.options.getAccessToken?.();
      if (token) headers.set('Authorization', `Bearer ${token}`);
    }
    const response = await fetch(`${this.baseUrl}${path}`, { ...init, headers });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = Array.isArray(payload?.message) ? payload.message.join('، ') : payload?.message;
      throw new Error(message || `Ofoq Connect request failed (${response.status})`);
    }
    return payload as T;
  }
  register(input: { email: string; password: string; displayName: string }) {
    return this.request('/auth/register', { method: 'POST', body: JSON.stringify(input) });
  }
  async login(input: { email: string; password: string }) {
    const session = await this.request<OfoqSession>('/auth/login', { method: 'POST', body: JSON.stringify(input) });
    await this.options.onTokens?.({ accessToken: session.accessToken, refreshToken: session.refreshToken });
    return session;
  }
  async refresh(refreshToken: string) {
    const session = await this.request<OfoqSession>('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) });
    await this.options.onTokens?.({ accessToken: session.accessToken, refreshToken: session.refreshToken });
    return session;
  }
  logout(refreshToken: string) {
    return this.request<{ success: boolean }>('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
  }
  me() { return this.request('/me', {}, true); }
  conversations() { return this.request<OfoqConversation[]>('/conversations', {}, true); }
  createConversation(input: { kind: 'DIRECT' | 'GROUP'; participantIds: string[] }) {
    return this.request<OfoqConversation>('/conversations', { method: 'POST', body: JSON.stringify(input) }, true);
  }
  messages(id: string) { return this.request<OfoqMessage[]>(`/conversations/${encodeURIComponent(id)}/messages`, {}, true); }
  sendMessage(id: string, body: string) {
    return this.request<OfoqMessage>(`/conversations/${encodeURIComponent(id)}/messages`, { method: 'POST', body: JSON.stringify({ body }) }, true);
  }
}
