/* Strumento con cui il modello propone modifiche al piano. */
import type Anthropic from '@anthropic-ai/sdk';
import { SECTION_KEYS } from '../../../shared/schema/sections.ts';

export const TOOL = {
  name: 'propose_changes',
  description:
    'Mostra alla persona una o più proposte da inserire nel piano. Usalo per ogni asset, rischio, soluzione, opportunità, concorrente, decisione, ipotesi, costo o testo che suggerisci.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['proposals'],
    properties: {
      proposals: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['action', 'section', 'reference', 'fields', 'reason'],
          properties: {
            action: { type: 'string', enum: ['add', 'update'] },
            section: { type: 'string', enum: [...SECTION_KEYS, 'field'] },
            reference: {
              type: 'string',
              description: 'Nome della voce da modificare o percorso del campo. Vuoto se aggiungi.',
            },
            fields: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['field', 'value'],
                properties: { field: { type: 'string' }, value: { type: 'string' } },
              },
            },
            reason: { type: 'string', description: 'Motivo in una frase.' },
          },
        },
      },
    },
  },
} satisfies Anthropic.Beta.BetaTool;
