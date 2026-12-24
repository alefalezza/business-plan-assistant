/* Strumento con cui il modello propone modifiche al piano. */
import type Anthropic from '@anthropic-ai/sdk';
import { NOMI_SEZIONI } from '../../shared/schema/sezioni.ts';

export const STRUMENTO = {
  name: 'proponi_modifiche',
  description:
    'Mostra alla persona una o più proposte da inserire nel piano. Usalo per ogni asset, rischio, soluzione, opportunità, concorrente, decisione, ipotesi, costo o testo che suggerisci.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['proposte'],
    properties: {
      proposte: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['azione', 'sezione', 'riferimento', 'campi', 'perche'],
          properties: {
            azione: { type: 'string', enum: ['aggiungi', 'modifica'] },
            sezione: { type: 'string', enum: [...NOMI_SEZIONI, 'campo'] },
            riferimento: {
              type: 'string',
              description: 'Nome della voce da modificare o percorso del campo. Vuoto se aggiungi.',
            },
            campi: {
              type: 'array',
              items: {
                type: 'object',
                additionalProperties: false,
                required: ['campo', 'valore'],
                properties: { campo: { type: 'string' }, valore: { type: 'string' } },
              },
            },
            perche: { type: 'string', description: 'Motivo in una frase.' },
          },
        },
      },
    },
  },
} satisfies Anthropic.Beta.BetaTool;
