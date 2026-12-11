/**
 * Screen 36 unit tests: nutrition profile validation.
 *
 *   npm test        (node --test scripts/profile-validation.test.mjs)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateNutritionProfile } from '../src/lib/profileValidation.ts';

test('valid values pass without errors', () => {
  assert.deepEqual(
    validateNutritionProfile({ displayName: 'Maureen', age: '34', height: '168 cm', weight: '72 kg' }),
    {}
  );
  assert.deepEqual(validateNutritionProfile({}), {});
});

test('age outside the accepted range is rejected', () => {
  assert.ok(validateNutritionProfile({ age: '12' }).age);
  assert.ok(validateNutritionProfile({ age: '121' }).age);
  assert.ok(validateNutritionProfile({ age: '34.5' }).age);
  assert.ok(validateNutritionProfile({ age: 'abc' }).age);
  assert.equal(validateNutritionProfile({ age: '13' }).age, undefined);
  assert.equal(validateNutritionProfile({ age: '120' }).age, undefined);
});

test('name length is validated when provided', () => {
  assert.ok(validateNutritionProfile({ displayName: 'A' }).displayName);
  assert.equal(validateNutritionProfile({ displayName: 'Al' }).displayName, undefined);
});

test('height and weight must look like measurements', () => {
  assert.ok(validateNutritionProfile({ height: 'tall' }).height);
  assert.ok(validateNutritionProfile({ weight: 'heavy' }).weight);
  assert.equal(validateNutritionProfile({ height: '168 cm', weight: '72 kg' }).height, undefined);
});
