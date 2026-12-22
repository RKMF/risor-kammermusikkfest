import { describe, expect, it } from 'vitest';
import { QueryBuilder } from './queryBuilder';
import { getCardImageAlt } from '../sanityImage';

function queryText(value: unknown) {
  return String(value);
}

describe('QueryBuilder slug index queries', () => {
  it('keeps slug index queries lightweight and route-specific', () => {
    expect(queryText(QueryBuilder.pageSlugs().query)).toContain('_type == "page"');
    expect(queryText(QueryBuilder.articleSlugs().query)).toContain('_type == "article"');
    expect(queryText(QueryBuilder.artistSlugs().query)).toContain('_type == "artist"');
    expect(queryText(QueryBuilder.eventSlugs().query)).toContain('_type == "event"');
  });
});

describe('QueryBuilder homepage query', () => {
  it('prefers active scheduled homepages and resolves overlaps deterministically', () => {
    const query = queryText(QueryBuilder.homepage('en').query);

    expect(query).toContain('select(homePageType == "scheduled" => 0, 1) asc');
    expect(query).toContain('scheduledPeriod.startDate desc');
    expect(query).toContain('_updatedAt desc');
    expect(query).toContain('defined(scheduledPeriod.endDate)');
  });

  it('includes the next upcoming scheduled start for cache boundary handling', () => {
    const query = queryText(QueryBuilder.homepage('en').query);

    expect(query).toContain('"nextScheduledStart"');
    expect(query).toContain('scheduledPeriod.startDate > now()');
    expect(query).toContain('order(scheduledPeriod.startDate asc)');
  });

  it('uses language-aware card projections for english homepage content', () => {
    const query = queryText(QueryBuilder.homepage('en').query);

    expect(query).toContain('"title": coalesce(title_en, title_no, title)');
    expect(query).toContain('"excerpt": coalesce(excerpt_en, excerpt_no, excerpt)');
    expect(query).toContain('"instrument": coalesce(instrument_en, instrument_no, instrument)');
    expect(query).toContain('"title": coalesce(title_display_en, title_display_no, title_display)');
  });
});

describe('QueryBuilder program queries', () => {
  it('uses language-aware card projections for english program listings', () => {
    const query = queryText(QueryBuilder.programPage('en').query);

    expect(query).toContain('"selectedEvents": selectedEvents');
    expect(query).toContain('"title": coalesce(title_en, title_no, title)');
    expect(query).toContain('"excerpt": coalesce(excerpt_en, excerpt_no, excerpt)');
    expect(query).toContain('"title": coalesce(title_display_en, title_display_no, title_display)');
  });
});

describe('Localized image projections', () => {
  it.each([
    ['en', 'no', 'nb'],
    ['no', 'en', 'en'],
  ] as const)('uses %s image text and keeps %s as a fallback', (language, fallback, fallbackLang) => {
    const queries = [
      QueryBuilder.eventBySlug('event', language),
      QueryBuilder.artistBySlug('artist', language),
      QueryBuilder.articleBySlug('article', language),
      QueryBuilder.programFilterData(language),
      QueryBuilder.homepage(language),
    ];

    for (const { query } of queries) {
      expect(query).toContain('"cardDecorative": imageCardDecorative == true');
      expect(query).toContain(`"alt": select(imageDecorative == true => "", coalesce(imageAlt_${language}, imageAlt_${fallback}, image.alt))`);
      expect(query).toContain(`defined(imageAlt_${fallback}) => "${fallbackLang}"`);
      expect(query).toContain(`"credit": coalesce(imageCredit_${language}, imageCredit_${fallback})`);
    }
  });

  it('keeps the description on the main image when the card thumbnail is decorative', () => {
    const image = { alt: 'Portrett av artisten', altLang: 'nb', cardDecorative: true } as const;
    expect(getCardImageAlt(image)).toEqual({ alt: '', lang: undefined });
    expect(getCardImageAlt(image, false)).toEqual({ alt: 'Portrett av artisten', lang: 'nb' });
  });
});
