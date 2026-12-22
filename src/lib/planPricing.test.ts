import { describeCurrentTier } from './planPricing';

test('active and trialing subscriptions display Premium', () => {
  expect(describeCurrentTier({ status: 'active' }, [])).toBe('Premium');
  expect(describeCurrentTier({ status: 'trialing' }, [])).toBe('Premium');
});

test('expired, canceled and free subscriptions do not inherit stale entitlements', () => {
  expect(describeCurrentTier({ status: 'expired' }, ['premium_content'])).toBe('Free');
  expect(describeCurrentTier({ status: 'canceled' }, ['premium_content'])).toBe('Free');
  expect(describeCurrentTier({ status: 'free' }, ['premium_content'])).toBe('Free');
});

test('a manual entitlement without a subscription status remains Premium', () => {
  expect(describeCurrentTier(undefined, ['premium_content'])).toBe('Premium');
});
