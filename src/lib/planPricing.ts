/**
 * Pure plan-pricing display helpers for Screen 30 (Membership Plans).
 *
 * No React Native imports, so the logic is unit-testable with `node --test`.
 * Prices are always the server's values - nothing here computes an amount.
 */
export interface PricedPlan {
  priceCents?: number | null;
  currency?: string | null;
  interval?: string | null;
  packageId?: string | null;
  code?: string | null;
  id?: string | null;
  durationMonths?: number | null;
  label?: string | null;
  name?: string | null;
}

/** Formats the server price in USD, e.g. "$9 USD". A null price stays honest. */
export function formatPlanPrice(plan: PricedPlan): string {
  if (plan.priceCents == null) return 'Contact for pricing';
  const amount = (plan.priceCents / 100).toFixed(2).replace(/\.00$/, '');
  return `$${amount} ${plan.currency || 'USD'}`;
}

/**
 * Describes the billing duration. Prepaid durations are worded as a single
 * payment so they are never mistaken for a monthly recurring charge.
 */
export function planIntervalLabel(interval?: string | null): string {
  switch ((interval || '').trim().toLowerCase()) {
    case 'month':
      return 'Billed every month';
    case '6 months':
      return 'One payment covering 6 months';
    case '12 months':
      return 'One payment covering 12 months';
    case '':
      return '';
    default:
      return `Per ${interval}`;
  }
}

/** Membership plans are the plans with a billing interval (services are not). */
export function isMembershipPlan(plan: PricedPlan): boolean {
  return Boolean((plan.interval || '').trim());
}

/**
 * Stable identity used for selection and checkout. The server's `packageId`
 * (plan code) wins over the database UUID so the identity survives reseeding.
 */
export function packageKey(plan: PricedPlan | null | undefined): string {
  return plan?.packageId || plan?.code || plan?.id || '';
}

/** A single package's display name, never another package's label. */
export function packageLabel(plan: PricedPlan | null | undefined): string {
  if (!plan) return '';
  if (plan.label) return `True Diet Premium - ${plan.label}`;
  return plan.name || 'True Diet Premium';
}

/** Orders the three packages by real duration, then price. */
export function sortPackages<T extends PricedPlan>(plans: T[]): T[] {
  return [...plans].sort((a, b) => {
    const months = (a.durationMonths ?? Number.MAX_SAFE_INTEGER) - (b.durationMonths ?? Number.MAX_SAFE_INTEGER);
    if (months !== 0) return months;
    return (a.priceCents ?? Number.MAX_SAFE_INTEGER) - (b.priceCents ?? Number.MAX_SAFE_INTEGER);
  });
}

/**
 * Keeps a selection only while its package still exists in the server
 * catalogue; a stale ID is replaced by the first available package.
 */
export function reconcilePackageSelection(
  current: string,
  plans: PricedPlan[]
): string {
  const keys = plans.map(packageKey).filter(Boolean);
  if (current && keys.includes(current)) return current;
  return keys[0] || '';
}

/**
 * Maps the server subscription state to the tier shown on the membership
 * screen. Active/trialing status is authoritative once a subscription row
 * exists; a stale entitlement must not keep an expired or canceled member
 * looking Premium.
 */
export function describeCurrentTier(
  subscription?: { status?: string | null } | null,
  entitlements?: string[] | null
): 'Free' | 'Premium' {
  const status = subscription?.status?.toLowerCase();
  if (status === 'active' || status === 'trialing') return 'Premium';
  if (!status && (entitlements || []).includes('premium_content')) return 'Premium';
  return 'Free';
}

/**
 * Which action the subscription screen's primary button performs. A free
 * member must never trigger a billing-portal call (official acceptance test 1);
 * past_due and canceled members get the billing action.
 */
export type MembershipAction = 'signin' | 'upgrade' | 'portal';

export function membershipAction(opts: { signedIn: boolean; status?: string | null }): MembershipAction {
  if (!opts.signedIn) return 'signin';
  const status = (opts.status || 'free').toLowerCase();
  if (status === 'active' || status === 'trialing' || status === 'past_due' || status === 'canceled') {
    return 'portal';
  }
  return 'upgrade';
}
