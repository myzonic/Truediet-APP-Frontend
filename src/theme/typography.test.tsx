import { APP_FONTS } from './fontAssets';
import { FONT_ALIASES, typeTokens, typography } from './typography';

const aliases = Object.values(FONT_ALIASES).flatMap((group) => Object.values(group));

describe('premium typography system', () => {
  it('maps every approved alias to a bundled font asset', () => {
    expect(aliases.length).toBeGreaterThanOrEqual(38);
    for (const alias of aliases) {
      expect(APP_FONTS[alias]).toBeDefined();
    }
    expect(typography.ui).toBe(FONT_ALIASES.sofia[400]);
    expect(typography.display).toBe(FONT_ALIASES.pliant[700]);
    expect(typography.accent).toBe(FONT_ALIASES.chivo[600]);
    expect(Object.keys(APP_FONTS).some((name) => /roboto/i.test(name))).toBe(false);
  });

  it('keeps each family in its approved role', () => {
    expect(typeTokens.displayHero.fontFamily).toBe(FONT_ALIASES.pliant[800]);
    expect(typeTokens.display.fontFamily).toBe(FONT_ALIASES.pliant[700]);
    expect(typeTokens.displayItalic.fontFamily).toBe(FONT_ALIASES.pliant['400 italic']);
    expect(typeTokens.h1.fontFamily).toBe(FONT_ALIASES.chivo[700]);
    expect(typeTokens.h2.fontFamily).toBe(FONT_ALIASES.chivo[600]);
    expect(typeTokens.sectionTitle.fontFamily).toBe(FONT_ALIASES.chivo[700]);
    expect(typeTokens.body.fontFamily).toBe(FONT_ALIASES.sofia[400]);
    expect(typeTokens.label.fontFamily).toBe(FONT_ALIASES.sofia[600]);
    expect(typeTokens.button.fontFamily).toBe(FONT_ALIASES.sofia[700]);
    expect(typeTokens.navigation.fontFamily).toBe(FONT_ALIASES.sofia[600]);
    expect(typeTokens.nutritionValue.fontFamily).toBe(FONT_ALIASES.encode[800]);
    expect(typeTokens.statistic.fontFamily).toBe(FONT_ALIASES.encode[600]);
    expect(typeTokens.highlightItalic.fontFamily).toBe(FONT_ALIASES.sofia['600 italic']);
  });

  it('uses genuine italic files and never italicises Encode Sans Semi Expanded', () => {
    expect(typeTokens.displayItalic.fontStyle).toBe('italic');
    expect(typeTokens.highlightItalic.fontStyle).toBe('italic');
    expect(Object.values(FONT_ALIASES.encode).every((alias) => !String(alias).includes('italic'))).toBe(true);
  });
});
