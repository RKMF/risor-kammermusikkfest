import { describe, expect, it, vi } from 'vitest';
import { getEventSlugRedirect } from './eventSlugRedirects';

describe('published concert title URL migrations', () => {
  it('keeps the old address working until its replacement is published', async () => {
    const hasSlug = vi.fn().mockResolvedValue(false);
    await expect(getEventSlugRedirect('intimate-with-alexandra', 'en', hasSlug)).resolves.toBeNull();
    expect(hasSlug).toHaveBeenCalledWith('up-close-with-the-violinists');
  });

  it('moves a published English address to its translated title', async () => {
    await expect(getEventSlugRedirect('intimate-with-alexandra', 'en', async () => true))
      .resolves.toBe('/en/program/up-close-with-the-violinists');
  });

  it('preserves Norwegian routes when the same slug was used in English', async () => {
    const hasSlug = vi.fn();
    await expect(getEventSlugRedirect('festkonsert', 'no', hasSlug)).resolves.toBeNull();
    expect(hasSlug).not.toHaveBeenCalled();
    await expect(getEventSlugRedirect('festkonsert', 'en', async () => true)).resolves.toBe('/en/program/gala-concert');
  });

  it('retains the previous Norwegian Folketone title', async () => {
    await expect(getEventSlugRedirect('mellom-himmel-og-jord', 'no', async () => true))
      .resolves.toBe('/program/folketone-fra-ingen-stad');
  });

  it('leaves canonical and unknown URLs alone', async () => {
    const hasSlug = vi.fn();
    await expect(getEventSlugRedirect('gala-concert', 'en', hasSlug)).resolves.toBeNull();
    await expect(getEventSlugRedirect('not-a-concert', 'no', hasSlug)).resolves.toBeNull();
    expect(hasSlug).not.toHaveBeenCalled();
  });
});
