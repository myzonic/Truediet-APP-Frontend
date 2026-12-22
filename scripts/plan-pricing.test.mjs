/**
 * Screen 30 unit tests: plan pricing display helpers.
 *
 *   npm test        (node --test scripts/)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPlanPrice, planIntervalLabel, isMembershipPlan, describeCurrentTier, membershipAction, packageKey, packageLabel, sortPackages, reconcilePackageSelection } from '../src/lib/planPricing.ts';

test('formatPlanPrice shows the exact official USD prices', () => {
  assert.equal(formatPlanPrice({ priceCents: 900, currency: 'USD' }), '$9 USD');
  assert.equal(formatPlanPrice({ priceCents: 4500, currency: 'USD' }), '$45 USD');
  assert.equal(formatPlanPrice({ priceCents: 8000, currency: 'USD' }), '$80 USD');
});

test('formatPlanPrice keeps cents and falls back honestly', () => {
  assert.equal(formatPlanPrice({ priceCents: 1050, currency: 'USD' }), '$10.50 USD');
  assert.equal(formatPlanPrice({ priceCents: 900 }), '$9 USD');
  assert.equal(formatPlanPrice({ priceCents: null }), 'Contact for pricing');
  assert.equal(formatPlanPrice({}), 'Contact for pricing');
});

test('planIntervalLabel never describes prepaid plans as monthly', () => {
  assert.equal(planIntervalLabel('month'), 'Billed every month');
  assert.equal(planIntervalLabel('6 months'), 'One payment covering 6 months');
  assert.equal(planIntervalLabel('12 months'), 'One payment covering 12 months');
  assert.equal(planIntervalLabel(''), '');
  assert.equal(planIntervalLabel(null), '');
  assert.equal(planIntervalLabel('year'), 'Per year');
});

test('isMembershipPlan separates priced plans from services', () => {
  assert.equal(isMembershipPlan({ interval: 'month' }), true);
  assert.equal(isMembershipPlan({ interval: '6 months' }), true);
  assert.equal(isMembershipPlan({ interval: '' }), false);
  assert.equal(isMembershipPlan({}), false);
});

test('describeCurrentTier reflects the server subscription state', () => {
  assert.equal(describeCurrentTier({ status: 'active' }, []), 'Premium');
  assert.equal(describeCurrentTier({ status: 'trialing' }, []), 'Premium');
  assert.equal(describeCurrentTier({ status: 'free' }, []), 'Free');
  assert.equal(describeCurrentTier(null, []), 'Free');
  assert.equal(describeCurrentTier({ status: 'canceled' }, ['premium_content']), 'Free');
  assert.equal(describeCurrentTier(undefined, ['premium_content']), 'Premium');
  assert.equal(describeCurrentTier({ status: 'past_due' }, []), 'Free');
});

test('membershipAction never sends a free member to the billing portal', () => {
  assert.equal(membershipAction({ signedIn: false, status: 'free' }), 'signin');
  assert.equal(membershipAction({ signedIn: true, status: 'free' }), 'upgrade');
  assert.equal(membershipAction({ signedIn: true, status: 'active' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'trialing' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'past_due' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'canceled' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'expired' }), 'upgrade');
});

const THREE_PACKAGES = [
  { id: 'uuid-12', packageId: 'premium-12-months', code: 'premium-12-months', label: '12 Months', name: 'True Diet Premium', interval: '12 months', durationMonths: 12, priceCents: 8000 },
  { id: 'uuid-monthly', packageId: 'premium', code: 'premium', label: 'Monthly', name: 'True Diet Premium', interval: 'month', durationMonths: 1, priceCents: 900 },
  { id: 'uuid-6', packageId: 'premium-6-months', code: 'premium-6-months', label: '6 Months', name: 'True Diet Premium', interval: '6 months', durationMonths: 6, priceCents: 4500 },
];

test('each of the three packages keeps its own identity, label and price', () => {
  assert.deepEqual(THREE_PACKAGES.map(formatPlanPrice), ['$80 USD', '$9 USD', '$45 USD']);
  assert.deepEqual(
    THREE_PACKAGES.map((p) => packageLabel(p)),
    ['True Diet Premium - 12 Months', 'True Diet Premium - Monthly', 'True Diet Premium - 6 Months']
  );
  const keys = THREE_PACKAGES.map(packageKey);
  assert.deepEqual(keys, ['premium-12-months', 'premium', 'premium-6-months']);
  assert.equal(new Set(keys).size, 3);
  // The stable package ID wins over the database UUID.
  assert.equal(packageKey({ id: 'uuid', code: 'legacy-code' }), 'legacy-code');
  assert.equal(packageKey({ id: 'uuid' }), 'uuid');
  assert.equal(packageKey(null), '');
});

test('sortPackages orders monthly, six months and twelve months', () => {
  assert.deepEqual(
    sortPackages(THREE_PACKAGES).map((p) => p.interval),
    ['month', '6 months', '12 months']
  );
});

test('a stale package selection never survives a catalogue change', () => {
  const sorted = sortPackages(THREE_PACKAGES);
  assert.equal(reconcilePackageSelection('', sorted), 'premium');
  assert.equal(reconcilePackageSelection('premium-6-months', sorted), 'premium-6-months');
  assert.equal(reconcilePackageSelection('premium-removed', sorted), 'premium');
  assert.equal(reconcilePackageSelection('premium-6-months', []), '');
  // A removed package cannot stay selected even if its ID looks familiar.
  assert.equal(
    reconcilePackageSelection('premium-6-months', sorted.filter((p) => p.packageId !== 'premium-6-months')),
    'premium'
  );
});
