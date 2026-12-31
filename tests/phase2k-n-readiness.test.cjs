const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const claims = fs.readFileSync(path.join(root, 'TRUE_DIET_CLINICAL_CLAIM_REVIEW.md'), 'utf8');
const routes = fs.readFileSync(path.join(root, 'src/navigation/MainNavigator.tsx'), 'utf8');
const tabs = fs.readFileSync(path.join(root, 'src/navigation/MainTabNavigator.tsx'), 'utf8');
const retention = fs.readFileSync(path.join(root, 'TRUE_DIET_RETENTION_MATRIX.md'), 'utf8');

test('clinical register contains 61 unique claim IDs and no audit approval', () => {
  const ids = [...claims.matchAll(/^\| ([A-Z]{3}-\d{3}) \|/gm)].map((match) => match[1]);
  assert.equal(new Set(ids).size, 61);
  assert.match(claims, /Not approved.*no claim in this register has been clinically approved/i);
});

test('current route inventory includes core production surfaces', () => {
  for (const name of ['Home', 'Track']) {
    assert.match(tabs, new RegExp(`name="${name}"`), name);
  }
  for (const name of ['Recipes', 'Telehealth', 'Subscription', 'Checkout', 'Notifications', 'Privacy', 'Legal']) {
    assert.match(routes, new RegExp(`name="${name}"`), name);
  }
});

test('retention matrix reflects the current export contract', () => {
  assert.match(retention, /Included by the current backend `GET \/api\/account\/export` as `weightEntries`/);
  assert.match(retention, /non-secret `pushTokenRegistrations` metadata/);
  assert.match(retention, /permanent-retention legal guarantee/);
});
