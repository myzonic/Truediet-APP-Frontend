/**
 * Pure mapping from a `content` API row (type "recipe") to the Recipe shape.
 *
 * No React Native imports, so the Markdown section parsing is unit-testable
 * with `node --test`. Shared by the content library and the recipe screens.
 */
import type { Recipe } from './recipeContent';

export function stripTitle(body: string): { title: string; rest: string } {
  const lines = body.split('\n');
  const title = (lines[0] ?? '').replace(/^#\s*/, '').trim();
  return { title, rest: lines.slice(1).join('\n').trim() };
}

export function parseSections(body: string): { heading: string; body: string }[] {
  const sections: { heading: string; body: string }[] = [];
  const pattern = /^##\s+(.+)$/gm;
  let match: RegExpExecArray | null;
  const marks: { heading: string; index: number; end: number }[] = [];

  while ((match = pattern.exec(body)) !== null) {
    marks.push({ heading: match[1].trim(), index: match.index, end: match.index + match[0].length });
  }

  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].end;
    const end = i + 1 < marks.length ? marks[i + 1].index : body.length;
    // The seed appends the education disclaimer as a blockquote at the end of
    // the body. Screens render their own disclaimer, so drop the duplicate.
    const text = body
      .slice(start, end)
      .replace(/\n*>\s*True Diet provides education[^\n]*/gi, '')
      .trim();
    sections.push({ heading: marks[i].heading, body: text });
  }
  return sections;
}

export function minutesFrom(text: string | undefined): number | undefined {
  if (!text) return undefined;
  const found = text.match(/(\d+)\s*min/i);
  return found ? Number(found[1]) : undefined;
}

export interface RecipeContentItem {
  slug: string;
  title: string;
  subtitle: string;
  category?: string | null;
  body?: string | null;
}

/** Maps one server content row to the recipe the screens render. */
export function mapRecipeContent(item: RecipeContentItem): Recipe {
  const body = item.body || '';
  const { rest } = stripTitle(body);
  const sections = parseSections(rest);
  const section = (heading: string) =>
    sections.find((entry) => entry.heading.toLowerCase() === heading)?.body || '';

  const ingredients = section('ingredients')
    .split('\n')
    .map((line) => line.replace(/^[-*]\s*/, '').trim())
    .filter(Boolean);
  const steps = section('method')
    .split('\n')
    .map((line) => line.replace(/^\d+[.)]\s*/, '').trim())
    .filter(Boolean);

  const [time, category] = (item.subtitle || '').split('·').map((part) => part.trim());
  return {
    id: item.slug.replace(/^recipe-/, ''),
    title: item.title,
    time: time || `${minutesFrom(item.subtitle) ?? 20} min`,
    category: category || item.category || 'Recipe',
    whyItWorks: section('why it works'),
    ingredients,
    steps,
    tip: section('tip'),
  };
}
