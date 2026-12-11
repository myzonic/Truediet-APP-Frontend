/**
 * Screen 34 unit tests: notification deep-link parsing.
 *
 *   npm test        (node --test scripts/notification-target.test.mjs)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNotificationDeeplink } from '../src/lib/notificationTarget.ts';

test('parses the JSON deeplink form with params', () => {
  assert.deepEqual(
    parseNotificationDeeplink('{"screen":"WebinarDetail","params":{"slug":"webinar-x"}}'),
    { screen: 'WebinarDetail', params: { slug: 'webinar-x' } }
  );
});

test('rejects screens outside the allow-list', () => {
  assert.equal(parseNotificationDeeplink('{"screen":"AdminPanel"}'), null);
  assert.equal(parseNotificationDeeplink('AdminPanel'), null);
});

test('rejects malformed and empty deeplinks', () => {
  assert.equal(parseNotificationDeeplink('{bad json'), null);
  assert.equal(parseNotificationDeeplink('{"params":{}}'), null);
  assert.equal(parseNotificationDeeplink(''), null);
  assert.equal(parseNotificationDeeplink('   '), null);
  assert.equal(parseNotificationDeeplink(null), null);
  assert.equal(parseNotificationDeeplink(undefined), null);
  assert.equal(parseNotificationDeeplink(42), null);
});

test('parses the plain route form with query params', () => {
  assert.deepEqual(parseNotificationDeeplink('AppointmentDetail'), {
    screen: 'AppointmentDetail',
    params: undefined,
  });
  assert.deepEqual(parseNotificationDeeplink('WebinarDetail?slug=webinar-nutrition-labels-without-fear'), {
    screen: 'WebinarDetail',
    params: { slug: 'webinar-nutrition-labels-without-fear' },
  });
});

test('a malformed escape never crashes the parser', () => {
  const target = parseNotificationDeeplink('WebinarDetail?slug=%E0%A4%A');
  assert.equal(target?.screen, 'WebinarDetail');
});
