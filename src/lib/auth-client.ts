import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL = process.env.EXPO_PUBLIC_AUTH_URL || (__DEV__ ? 'http://localhost:3000' : 'https://api.true-diet.com');
const TOKEN_KEY = 'truediet.custom_auth.access_token';
export type AuthResult = { data?: any; error?: { message: string; status?: number } };

export async function getAccessToken(): Promise<string | null> { return SecureStore.getItemAsync(TOKEN_KEY); }
export async function persistAccessToken(token?: string | null) { if (token) await SecureStore.setItemAsync(TOKEN_KEY, token); else await SecureStore.deleteItemAsync(TOKEN_KEY); }

async function request(path: string, options: RequestInit = {}, persist = true): Promise<AuthResult> {
  const token = await getAccessToken();
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
    const text = await response.text();
    const body = text ? JSON.parse(text) : null;
    if (!response.ok) return { error: { message: body?.message || body?.error || `Request failed (${response.status})`, status: response.status } };
    if (persist && body?.token) await persistAccessToken(body.token);
    return { data: body };
  } catch (error: any) { return { error: { message: error?.message || 'Unable to reach the server' } }; }
}

export const authClient = {
  signUp: { email: (body: { name: string; email: string; password: string }) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }) },
  signIn: { email: (body: { email: string; password: string }) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
    social: async ({ provider }: { provider: string; callbackURL?: string }) => provider === 'google' ? { data: { url: `${API_BASE_URL}/api/auth/google/start?redirect_uri=truediet://auth-callback` } } : { error: { message: 'Unsupported provider' } } },
  getSession: async () => { const result = await request('/api/auth/session', {}, false); if (result.data?.session?.token) await persistAccessToken(result.data.session.token); return result; },
  signOut: async () => { const result = await request('/api/auth/logout', { method: 'POST', body: '{}' }); await persistAccessToken(null); return result; },
  requestPasswordReset: (body: { email: string; redirectTo?: string }) => request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  forgetPassword: (body: { email: string }) => request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),
  sendVerificationEmail: (body: { email: string; callbackURL?: string }) => request('/api/auth/verify-email', { method: 'POST', body: JSON.stringify(body) }),
  refresh: async () => request('/api/auth/refresh', { method: 'POST', body: '{}' }),
  exchangeGoogleCode: (code: string) => request('/api/auth/google/exchange', { method: 'POST', body: JSON.stringify({ code }) }),
  getCookie: async () => '',
};
export const { signIn, signUp, signOut } = authClient;
