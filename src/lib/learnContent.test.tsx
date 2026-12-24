import { findArticleByTitle } from './learnContent';

describe('food-label education copy', () => {
  it('distinguishes claims with defined criteria from broader marketing language', () => {
    const article = findArticleByTitle('Ingredient lists and marketing claims');
    const section = article?.article.sections.find((item) => item.heading === 'Read claims in context');

    expect(section?.body).toContain('"light," have defined criteria under U.S. labeling rules');
    expect(section?.body).toContain('Read the Nutrition Facts panel and ingredient list');
    expect(section?.body).not.toContain('not strongly regulated');
  });

  it('does not promise a protein amount that the article does not provide', () => {
    const article = findArticleByTitle('Protein: context over hype');

    expect(article?.article.summary).toBe('Why protein matters and why individual needs differ.');
  });
});
