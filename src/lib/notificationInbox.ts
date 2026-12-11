import { apiFetch } from './api-client';

/** One in-app notification row returned by GET /api/notifications. */
export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  /** In-app destination, parsed by parseNotificationDeeplink. */
  deeplink?: string | null;
  readAt?: string | null;
  createdAt: string;
}

export async function loadNotifications(): Promise<{ items: NotificationItem[]; unread: number }> {
  const res = await apiFetch<{ items?: NotificationItem[]; unread?: number }>('/api/notifications', {
    method: 'GET',
  });
  return {
    items: Array.isArray(res?.items) ? res.items : [],
    unread: Number(res?.unread || 0),
  };
}

export async function markNotificationRead(id: string): Promise<void> {
  await apiFetch(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'POST' });
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiFetch('/api/notifications/read-all', { method: 'POST' });
}
