/**
 * Screen 29 unit tests: HTTPS listen-link validation and entry-point
 * resolution. Runs on Node's built-in test runner with native TS stripping:
 *
 *   npm test        (node --test scripts/podcast-qa.test.mjs)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  safeHttpsUrl,
  resolvePodcastSlugFromEpisodes,
  cleanEpisodeNotes,
} from '../src/lib/podcast.ts';

const EPISODES = [
  {
    slug: 'podcast-episode-12-why-nutrition-trends-feel-convincing',
    title: 'Episode 12: Why nutrition trends feel convincing',
  },
  {
    slug: 'podcast-episode-11-finding-a-flexible-meal-rhythm',
    title: 'Episode 11: Finding a flexible meal rhythm',
  },
  { slug: 'podcast-episode-10-protein-plainly', title: 'Episode 10: Protein, plainly' },
];

test('safeHttpsUrl accepts a well-formed https URL', () => {
  assert.equal(safeHttpsUrl('https://example.com/episode/12'), 'https://example.com/episode/12');
  assert.equal(safeHttpsUrl('  https://example.com/a?b=1  '), 'https://example.com/a?b=1');
  assert.equal(safeHttpsUrl('HTTPS://Example.com/x'), 'https://example.com/x');
});

test('safeHttpsUrl rejects non-https and unsafe schemes', () => {
  assert.equal(safeHttpsUrl('http://example.com/x'), null);
  assert.equal(safeHttpsUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpsUrl('file:///etc/passwd'), null);
  assert.equal(safeHttpsUrl('data:text/html,<b>x</b>'), null);
});

test('safeHttpsUrl rejects malformed, empty and host-less values', () => {
  assert.equal(safeHttpsUrl('not a url'), null);
  assert.equal(safeHttpsUrl('https://'), null);
  assert.equal(safeHttpsUrl(''), null);
  assert.equal(safeHttpsUrl('   '), null);
  assert.equal(safeHttpsUrl(undefined), null);
  assert.equal(safeHttpsUrl(null), null);
});

test('resolve: an explicit slug wins unchanged', () => {
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, { slug: EPISODES[0].slug }), {
    slug: EPISODES[0].slug,
  });
});

test('resolve: legacy stripped podcast id maps to the canonical slug', () => {
  assert.deepEqual(
    resolvePodcastSlugFromEpisodes(EPISODES, { id: 'episode-12-why-nutrition-trends-feel-convincing' }),
    { slug: EPISODES[0].slug }
  );
});

test('resolve: a full slug passed as id still resolves', () => {
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, { id: EPISODES[1].slug }), {
    slug: EPISODES[1].slug,
  });
});

test('resolve: title-only (Saved Content) resolves an exact unique title', () => {
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, { title: EPISODES[2].title }), {
    slug: EPISODES[2].slug,
  });
});

test('resolve: unknown id and unknown title are not found', () => {
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, { id: 'does-not-exist' }), {
    error: 'not_found',
  });
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, { title: 'No such episode' }), {
    error: 'not_found',
  });
});

test('resolve: duplicate titles are reported as ambiguous, never guessed', () => {
  const duplicates = [
    ...EPISODES,
    { slug: 'podcast-episode-9-duplicate', title: EPISODES[0].title },
  ];
  assert.deepEqual(resolvePodcastSlugFromEpisodes(duplicates, { title: EPISODES[0].title }), {
    error: 'ambiguous',
  });
});

test('resolve: an id matching two records is ambiguous', () => {
  const tricky = [
    { slug: 'podcast-x', title: 'One' },
    { slug: 'x', title: 'Two' },
  ];
  assert.deepEqual(resolvePodcastSlugFromEpisodes(tricky, { id: 'x' }), { error: 'ambiguous' });
});

test('resolve: nothing to resolve is missing', () => {
  assert.deepEqual(resolvePodcastSlugFromEpisodes(EPISODES, {}), { error: 'missing' });
});

test('cleanEpisodeNotes strips markers without inventing content', () => {
  assert.equal(
    cleanEpisodeNotes('# Episode 12\n\n28 min.\n\n> Education, not diagnosis.'),
    'Episode 12\n\n28 min.\n\nEducation, not diagnosis.'
  );
  assert.equal(cleanEpisodeNotes(undefined), '');
  assert.equal(cleanEpisodeNotes(''), '');
});
