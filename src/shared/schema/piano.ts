/* Schema del piano: struttura, valori iniziali e lettura sicura di dati salvati o importati. */
import { z } from 'zod';
import { campoProponibile } from './campiProponibili.ts';
import { migra, VERSIONE_SCHEMA } from './migrazioni.ts';
import { leggiPropostaSalvata, type Proposta } from './proposte.ts';
import {
  eEconomica,
  opzioniConEtichetta,
  type Sezione,
  type SezioneEconomica,
  type SezioneGenerale,
  schemaVoce,
  type Voce,
} from './sezioni.ts';
import { data, elencoDi, numeroFacoltativo, oggetto, qualunque, scelta, testo } from './valori.ts';

export const TIPI_ATTIVITA = {
  negozio: 'Negozio, bar o ristorante',
  servizi: 'Servizi e consulenza',
  online: 'Vendita online',
  produzione: 'Artigianato o produzione',
  abbonamento: 'Abbonamenti o software',
  altro: 'Altro',
} as const;
export type TipoAttivita = keyof typeof TIPI_ATTIVITA;

export const OPZIONI_VENDITA = opzioniConEtichetta(
  ['', 'Da scegliere'],
  ['Prodotto', 'Un prodotto'],
  ['Servizio', 'Un servizio'],
  ['Mix', 'Prodotti e servizi insieme'],
);
export const REGIMI_IVA = opzioniConEtichetta(
  ['', 'Da scegliere'],
  ['trim', 'Versamento ogni trimestre'],
  ['mese', 'Versamento ogni mese'],
  ['no', 'Non applico l’IVA, per esempio in regime forfettario'],
);
export const REGIMI_IMPOSTE = opzioniConEtichetta(
  ['societa', 'Società di capitali: IRES e IRAP'],
  ['unica', 'Aliquota unica'],
);
export const SCELTE_VERIFICA = ['Da decidere', 'Proseguo', 'Correggo', 'Mi fermo'] as const;

export const MAX_VOCI = 100;
export const MAX_MESSAGGI = 60;
const MAX_PROPOSTE = 20;
const MAX_FONTI = 20;
const MAX_MESSAGGIO = 20_000;

const nuovoId = () => `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const primoMesePredefinito = () => `${new Date().getFullYear() + 1}-01`;
const voci = <S extends Sezione>(sezione: S, iniziali: unknown[] = []) =>
  elencoDi(schemaVoce(sezione), MAX_VOCI, iniziali);
const valori = <V extends string>(opzioni: readonly { valore: V }[]) => opzioni.map((o) => o.valore);

const schemaMessaggio = oggetto({
  /** Chi scrive: u persona, a consulente. */
  r: scelta(['a', 'u'], 'a'),
  t: testo(MAX_MESSAGGIO),
  prop: elencoDi(z.unknown(), MAX_PROPOSTE).transform((a) =>
    a.map(leggiPropostaSalvata).filter((p): p is Proposta => p !== null),
  ),
  fonti: elencoDi(oggetto({ url: testo(), titolo: testo() }), MAX_FONTI),
});

const schemaEconomia = oggetto({
  linee: voci('linee', [{}]),
  fissi: voci('fissi'),
  pers: voci('pers'),
  inv: voci('inv'),
  mob: voci('mob'),
  /** Primo mese del piano, AAAA-MM. */
  data: qualunque().transform((v) =>
    /^\d{4}-\d{2}$/.test(String(v ?? '')) ? String(v) : primoMesePredefinito(),
  ),
  /** Mese in cui si inizia a vendere. */
  open: numeroFacoltativo(3),
  /** Aumento annuo di prezzi e costi (%). */
  infp: numeroFacoltativo(2),
  infc: numeroFacoltativo(2),
  /** Commissioni sulle vendite (%). */
  comm: numeroFacoltativo(0),
  /** Giorni per incassare dai clienti e pagare i fornitori. */
  gcli: numeroFacoltativo(0),
  gfor: numeroFacoltativo(0),
  scorta: numeroFacoltativo(0),
  regime: scelta(valori(REGIMI_IMPOSTE), 'societa'),
  ires: numeroFacoltativo(24),
  irap: numeroFacoltativo(3.9),
  unica: numeroFacoltativo(30),
  /** Mese dell'anno in cui si paga il saldo delle imposte. */
  mtax: numeroFacoltativo(6),
  /** Acconti delle imposte (%). */
  acc: numeroFacoltativo(100),
  iva: qualunque().transform((v) => (v === undefined ? 'trim' : scelta(valori(REGIMI_IVA), '').parse(v))),
  ivaScorta: numeroFacoltativo(22),
  /** Capitale proprio e finanziamento (€). */
  cap: numeroFacoltativo(),
  fin: numeroFacoltativo(),
  /** Prestito: tasso annuo (%), durata in mesi, mesi iniziali di soli interessi. */
  tasso: numeroFacoltativo(),
  mesi: numeroFacoltativo(60),
  pre: numeroFacoltativo(0),
  /** Peso delle vendite per mese dell'anno; 100 è un mese normale. */
  stag: qualunque().transform((v): number[] =>
    Array.from({ length: 12 }, (_, i) => numeroFacoltativo().parse(Array.isArray(v) ? v[i] : null) ?? 100),
  ),
});

const variazioni = (p: Record<'p' | 'v' | 'g' | 'cv' | 'f' | 'i' | 'd' | 'gg', number>) =>
  oggetto({
    p: numeroFacoltativo(p.p),
    v: numeroFacoltativo(p.v),
    g: numeroFacoltativo(p.g),
    cv: numeroFacoltativo(p.cv),
    f: numeroFacoltativo(p.f),
    i: numeroFacoltativo(p.i),
    d: numeroFacoltativo(p.d),
    gg: numeroFacoltativo(p.gg),
  });

const sceltaVerifica = { d: scelta(SCELTE_VERIFICA, 'Da decidere'), q: testo() };

const schemaPiano = oggetto({
  schemaVersion: qualunque().transform(() => VERSIONE_SCHEMA),
  id: qualunque().transform((v) => (/^[\w-]{1,60}$/.test(String(v ?? '')) ? String(v) : nuovoId())),
  /** Ultima modifica, in millisecondi; zero se il piano non è mai stato modificato. */
  upd: qualunque().transform((v) => Number(v) || 0),
  esempio: qualunque().transform(Boolean),
  tipo: scelta(Object.keys(TIPI_ATTIVITA) as TipoAttivita[], 'altro'),
  f: oggetto({
    nome: testo(),
    idea: testo(),
    vende: scelta(valori(OPZIONI_VENDITA), ''),
    problema: testo(),
    cliente: testo(),
    soluzione: testo(),
    differenza: testo(),
    ricavo: testo(),
    richiesta: testo(),
  }),
  /** Obiettivi e limiti della persona. */
  ob: oggetto({ reddito: numeroFacoltativo(), ore: numeroFacoltativo(), perdita: numeroFacoltativo() }),
  /** Mercato e prova della domanda. */
  m: oggetto({
    potenziali: numeroFacoltativo(),
    freq: numeroFacoltativo(),
    prezzoConc: numeroFacoltativo(),
    interviste: numeroFacoltativo(),
    prova: testo(),
    soglia: numeroFacoltativo(),
    stop: numeroFacoltativo(),
    costo: numeroFacoltativo(),
    entro: data(),
    sblocca: testo(),
    esito: numeroFacoltativo(),
    paganti: numeroFacoltativo(),
    prove: testo(),
  }),
  comp: voci('comp'),
  asset: voci('asset'),
  opp: voci('opp'),
  risk: voci('risk'),
  dec: voci('dec'),
  hyp: voci('hyp'),
  crit: voci('crit'),
  /** Le tre verifiche per proseguire: scelta, motivo e, per l'ultima, numero di lettori. */
  ver: oggetto({
    domanda: oggetto(sceltaVerifica),
    conti: oggetto(sceltaVerifica),
    critiche: oggetto({ ...sceltaVerifica, n: numeroFacoltativo() }),
  }),
  /** Percorsi dei campi compilati dall'IA e non ancora verificati. */
  ia: qualunque().transform(
    (v): Record<string, true> =>
      Object.fromEntries(
        Object.keys(v && typeof v === 'object' ? v : {})
          .filter(campoProponibile)
          .map((k) => [k, true] as const),
      ),
  ),
  chat: z.preprocess((v) => (Array.isArray(v) ? v.slice(-MAX_MESSAGGI) : []), z.array(schemaMessaggio)),
  eco: schemaEconomia,
  sc: oggetto({
    worst: variazioni({ p: -5, v: -20, g: -30, cv: 10, f: 8, i: 15, d: 2, gg: 15 }),
    best: variazioni({ p: 3, v: 15, g: 20, cv: -4, f: -3, i: -5, d: 0, gg: 0 }),
    /** Cassa sotto la quale ci si ferma. */
    fermo: numeroFacoltativo(),
    piano: testo(),
  }),
});

export type Piano = z.output<typeof schemaPiano>;
export type Economia = Piano['eco'];
export type Messaggio = Piano['chat'][number];

/** Rende sicuro qualunque piano caricato da file o archivio. */
export const leggiPiano = (dati: unknown): Piano => schemaPiano.parse(migra(dati));
export const nuovoPiano = (): Piano => leggiPiano({ schemaVersion: VERSIONE_SCHEMA });

/** Elenco di una sezione, che stia nel piano o nella sua parte economica. */
export const vociDi = <S extends Sezione>(piano: Piano, sezione: S): Voce<S>[] =>
  (eEconomica(sezione)
    ? piano.eco[sezione as SezioneEconomica]
    : piano[sezione as SezioneGenerale]) as unknown as Voce<S>[];
export const percorsoSezione = (sezione: Sezione) => (eEconomica(sezione) ? `eco.${sezione}` : sezione);
/** Le voci con un nome: quelle vuote non contano. */
export const conNome = <V extends { n: string }>(elenco: readonly V[]) => elenco.filter((v) => v.n.trim());
/** Impatto per probabilità, da 1 a 25. */
export const priorita = (v: { i: string; p: string }) => Number(v.i) * Number(v.p);

export const leggiPercorso = (piano: Piano, percorso: string): unknown =>
  percorso.split('.').reduce<unknown>((x, k) => (x as Record<string, unknown> | undefined)?.[k], piano);
export const scriviPercorso = (piano: Piano, percorso: string, valore: unknown) => {
  const chiavi = percorso.split('.');
  const ultima = chiavi.pop() as string;
  const contenitore = leggiPercorso(piano, chiavi.join('.')) as Record<string, unknown>;
  contenitore[ultima] = valore;
};
