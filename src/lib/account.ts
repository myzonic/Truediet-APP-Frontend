import { apiFetch } from './api-client';

export async function exportAccountData(): Promise<any> {
  return apiFetch('/api/account/export', { method: 'GET' });
}

export async function deleteAccount(input: { confirm: string; password?: string }): Promise<void> {
  await apiFetch('/api/account', { method: 'DELETE', body: input });
}
