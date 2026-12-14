/**
 * Unit tests for the pure recipe Markdown mapping.
 *
 *   npm test        (node --test scripts/recipe-mapping.test.mjs)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapRecipeContent, parseSections, stripTitle } from '../src/lib/recipeMapping.ts';

const BODY = `# Test Bowl

**25 min · Plant-forward**

## Why it works
Fiber and protein together.

## Ingredients
- 1 cup grains
- 2 tbsp olive oil

## Method
1. Mix everything.
2. Serve.

## Tip
Swap the grains.

> True Diet provides education, not diagnosis or medical nutrition therapy.`;

test('maps a seeded-style recipe body into structured fields', () => {
  const recipe = mapRecipeContent({
    slug: 'recipe-test-bowl',
    title: 'Test Bowl',
    subtitle: '25 min · Plant-forward',
    category: 'Plant-forward',
    body: BODY,
  });
  assert.equal(recipe.id, 'test-bowl');
  assert.equal(recipe.title, 'Test Bowl');
  assert.equal(recipe.time, '25 min');
  assert.equal(recipe.category, 'Plant-forward');
  assert.equal(recipe.whyItWorks, 'Fiber and protein together.');
  assert.deepEqual(recipe.ingredients, ['1 cup grains', '2 tbsp olive oil']);
  assert.deepEqual(recipe.steps, ['Mix everything.', 'Serve.']);
  assert.equal(recipe.tip, 'Swap the grains.');
});

test('the trailing education disclaimer is never treated as a section', () => {
  const sections = parseSections(stripTitle(BODY).rest);
  assert.equal(sections.length, 4);
  assert.ok(sections.every((section) => !section.body.includes('medical nutrition therapy')));
});

test('missing sections map to honest empty values', () => {
  const recipe = mapRecipeContent({
    slug: 'recipe-bare',
    title: 'Bare',
    subtitle: '10 min',
    body: '# Bare\n\nOnly an intro.',
  });
  assert.deepEqual(recipe.ingredients, []);
  assert.deepEqual(recipe.steps, []);
  assert.equal(recipe.whyItWorks, '');
  assert.equal(recipe.tip, '');
  // Subtitle without a category falls back to the content category/recipe.
  assert.equal(recipe.category, 'Recipe');
});

test('a body-less row never throws', () => {
  const recipe = mapRecipeContent({ slug: 'recipe-empty', title: 'Empty', subtitle: '' });
  assert.equal(recipe.id, 'empty');
  assert.equal(recipe.time, '20 min');
  assert.deepEqual(recipe.ingredients, []);
});
