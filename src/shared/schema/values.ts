/*
 * Mattoni degli schemi: accettano qualunque valore e lo riportano a uno valido, senza mai fallire.
 * `.meta()` dice che cosa esce, e da lì si genera il JSON Schema: vedi build/dataSchema.ts.
 */
import { z } from 'zod';

// Zod velocizza i controlli generando codice, ma la CSP della pagina non lo permette.
z.config({ jitless: true });

const MAX_TEXT_LENGTH = 4000;

/** Un valore ancora da controllare, che può anche mancare. */
export const anything = () => z.unknown().optional();

export const numberOrNull = (v: unknown): number | null =>
  v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);

/** Data AAAA-MM-GG, oppure vuota. */
export const dateOrEmpty = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '';

const asObject = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export const text = (maximum = MAX_TEXT_LENGTH) =>
  anything()
    .transform((v): string => String(v ?? '').slice(0, maximum))
    .meta({ type: 'string', maxLength: maximum });

/** Se il campo manca vale il predefinito; se c'è ma non è un numero resta vuoto. */
export const optionalNumber = (fallback: number | null = null) =>
  anything()
    .transform((v): number | null => (v === undefined ? fallback : numberOrNull(v)))
    .meta({ type: ['number', 'null'] });

export const date = () =>
  anything()
    .transform((v): string => dateOrEmpty(String(v ?? '')))
    .meta({ type: 'string', pattern: '^(\\d{4}-\\d{2}-\\d{2})?$' });

/** Uno dei valori ammessi, anche se scritto come numero; altrimenti il predefinito. */
export const choice = <V extends string>(values: readonly V[], fallback: V) =>
  anything()
    .transform((v): V => values.find((value) => value === String(v ?? '')) ?? fallback)
    .meta({ type: 'string', enum: [...values] });

export const object = <S extends z.ZodRawShape>(shape: S) => z.preprocess(asObject, z.object(shape));

export const listOf = <S extends z.ZodType>(item: S, maximum: number, fallback: unknown[] = []) =>
  z
    .preprocess((v) => (Array.isArray(v) ? v.slice(0, maximum) : fallback), z.array(item))
    .meta({ maxItems: maximum });
