/**
 * Parses a notification `deeplink` into an in-app navigation target.
 *
 * Pure (no React Native imports) so it is unit-testable, and deliberately
 * conservative: only screens on the allow-list can ever be opened, so a
 * malformed or hostile deeplink can never navigate somewhere unexpected.
 */

export interface NotificationTarget {
  screen: string;
  params?: Record<string, unknown>;
}

/** In-app routes a notification is allowed to open. */
const ALLOWED_SCREENS = new Set([
  'Article',
  'ResourceDetail',
  'WebinarDetail',
  'PodcastDetail',
  'AppointmentDetail',
  'MessageDetail',
  'SavedContent',
  'SearchScreen',
  'Packages',
  'PackageDetail',
  'FreePremium',
  'Subscription',
  'Telehealth',
  'Support',
  'Profile',
  'Notifications',
]);

export function parseNotificationDeeplink(raw?: string | null): NotificationTarget | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Preferred form: {"screen":"WebinarDetail","params":{"slug":"..."}}
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!parsed || typeof parsed.screen !== 'string' || !ALLOWED_SCREENS.has(parsed.screen)) {
        return null;
      }
      const params =
        parsed.params && typeof parsed.params === 'object' && !Array.isArray(parsed.params)
          ? parsed.params
          : undefined;
      return { screen: parsed.screen, params };
    } catch {
      return null;
    }
  }

  // Legacy/simple form: "WebinarDetail" or "WebinarDetail?slug=..."
  const [screen, query] = trimmed.split('?');
  if (!ALLOWED_SCREENS.has(screen)) return null;

  const params: Record<string, string> = {};
  if (query) {
    for (const pair of query.split('&')) {
      const [key, value] = pair.split('=');
      if (key && value !== undefined) {
        try {
          params[decodeURIComponent(key)] = decodeURIComponent(value);
        } catch {
          // Malformed escape: keep the raw value rather than crashing.
          params[key] = value;
        }
      }
    }
  }
  return { screen, params: Object.keys(params).length ? params : undefined };
}
