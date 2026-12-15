import { defineField, defineType } from 'sanity';
import { InlineElementIcon } from '@sanity/icons/InlineElement';


export const contentScrollContainer = defineType({
  name: 'contentScrollContainer',
  title: 'Innholdskarusell',
  type: 'object',
  icon: InlineElementIcon,
  description: 'Horisontal scrollende karusell med blandet innhold (Instagram-stil)',
  fields: [
    defineField({
      name: 'title',
      title: 'Tittel',
      type: 'string',
      description: 'Tittel over karusellen (valgfritt)',
      validation: (Rule) => Rule.max(100),
    }),
    defineField({
      name: 'credit_no',
      title: 'Kreditering (norsk)',
      type: 'string',
      description: 'Kreditering for bildene i karusellen på norsk (f.eks. "Foto: John Doe")',
      fieldset: 'credit',
    }),
    defineField({
      name: 'credit_en',
      title: 'Kreditering (English)',
      type: 'string',
      description: 'Credit for the images in the carousel in English (e.g. "Photo: John Doe")',
      fieldset: 'credit',
    }),
    defineField({
      name: 'items',
      title: 'Innhold',
      type: 'array',
      description: 'Legg til innhold. Alle elementer bruker valgt kortformat, med valgfri overstyring per kort.',
      of: [
        { type: 'imageComponent' },
        { type: 'videoComponent' },
        { type: 'quoteComponent' },
        { type: 'portableTextBlock' },
      ],
      validation: (Rule) =>
        Rule.required().min(2).max(12).error('Karusellen må ha mellom 2 og 12 elementer'),
    }),
    defineField({
      name: 'cardFormat',
      title: 'Kortformat',
      type: 'string',
      description: 'Velg format for alle kortene. Kortene beholder samme høyde.',
      options: {
        list: [
          { title: 'Kvadrat (1:1)', value: '1:1' },
          { title: 'Portrett (4:5)', value: '4:5' },
          { title: 'Landskap (4:3)', value: '4:3' },
          { title: 'Stående (9:16)', value: '9:16' },
        ],
        layout: 'radio',
      },
      initialValue: '4:5',
    }),
    defineField({
      name: 'showScrollbar',
      title: 'Vis scrollbar',
      type: 'boolean',
      description: 'Vis eller skjul scrollbar',
      initialValue: false,
    }),
  ],
  fieldsets: [
    {
      name: 'credit',
      title: 'Kreditering',
      options: { columns: 2 },
    },
  ],
  preview: {
    select: {
      title: 'title',
      items: 'items',
      cardFormat: 'cardFormat',
      showScrollbar: 'showScrollbar',
    },
    prepare({ title, items, cardFormat, showScrollbar }) {
      const itemCount = items?.length || 0;
      const scrollbarStatus = showScrollbar ? 'med scrollbar' : 'uten scrollbar';

      return {
        title: title || 'Innholdskarusell',
        subtitle: `${itemCount} elementer (${cardFormat || '4:5'} kort) • ${scrollbarStatus}`,
        media: InlineElementIcon,
      };
    },
  },
});
