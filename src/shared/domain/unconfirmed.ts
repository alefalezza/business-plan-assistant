/* Voci e campi proposti dall'IA che la persona non ha ancora verificato. */
import { itemsOf, type Plan } from '../schema/plan.ts';
import { type Item, SECTION_KEYS, type Section } from '../schema/sections.ts';

export type Unconfirmed = { type: 'item'; section: Section; item: Item } | { type: 'field'; path: string };

export const unconfirmed = (plan: Plan): Unconfirmed[] => [
  ...SECTION_KEYS.flatMap((section) =>
    itemsOf(plan, section)
      .filter((item) => item.ai)
      .map((item) => ({ type: 'item' as const, section, item: item as Item })),
  ),
  ...Object.keys(plan.aiFields).map((path) => ({ type: 'field' as const, path })),
];
