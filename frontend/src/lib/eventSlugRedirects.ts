import type { Language } from './utils/language';

// Published concert addresses retained after the 2027 title/translation audit.
const previousEventSlugs: Record<Language, Record<string, string>> = {
  "no": {
    "hjemme-hos-per-christen-and-julie": "hjemme-hos-julie-og-per-christen",
    "mellom-himmel-og-jord": "folketone-fra-ingen-stad",
    "hjemme-hos-musikkens-hus": "hjemme-hos"
  },
  "en": {
    "hva-lager-de-musikk-av": "what-do-they-make-music-from",
    "de-siste-tonene": "the-final-notes",
    "avslutningskonsert-smash": "closing-concert-smash",
    "children-s-concert-on-tour": "childrens-concert",
    "i-beethovens-and": "in-beethovens-spirit",
    "havet-og-musikken": "the-sea-and-the-music",
    "party-at-torvet": "opening-party-in-the-square",
    "intimate-with-alexandra": "up-close-with-the-violinists",
    "concert-2027-06-25-1500": "a-folk-tune-from-nowhere",
    "family-show-plutselig-barneteater": "plutselig-barneteater",
    "free-city-concert": "free-concert-in-the-square",
    "tine-with-friends": "tine-and-friends",
    "tines-coffee-shop": "tines-coffee-gathering",
    "at-home-with-julie-og-per-christen": "at-home-with-julie-and-per-christen",
    "tour-de-risor": "around-risor",
    "hjemme-hos-frikirken": "at-home-at-frikirken",
    "festkonsert": "gala-concert",
    "miles-til-mozart-hva-er-stillhet": "miles-to-mozart-what-is-silence",
    "concert-2027-06-25-1100": "at-home-at"
  }
};

export async function getEventSlugRedirect(
  slug: string,
  language: Language,
  hasEventSlug: (candidate: string) => Promise<boolean>,
): Promise<string | null> {
  const target = previousEventSlugs[language][slug];
  // Activate only after the replacement is published, so code can deploy first.
  if (!target || !(await hasEventSlug(target))) return null;
  return `${language === 'en' ? '/en' : ''}/program/${target}`;
}

