import { describe, expect, it } from 'vitest';
import type { FieldDefinition } from 'sanity';
import { multilingualImageFields, validateImageAlt } from './imageFields';

describe('Image metadata in Studio', () => {
  it('hides both alt fields for a decorative image and keeps the credit fields visible', () => {
    const fields: FieldDefinition[] = multilingualImageFields();
    const document = { _id: 'image-test', _type: 'artist', _rev: '1', _createdAt: '', _updatedAt: '' };
    const context = { parent: undefined, value: undefined, currentUser: null, path: [] };

    for (const language of ['no', 'en']) {
      const alt = fields.find((field) => field.name === `imageAlt_${language}`);
      const credit = fields.find((field) => field.name === `imageCredit_${language}`);

      expect(alt?.hidden).toBeTypeOf('function');
      if (typeof alt?.hidden === 'function') {
        expect(alt.hidden({ ...context, document: { ...document, imageDecorative: true } })).toBe(true);
        expect(alt.hidden({ ...context, document: { ...document, imageDecorative: false } })).toBe(false);
      }
      expect(credit).toBeDefined();
      expect(credit?.hidden).toBeUndefined();
    }
  });

  it('warns for missing descriptions on informative images only', () => {
    const image = { asset: { _ref: 'image-test-100x100-jpg' } };

    expect(validateImageAlt('Artistporträtt', image, false)).toBe(true);
    expect(validateImageAlt(undefined, undefined, false)).toBe(true);
    expect(validateImageAlt(undefined, image, true)).toBe(true);
    expect(validateImageAlt('   ', image, false)).toBeTypeOf('string');
    expect(validateImageAlt(undefined, image, undefined)).toBeTypeOf('string');
  });
});
