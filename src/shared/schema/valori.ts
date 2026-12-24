/* Mattoni degli schemi: accettano qualunque valore e lo riportano a uno valido, senza mai fallire. */
import { z } from 'zod';

// Zod velocizza i controlli generando codice, ma la CSP della pagina non lo permette.
z.config({ jitless: true });

const MAX_TESTO = 4000;

/** Un valore ancora da controllare, che può anche mancare. */
export const qualunque = () => z.unknown().optional();

export const numeroONull = (v: unknown): number | null =>
  v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);

/** Data AAAA-MM-GG, oppure vuota. */
export const dataOVuota = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : '';

const comeOggetto = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export const testo = (massimo = MAX_TESTO) =>
  qualunque().transform((v): string => String(v ?? '').slice(0, massimo));

/** Se il campo manca vale il predefinito; se c'è ma non è un numero resta vuoto. */
export const numeroFacoltativo = (predefinito: number | null = null) =>
  qualunque().transform((v): number | null => (v === undefined ? predefinito : numeroONull(v)));

export const data = () => qualunque().transform((v): string => dataOVuota(String(v ?? '')));

/** Uno dei valori ammessi, anche se scritto come numero; altrimenti il predefinito. */
export const scelta = <V extends string>(valori: readonly V[], predefinito: V) =>
  qualunque().transform((v): V => valori.find((valore) => valore === String(v ?? '')) ?? predefinito);

export const oggetto = <S extends z.ZodRawShape>(forma: S) => z.preprocess(comeOggetto, z.object(forma));

export const elencoDi = <S extends z.ZodType>(voce: S, massimo: number, predefinito: unknown[] = []) =>
  z.preprocess((v) => (Array.isArray(v) ? v.slice(0, massimo) : predefinito), z.array(voce));
