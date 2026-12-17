import { apiFetch } from './api-client';

export interface Plan {
  id: string;
  packageId?: string;
  code: string;
  name: string;
  label?: string;
  interval: string;
  durationMonths?: number | null;
  priceCents: number | null;
  currency: string | null;
  features: string[];
  entitlements?: string[];
}

export interface SubscriptionState {
  subscription: {
    status: string;
    storedStatus?: string;
    isExpired?: boolean;
    cancelAtPeriodEnd?: boolean;
    currentPeriodEnd?: string | null;
    planId?: string | null;
  };
  plan?: Plan | null;
  entitlements: string[];
  paymentsConfigured: boolean;
}

export async function loadPlans(): Promise<{ plans: Plan[]; paymentsConfigured: boolean }> {
  return apiFetch('/api/plans', { method: 'GET' });
}

export async function loadPlan(id: string): Promise<{ plan: Plan; paymentsConfigured: boolean }> {
  return apiFetch(`/api/plans/${encodeURIComponent(id)}`, { method: 'GET' });
}

export async function loadSubscription(): Promise<SubscriptionState> {
  return apiFetch('/api/subscription', { method: 'GET' });
}

export async function startCheckout(packageId: string): Promise<{ url?: string }> {
  // The stable package ID is the identity the server validates; the price and
  // duration are never sent from the client.
  return apiFetch('/api/subscription/checkout', { method: 'POST', body: { packageId } });
}

export async function startPortal(): Promise<{ url?: string }> {
  return apiFetch('/api/subscription/portal', { method: 'POST' });
}
