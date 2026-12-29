const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const root = path.resolve(__dirname, '..');
const screen = fs.readFileSync(path.join(root, 'src/screens/NutritionProfileScreen.tsx'), 'utf8');
const profile = fs.readFileSync(path.join(root, 'src/lib/profile.ts'), 'utf8');

test('NutritionProfile always fetches the authenticated profile', () => {
  assert.match(screen, /if \(!user\?\.id\)/);
  assert.match(screen, /const response = await loadProfile\(\)/);
  assert.match(screen, /response\?\.user\?\.id !== user\.id/);
  assert.doesNotMatch(screen, /if \(!user\|\|data\.goal\)return/);
});

test('profile cache is keyed by the authenticated user id', () => {
  assert.match(profile, /PROFILE_KEY_PREFIX/);
  assert.match(profile, /\$\{PROFILE_KEY_PREFIX\}\.\$\{userId\}/);
  assert.match(profile, /writeLocal\(res\.profile, res\?\.user\?\.id\)/);
});
