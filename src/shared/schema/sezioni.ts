/*
 * Gli elenchi del piano: per ogni campo etichetta, tipo, valore iniziale e opzioni.
 * È l'unica definizione: da qui derivano tipi, validazione, moduli a schermo e istruzioni del consulente IA.
 * Le chiavi brevi dei campi fanno parte del formato salvato: cambiarle richiede una migrazione (vedi migrazioni.ts).
 */
import { z } from 'zod';
import { data, numeroFacoltativo, oggetto, scelta, testo } from './valori.ts';

export interface Opzione<V extends string = string> {
  readonly valore: V;
  readonly etichetta: string;
}
interface CampoTesto {
  readonly tipo: 'testo' | 'testoLungo' | 'data';
  readonly etichetta: string;
}
interface CampoNumero {
  readonly tipo: 'numero';
  readonly etichetta: string;
  readonly predefinito: number | null;
}
interface CampoScelta<V extends string = string> {
  readonly tipo: 'scelta';
  readonly etichetta: string;
  readonly predefinito: V;
  readonly opzioni: readonly Opzione<V>[];
}
export type Campo = CampoTesto | CampoNumero | CampoScelta;

const breve = (etichetta: string): CampoTesto => ({ tipo: 'testo', etichetta });
const lungo = (etichetta: string): CampoTesto => ({ tipo: 'testoLungo', etichetta });
const giorno = (etichetta: string): CampoTesto => ({ tipo: 'data', etichetta });
const cifra = (etichetta: string, predefinito: number | null = null): CampoNumero => ({
  tipo: 'numero',
  etichetta,
  predefinito,
});
const una = <V extends string>(
  etichetta: string,
  opzioni: readonly Opzione<V>[],
  predefinito: NoInfer<V>,
): CampoScelta<V> => ({ tipo: 'scelta', etichetta, opzioni, predefinito });

/** Opzioni il cui valore coincide con il testo mostrato. */
export const opzioni = <const V extends string>(...valori: V[]): Opzione<V>[] =>
  valori.map((valore) => ({ valore, etichetta: valore }));
export const opzioniConEtichetta = <const V extends string>(...coppie: [V, string][]): Opzione<V>[] =>
  coppie.map(([valore, etichetta]) => ({ valore, etichetta }));

export const CATEGORIE_ASSET = [
  'Competenze',
  'Persone',
  'Capitale',
  'Strumenti e tecnologia',
  'Relazioni e canali',
  'Marchio e dati',
] as const;
export const TIPI_RISCHIO = ['Mercato', 'Operativo', 'Finanziario', 'Normativo', 'Persone'] as const;

const IMPATTO = opzioniConEtichetta(
  ['1', '1, minimo'],
  ['2', '2'],
  ['3', '3, medio'],
  ['4', '4'],
  ['5', '5, massimo'],
);
const PROBABILITA = opzioniConEtichetta(
  ['1', '1, remota'],
  ['2', '2'],
  ['3', '3, possibile'],
  ['4', '4'],
  ['5', '5, quasi certa'],
);
/** Che cosa sostiene un'affermazione del piano. */
const BASE_PROVA = opzioniConEtichetta(
  ['Ipotesi', 'Ipotesi: un’idea da verificare'],
  ['Stima', 'Stima: c’è un calcolo'],
  ['Fatto', 'Fatto: c’è una prova'],
);
const NOTE = 'Note e approfondimenti';

export const SEZIONI = {
  asset: {
    nome: 'asset',
    campi: {
      n: breve('Asset'),
      c: una('Categoria', opzioni(...CATEGORIE_ASSET), 'Competenze'),
      s: una('Stato', opzioni('Disponibile', 'Da ottenere'), 'Disponibile'),
      i: una(
        'Importanza',
        opzioniConEtichetta(['1', 'Utile'], ['2', 'Importante'], ['3', 'Indispensabile']),
        '2',
      ),
      q: breve('Come lo usi, o come lo ottieni'),
      z: lungo(NOTE),
    },
  },
  opp: {
    nome: 'opportunità',
    campi: {
      n: breve('Opportunità'),
      i: una('Impatto', IMPATTO, '3'),
      p: una('Probabilità', PROBABILITA, '3'),
      e: una('Prova che esiste', opzioni('Nessuna', 'Indizio', 'Verificata'), 'Nessuna'),
      q: breve('Come la cogli, con quale asset'),
      z: lungo(NOTE),
    },
  },
  risk: {
    nome: 'rischio',
    campi: {
      n: breve('Rischio'),
      c: una('Tipo', opzioni(...TIPI_RISCHIO), 'Mercato'),
      i: una('Impatto', IMPATTO, '3'),
      p: una('Probabilità', PROBABILITA, '3'),
      q: breve('Come lo riduci'),
      a: breve('Segnale d’allarme: cosa ti avvisa che sta succedendo'),
      z: lungo(NOTE),
    },
  },
  comp: {
    nome: 'concorrente',
    campi: {
      n: breve('Concorrente o alternativa'),
      c: una('Tipo', opzioni('Diretto', 'Indiretto', 'Fai da te'), 'Diretto'),
      pr: breve('Prezzi'),
      f: lungo('Punti di forza'),
      d: lungo('Punti deboli'),
      q: breve('Perché un cliente sceglierebbe te'),
      z: lungo(NOTE),
    },
  },
  dec: {
    nome: 'decisione',
    campi: {
      n: breve('Decisione'),
      s: una('Stato', opzioni('Da prendere', 'Presa', 'Da rivedere'), 'Da prendere'),
      d: breve('Data o scadenza'),
      q: lungo('Perché questa scelta'),
      a: lungo('Alternative considerate e scartate'),
      k: breve('Cosa ti farebbe cambiare idea'),
    },
  },
  linee: {
    nome: 'prodotto o servizio',
    campi: {
      n: breve('Prodotto o servizio'),
      c: una('Tipo', opzioni('Prodotto', 'Servizio'), 'Prodotto'),
      p: cifra('Prezzo senza IVA (€)'),
      cv: cifra('Costo variabile unitario (€)'),
      v: cifra('Unità nel primo mese di vendita'),
      g: cifra('Crescita al mese (%)', 0),
      max: cifra('Massimo di unità al mese'),
      h: cifra('Ore di lavoro per unità'),
      iv: cifra('IVA sulle vendite (%)', 22),
      iq: cifra('IVA sui costi variabili (%)', 22),
    },
  },
  mob: {
    nome: 'attività da fare o comprare',
    campi: {
      n: breve('Attività da fare o comprare'),
      c: una('È il cuore del business?', opzioni('No', 'Sì'), 'No'),
      da: cifra('Dal mese', 1),
      s: una('Scelta', opzioni('Da decidere', 'Interno', 'Esterno'), 'Da decidere'),
      col: una(
        'Collegata a',
        opzioni('Tutte', 'Prodotti', 'Servizi', 'Linea 1', 'Linea 2', 'Linea 3', 'Linea 4', 'Linea 5'),
        'Tutte',
      ),
      qt: cifra('Quantità per unità venduta', 1),
      mi: cifra('Interno: investimento (€)'),
      an: cifra('Interno: anni di utilizzo', 5),
      mf: cifra('Interno: costo fisso al mese (€)'),
      mu: cifra('Interno: costo per unità (€)'),
      ba: cifra('Esterno: attivazione (€)'),
      bf: cifra('Esterno: canone al mese (€)'),
      bu: cifra('Esterno: costo per unità (€)'),
      im: cifra('IVA su costi interni correnti (%)', 22),
      ib: cifra('IVA su investimento e fornitore (%)', 22),
      q: lungo('Qualità, controllo, dipendenza dal fornitore'),
    },
  },
  fissi: {
    nome: 'spesa fissa',
    campi: {
      n: breve('Spesa'),
      e: cifra('Importo al mese (€)'),
      da: cifra('Dal mese', 1),
      iva: cifra('IVA (%)', 22),
    },
  },
  pers: {
    nome: 'persona',
    campi: {
      n: breve('Ruolo'),
      q: cifra('Quota di tempo (1 = pieno)', 1),
      l: cifra('Lordo annuo a tempo pieno (€)'),
      o: cifra('Oneri (%)', 38),
      da: cifra('Dal mese', 1),
      h: cifra('Ore al mese per clienti e produzione'),
    },
  },
  inv: {
    nome: 'investimento',
    campi: {
      n: breve('Bene o spesa di avvio'),
      e: cifra('Importo (€)'),
      iva: cifra('IVA (%)', 22),
      da: cifra('Mese di acquisto', 1),
      an: cifra('Anni di utilizzo', 5),
    },
  },
  hyp: {
    nome: 'ipotesi',
    campi: {
      n: breve('Affermazione da cui dipende il piano'),
      e: una('Che cos’è oggi', BASE_PROVA, 'Ipotesi'),
      f: breve('Fonte: documento, calcolo, persona o link'),
      q: breve('Come la verifichi'),
      k: breve('Risultato per proseguire'),
      x: breve('Risultato per fermarsi'),
      da: giorno('Scadenza della prova'),
      co: cifra('Costo della prova (€)'),
      sb: breve('Spesa che sblocca'),
      se: cifra('Importo che sblocca (€)'),
      i: una(
        'Quanto è decisiva',
        opzioniConEtichetta(['1', 'Poco'], ['2', 'Abbastanza'], ['3', 'Decisiva']),
        '2',
      ),
      s: una('Esito', opzioni('Da verificare', 'In corso', 'Confermata', 'Smentita'), 'Da verificare'),
    },
  },
  crit: {
    nome: 'critica',
    campi: {
      n: breve('Critica o domanda scomoda'),
      c: una(
        'Chi la fa',
        opzioni(
          'Esperto del settore',
          'Commercialista',
          'Scettico',
          'Cliente',
          'Banca o investitore',
          'Altro',
          'Simulazione IA',
        ),
        'Esperto del settore',
      ),
      e: una('Su cosa si basa la risposta', BASE_PROVA, 'Ipotesi'),
      q: lungo('La tua risposta'),
    },
  },
};

export type Sezione = keyof typeof SEZIONI;
export type SezioneEconomica = 'linee' | 'fissi' | 'pers' | 'inv' | 'mob';
export type SezioneGenerale = Exclude<Sezione, SezioneEconomica>;
type ValoreDi<C> = C extends CampoScelta<infer V> ? V : C extends CampoNumero ? number | null : string;
type CampiDi<S extends Sezione> = (typeof SEZIONI)[S]['campi'];
/** Una riga di un elenco. `ia` segna ciò che ha proposto il consulente e nessuno ha ancora verificato. */
export type Voce<S extends Sezione = Sezione> = S extends Sezione
  ? { -readonly [K in keyof CampiDi<S>]: ValoreDi<CampiDi<S>[K]> } & { ia?: true }
  : never;

export const NOMI_SEZIONI = Object.keys(SEZIONI) as Sezione[];
export const SEZIONI_ECONOMICHE: readonly SezioneEconomica[] = ['linee', 'fissi', 'pers', 'inv', 'mob'];

export const eSezione = (x: unknown): x is Sezione => typeof x === 'string' && Object.hasOwn(SEZIONI, x);
export const eEconomica = (x: Sezione): x is SezioneEconomica =>
  (SEZIONI_ECONOMICHE as readonly Sezione[]).includes(x);
export const campiDi = (sezione: Sezione): [string, Campo][] => Object.entries(SEZIONI[sezione].campi);

const schemaCampo = (campo: Campo): z.ZodType => {
  if (campo.tipo === 'numero') return numeroFacoltativo(campo.predefinito);
  if (campo.tipo === 'data') return data();
  if (campo.tipo === 'scelta')
    return scelta(
      campo.opzioni.map((o) => o.valore),
      campo.predefinito,
    );
  return testo();
};
const schemi = Object.fromEntries(
  NOMI_SEZIONI.map((sezione) => [
    sezione,
    oggetto({
      ...Object.fromEntries(campiDi(sezione).map(([chiave, campo]) => [chiave, schemaCampo(campo)])),
      ia: z.literal(true).optional().catch(undefined),
    }).transform(({ ia, ...voce }) => (ia ? { ...voce, ia } : voce)),
  ]),
);
/** Schema di una voce. Il tipo è ricavato da SEZIONI, che costruisce anche lo schema. */
export const schemaVoce = <S extends Sezione>(sezione: S) => schemi[sezione] as unknown as z.ZodType<Voce<S>>;
export const leggiVoce = <S extends Sezione>(sezione: S, dati: unknown) => schemaVoce(sezione).parse(dati);
export const nuovaVoce = <S extends Sezione>(sezione: S) => leggiVoce(sezione, {});
