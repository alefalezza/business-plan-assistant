/* Proposte del consulente IA: controllate quando arrivano e quando si rilegge un piano salvato o importato. */
import { z } from 'zod';
import { campoProponibile } from './campiProponibili.ts';
import { type Campo, campiDi, eSezione, type Sezione } from './sezioni.ts';
import { dataOVuota, numeroONull, qualunque } from './valori.ts';

type ValoreProposto = string | number;
interface PropostaBase {
  riferimento: string;
  perche: string;
  /** Risposta della persona; assente finché non decide. */
  st?: 'ok' | 'no';
}
export interface PropostaCampo extends PropostaBase {
  sezione: 'campo';
  azione: 'modifica';
  voce: { valore: ValoreProposto };
}
export interface PropostaVoce extends PropostaBase {
  sezione: Sezione;
  azione: 'aggiungi' | 'modifica';
  voce: Record<string, ValoreProposto>;
}
export type Proposta = PropostaCampo | PropostaVoce;

/** Legge un numero scritto all'italiana o all'inglese, con o senza simboli. */
const leggiNumero = (v: unknown) => {
  if (typeof v === 'number') return numeroONull(v);
  const t = String(v).replace(/[€%\s]/g, '');
  return numeroONull(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
};

const leggiValore = (campo: Campo, v: unknown): ValoreProposto | null => {
  if (campo.tipo === 'numero') return leggiNumero(v);
  if (campo.tipo === 'data') return dataOVuota(String(v)) || null;
  if (campo.tipo === 'scelta') return campo.opzioni.some((o) => o.valore === v) ? String(v) : null;
  return String(v);
};

/** Ciò che arriva dall'IA resta un'ipotesi finché la persona non lo verifica. */
const comeIpotesi = (sezione: Sezione, azione: string, voce: Record<string, ValoreProposto>) => {
  if (sezione !== 'hyp' && sezione !== 'crit') return;
  delete voce.e;
  if (voce.s === 'Confermata') delete voce.s;
  if (Object.keys(voce).length && (azione === 'aggiungi' || voce.n || voce.f || voce.q)) voce.e = 'Ipotesi';
  if (sezione === 'crit' && azione === 'aggiungi') voce.c = 'Simulazione IA';
};

const leggi = (
  {
    azione,
    sezione,
    riferimento,
    perche,
  }: { azione?: unknown; sezione?: unknown; riferimento: string; perche: string },
  valori: Record<string, unknown>,
): Proposta | null => {
  const base = { riferimento, perche };
  if (sezione === 'campo') {
    const campo = campoProponibile(riferimento);
    if (!campo || !Object.hasOwn(valori, 'valore')) return null;
    const valore = campo.tipo === 'testo' ? String(valori.valore) : leggiNumero(valori.valore);
    return valore === null ? null : { ...base, sezione, azione: 'modifica', voce: { valore } };
  }
  if (!eSezione(sezione) || (azione !== 'aggiungi' && azione !== 'modifica')) return null;
  const voce: Record<string, ValoreProposto> = {};
  for (const [chiave, campo] of campiDi(sezione)) {
    if (!Object.hasOwn(valori, chiave)) continue;
    const valore = leggiValore(campo, valori[chiave]);
    if (valore !== null) voce[chiave] = valore;
  }
  comeIpotesi(sezione, azione, voce);
  const completa =
    azione === 'aggiungi' ? !!String(voce.n ?? '').trim() : !!riferimento && Object.keys(voce).length > 0;
  return completa ? { ...base, sezione, azione, voce } : null;
};

const stringa = qualunque().transform((v) => String(v ?? ''));
const intestazione = { azione: qualunque(), sezione: qualunque(), riferimento: stringa, perche: stringa };
const schemaDalModello = z.object({
  ...intestazione,
  campi: z.array(z.unknown()).catch([]),
});
const schemaCoppia = z.object({ campo: z.string(), valore: z.unknown() });
const schemaSalvata = z.object({
  ...intestazione,
  voce: z.record(z.string(), z.unknown()),
  st: z.enum(['ok', 'no']).optional().catch(undefined),
});

/** Proposta scritta dal modello, con i campi in coppie nome e valore; null se non è utilizzabile. */
export const leggiPropostaDelModello = (dati: unknown): Proposta | null => {
  const esito = schemaDalModello.safeParse(dati);
  if (!esito.success) return null;
  const coppie = esito.data.campi.flatMap((c) => schemaCoppia.safeParse(c).data ?? []);
  const primaCoppia = coppie[0];
  const valori =
    esito.data.sezione === 'campo'
      ? primaCoppia && { valore: primaCoppia.valore }
      : Object.fromEntries(coppie.toReversed().map((c) => [c.campo, c.valore]));
  return leggi(esito.data, valori ?? {});
};

/** Proposta riletta da una conversazione salvata o da un file; null se non è utilizzabile. */
export const leggiPropostaSalvata = (dati: unknown): Proposta | null => {
  const esito = schemaSalvata.safeParse(dati);
  if (!esito.success) return null;
  const proposta = leggi(esito.data, esito.data.voce);
  if (proposta && esito.data.st) proposta.st = esito.data.st;
  return proposta;
};
