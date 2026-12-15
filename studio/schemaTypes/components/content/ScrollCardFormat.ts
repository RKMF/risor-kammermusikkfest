import { defineField } from 'sanity';

export function isInsideContentScrollContainer(document: unknown, path: readonly unknown[] = []): boolean {
  let value: unknown = document;
  const ancestors: unknown[] = [value];

  for (const segment of path) {
    if (typeof segment === 'number') {
      value = Array.isArray(value) ? value[segment] : undefined;
    } else if (typeof segment === 'string') {
      value = !Array.isArray(value) ? (value as Record<string, unknown> | null)?.[segment] : undefined;
    } else if (segment && typeof segment === 'object' && '_key' in segment && Array.isArray(value)) {
      const key = (segment as { _key?: unknown })._key;
      value = value.find((item) => (item as Record<string, unknown> | null)?._key === key);
    } else {
      value = undefined;
    }

    ancestors.push(value);
  }

  return ancestors.some(
    (ancestor) =>
      ancestor &&
      typeof ancestor === 'object' &&
      (ancestor as Record<string, unknown>)._type === 'contentScrollContainer',
  );
}

export const scrollCardFormatField = defineField({
  name: 'cardFormat',
  title: 'Kortformat',
  type: 'string',
  description: 'Valgfritt format for dette kortet. Tomt felt bruker karusellens standardformat.',
  options: {
    list: [
      { title: 'Kvadrat (1:1)', value: '1:1' },
      { title: 'Portrett (4:5)', value: '4:5' },
      { title: 'Landskap (4:3)', value: '4:3' },
      { title: 'Stående (9:16)', value: '9:16' },
    ],
    layout: 'radio',
  },
  hidden: ({ document, path }) => !isInsideContentScrollContainer(document, path),
});
