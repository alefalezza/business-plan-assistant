/* JSON Schema del file dei piani e tabelle dei campi in doc/formato-dati.md, ricavati dagli schemi dell'app. */
import { z } from 'zod';
import { planSchema } from '../src/shared/schema/plan.ts';
import { FORMAT, PLAN_FORMAT_VERSION } from '../src/shared/schema/planFile.ts';
import { fieldsOf, type SECTION_KEYS, SECTIONS } from '../src/shared/schema/sections.ts';

const convert = (schema: z.core.$ZodType): Record<string, unknown> => {
  const { $schema, ...result } = z.toJSONSchema(schema, {
    io: 'output',
    unrepresentable: 'any',
    override({ zodSchema, jsonSchema }) {
      // Le voci degli elenchi finiscono con una trasformazione: la forma è quella dell'oggetto che la precede.
      // Chi ha un'annotazione dice già che cosa esce.
      if (z.globalRegistry.has(zodSchema as unknown as z.ZodType)) return;
      const def = zodSchema._zod.def as z.core.$ZodPipeDef;
      if (def.type !== 'pipe' || def.out._zod.def.type !== 'transform') return;
      if (def.in._zod.def.type === 'pipe') Object.assign(jsonSchema, convert(def.in));
    },
  });
  return result;
};

/** Senza uno di questi l'app rifiuta il file, o scarta la proposta: tutto il resto può mancare. */
const PLAN_REQUIRED = ['idea', 'economics'];
const PROPOSAL_REQUIRED = ['section', 'action', 'item'];

/** Toglie l'obbligo dei campi che l'app completa da sola. */
const tolerant = (node: unknown): unknown => {
  if (Array.isArray(node)) return node.map(tolerant);
  if (!node || typeof node !== 'object') return node;
  const { required, minItems, ...rest } = node as Record<string, unknown>;
  const result: Record<string, unknown> = Object.fromEntries(
    Object.entries(rest).map(([key, value]) => [key, tolerant(value)]),
  );
  const properties = (result.properties ?? {}) as object;
  if (PROPOSAL_REQUIRED.every((key) => Object.hasOwn(properties, key))) result.required = PROPOSAL_REQUIRED;
  return result;
};

export const planFileSchema = () => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'File dei piani',
  description: `File che l’app può caricare, versione ${PLAN_FORMAT_VERSION} del formato. Ciò che manca viene completato. Generato: non modificare a mano.`,
  type: 'object',
  properties: {
    format: { const: FORMAT },
    version: { const: PLAN_FORMAT_VERSION },
    exportedAt: { type: 'string', format: 'date-time' },
    plans: {
      type: 'array',
      minItems: 1,
      items: { ...(tolerant(convert(planSchema)) as object), required: PLAN_REQUIRED },
    },
  },
  required: ['format', 'version', 'plans'],
  additionalProperties: false,
});

const KINDS = { text: 'testo', longText: 'testo lungo', date: 'data', number: 'numero', choice: 'scelta' };

const table = (section: (typeof SECTION_KEYS)[number]) =>
  [
    `### \`${section}\``,
    '',
    '| Campo | Nome nell’app | Valori |',
    '| --- | --- | --- |',
    ...fieldsOf(section).map(([key, field]) => {
      const values =
        field.type === 'choice'
          ? field.options.map((o) => `\`${o.value}\` ${o.label}`).join('; ')
          : KINDS[field.type];
      return `| \`${key}\` | ${field.label} | ${values} |`;
    }),
  ].join('\n');

const START = '<!-- elenchi: generati, non modificare -->';
const END = '<!-- fine elenchi -->';

/** Il documento con le tabelle degli elenchi aggiornate. */
export const withTables = (document: string) => {
  const [before, rest] = document.split(START);
  const after = rest?.split(END)[1];
  if (before === undefined || after === undefined) throw new Error('Mancano i segnaposto delle tabelle');
  const tables = Object.keys(SECTIONS).map((s) => table(s as (typeof SECTION_KEYS)[number]));
  return `${before}${START}\n\n${tables.join('\n\n')}\n\n${END}${after}`;
};

export const SCHEMA_FILE = new URL('../doc/formato-dati.schema.json', import.meta.url);
export const DOCUMENT_FILE = new URL('../doc/formato-dati.md', import.meta.url);
export const schemaText = () => `${JSON.stringify(planFileSchema(), null, 2)}\n`;
