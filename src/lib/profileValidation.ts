/**
 * Client-side validation for Screen 36 (Nutrition Profile).
 *
 * Pure (no React Native imports) so it is unit-testable. Returns a map of
 * field -> message; an empty object means the values may be submitted. The
 * server validates types again, so this is the inline UX layer, not the only
 * guard.
 */
export interface NutritionProfileInput {
  displayName?: string;
  age?: string;
  height?: string;
  weight?: string;
}

export function validateNutritionProfile(input: NutritionProfileInput): Record<string, string> {
  const errors: Record<string, string> = {};

  const name = (input.displayName || '').trim();
  if (name && (name.length < 2 || name.length > 80)) {
    errors.displayName = 'Enter a name between 2 and 80 characters.';
  }

  const age = (input.age || '').trim();
  if (age) {
    const parsed = Number(age);
    if (!/^\d+$/.test(age) || !Number.isFinite(parsed) || parsed < 13 || parsed > 120) {
      errors.age = 'Age must be a whole number between 13 and 120.';
    }
  }

  for (const key of ['height', 'weight'] as const) {
    const value = (input[key] || '').trim();
    if (value && !(value.length <= 40 && /\d/.test(value))) {
      errors[key] = `Enter a ${key} like ${key === 'height' ? '168 cm' : '72 kg'}.`;
    }
  }

  return errors;
}
