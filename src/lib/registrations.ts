import { apiFetch } from './api-client';

export interface Registration {
  id: string;
  title: string;
  slug: string;
  kind: 'webinar' | 'class';
  registeredAt: string;
}

type RegistrationRequestOptions = {
  /**
   * The public webinar/class detail is viewable without an account. An
   * anonymous registration check should render a sign-in prompt on the screen,
   * not trigger the global "session expired" reset.
   */
  skipUnauthorizedHandler?: boolean;
};

export async function listRegistrations(
  options: RegistrationRequestOptions = {}
): Promise<Registration[]> {
  const res = await apiFetch<{ registrations: Registration[] }>('/api/registrations', {
    method: 'GET',
    skipUnauthorizedHandler: options.skipUnauthorizedHandler,
  });
  return res?.registrations ?? [];
}

export async function registerForSession(
  input: {
    title: string;
    slug: string;
    kind?: 'webinar' | 'class';
  },
  options: RegistrationRequestOptions = {}
): Promise<Registration | null> {
  const res = await apiFetch<{ registration: Registration | null }>('/api/registrations', {
    method: 'POST',
    body: input,
    skipUnauthorizedHandler: options.skipUnauthorizedHandler,
  });
  return res?.registration ?? null;
}

export async function unregisterFromSession(slug: string): Promise<void> {
  await apiFetch(`/api/registrations/${encodeURIComponent(slug)}`, { method: 'DELETE' });
}
