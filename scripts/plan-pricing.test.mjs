/**
 * Screen 30 unit tests: plan pricing display helpers.
 *
 *   npm test        (node --test scripts/)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPlanPrice, planIntervalLabel, isMembershipPlan, describeCurrentTier, membershipAction } from '../src/lib/planPricing.ts';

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
  assert.equal(describeCurrentTier({ status: 'canceled' }, ['premium_content']), 'Premium');
  assert.equal(describeCurrentTier({ status: 'past_due' }, []), 'Free');
});

test('membershipAction never sends a free member to the billing portal', () => {
  assert.equal(membershipAction({ signedIn: false, status: 'free' }), 'signin');
  assert.equal(membershipAction({ signedIn: true, status: 'free' }), 'upgrade');
  assert.equal(membershipAction({ signedIn: true, status: 'active' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'trialing' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'past_due' }), 'portal');
  assert.equal(membershipAction({ signedIn: true, status: 'canceled' }), 'portal');
});
