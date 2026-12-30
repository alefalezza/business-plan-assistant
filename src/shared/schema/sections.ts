/*
 * Gli elenchi del piano: per ogni campo etichetta, tipo, valore iniziale e opzioni.
 * È l'unica definizione: da qui derivano tipi, validazione, moduli a schermo e istruzioni del consulente IA.
 * Le chiavi dei campi e i valori delle scelte fanno parte del formato salvato.
 */
import { z } from 'zod';
import { choice, date, object, optionalNumber, text } from './values.ts';

export interface Option<V extends string = string> {
  readonly value: V;
  readonly label: string;
}
interface TextField {
  readonly type: 'text' | 'longText' | 'date';
  readonly label: string;
}
interface NumberField {
  readonly type: 'number';
  readonly label: string;
  readonly fallback: number | null;
}
interface ChoiceField<V extends string = string> {
  readonly type: 'choice';
  readonly label: string;
  readonly fallback: V;
  readonly options: readonly Option<V>[];
}
export type Field = TextField | NumberField | ChoiceField;

const short = (label: string): TextField => ({ type: 'text', label });
const long = (label: string): TextField => ({ type: 'longText', label });
const day = (label: string): TextField => ({ type: 'date', label });
const figure = (label: string, fallback: number | null = null): NumberField => ({
  type: 'number',
  label,
  fallback,
});
const oneOf = <V extends string>(
  label: string,
  options: readonly Option<V>[],
  fallback: NoInfer<V>,
): ChoiceField<V> => ({ type: 'choice', label, options, fallback });

/** Opzioni scritte come coppie valore e testo mostrato. */
export const options = <const V extends string>(...pairs: [V, string][]): Option<V>[] =>
  pairs.map(([value, label]) => ({ value, label }));

/** Testo mostrato per un valore. */
export const optionLabel = <V extends string>(options: readonly Option<V>[], value: V): string =>
  options.find((o) => o.value === value)?.label ?? value;

export const ASSET_CATEGORIES = options(
  ['skills', 'Competenze'],
  ['people', 'Persone'],
  ['capital', 'Capitale'],
  ['tools', 'Strumenti e tecnologia'],
  ['relationships', 'Relazioni e canali'],
  ['brand', 'Marchio e dati'],
);
export const RISK_CATEGORIES = options(
  ['market', 'Mercato'],
  ['operational', 'Operativo'],
  ['financial', 'Finanziario'],
  ['regulatory', 'Normativo'],
  ['people', 'Persone'],
);

const IMPACT = options(['1', '1, minimo'], ['2', '2'], ['3', '3, medio'], ['4', '4'], ['5', '5, massimo']);
const PROBABILITY = options(
  ['1', '1, remota'],
  ['2', '2'],
  ['3', '3, possibile'],
  ['4', '4'],
  ['5', '5, quasi certa'],
);
/** Che cosa sostiene un'affermazione del piano. */
const BASIS_OPTIONS = options(
  ['hypothesis', 'Ipotesi: un’idea da verificare'],
  ['estimate', 'Stima: c’è un calcolo'],
  ['fact', 'Fatto: c’è una prova'],
);
/** Nomi brevi, per i testi in cui la spiegazione non serve. */
export const BASIS_NAMES = { hypothesis: 'Ipotesi', estimate: 'Stima', fact: 'Fatto' } as const;
const NOTES_LABEL = 'Note e approfondimenti';

export const SECTIONS = {
  assets: {
    name: 'asset',
    fields: {
      name: short('Asset'),
      category: oneOf('Categoria', ASSET_CATEGORIES, 'skills'),
      status: oneOf('Stato', options(['available', 'Disponibile'], ['needed', 'Da ottenere']), 'available'),
      importance: oneOf(
        'Importanza',
        options(['1', 'Utile'], ['2', 'Importante'], ['3', 'Indispensabile']),
        '2',
      ),
      usage: short('Come lo usi, o come lo ottieni'),
      notes: long(NOTES_LABEL),
    },
  },
  opportunities: {
    name: 'opportunità',
    fields: {
      name: short('Opportunità'),
      impact: oneOf('Impatto', IMPACT, '3'),
      probability: oneOf('Probabilità', PROBABILITY, '3'),
      evidence: oneOf(
        'Prova che esiste',
        options(['none', 'Nessuna'], ['hint', 'Indizio'], ['verified', 'Verificata']),
        'none',
      ),
      action: short('Come la cogli, con quale asset'),
      notes: long(NOTES_LABEL),
    },
  },
  risks: {
    name: 'rischio',
    fields: {
      name: short('Rischio'),
      category: oneOf('Tipo', RISK_CATEGORIES, 'market'),
      impact: oneOf('Impatto', IMPACT, '3'),
      probability: oneOf('Probabilità', PROBABILITY, '3'),
      mitigation: short('Come lo riduci'),
      warningSign: short('Segnale d’allarme: cosa ti avvisa che sta succedendo'),
      notes: long(NOTES_LABEL),
    },
  },
  competitors: {
    name: 'concorrente',
    fields: {
      name: short('Concorrente o alternativa'),
      type: oneOf(
        'Tipo',
        options(['direct', 'Diretto'], ['indirect', 'Indiretto'], ['diy', 'Fai da te']),
        'direct',
      ),
      prices: short('Prezzi'),
      strengths: long('Punti di forza'),
      weaknesses: long('Punti deboli'),
      advantage: short('Perché un cliente sceglierebbe te'),
      notes: long(NOTES_LABEL),
    },
  },
  decisions: {
    name: 'decisione',
    fields: {
      name: short('Decisione'),
      status: oneOf(
        'Stato',
        options(['open', 'Da prendere'], ['made', 'Presa'], ['review', 'Da rivedere']),
        'open',
      ),
      date: short('Data o scadenza'),
      reason: long('Perché questa scelta'),
      alternatives: long('Alternative considerate e scartate'),
      reconsiderIf: short('Cosa ti farebbe cambiare idea'),
    },
  },
  revenueLines: {
    name: 'prodotto o servizio',
    fields: {
      name: short('Prodotto o servizio'),
      type: oneOf('Tipo', options(['product', 'Prodotto'], ['service', 'Servizio']), 'product'),
      price: figure('Prezzo senza IVA (€)'),
      variableCost: figure('Costo per unità venduta (€)'),
      initialUnits: figure('Unità nel primo mese di vendita'),
      growth: figure('Crescita al mese (%)', 0),
      maxUnits: figure('Massimo di unità al mese'),
      hoursPerUnit: figure('Ore di lavoro per unità'),
      salesVat: figure('IVA sulle vendite (%)', 22),
      purchaseVat: figure('IVA sui costi variabili (%)', 22),
    },
  },
  makeOrBuy: {
    name: 'attività da fare o comprare',
    fields: {
      name: short('Attività da fare o comprare'),
      isCore: oneOf('È il cuore del business?', options(['no', 'No'], ['yes', 'Sì']), 'no'),
      startMonth: figure('Dal mese', 1),
      choice: oneOf(
        'Scelta',
        options(['undecided', 'Da decidere'], ['make', 'Interno'], ['buy', 'Esterno']),
        'undecided',
      ),
      linkedTo: oneOf(
        'Collegata a',
        options(
          ['all', 'Tutte'],
          ['products', 'Prodotti'],
          ['services', 'Servizi'],
          ['line1', 'Linea 1'],
          ['line2', 'Linea 2'],
          ['line3', 'Linea 3'],
          ['line4', 'Linea 4'],
          ['line5', 'Linea 5'],
        ),
        'all',
      ),
      quantityPerUnit: figure('Quantità per unità venduta', 1),
      makeInvestment: figure('Interno: investimento (€)'),
      usefulYears: figure('Interno: anni di utilizzo', 5),
      makeFixedCost: figure('Interno: costo fisso al mese (€)'),
      makeUnitCost: figure('Interno: costo per unità (€)'),
      buySetupCost: figure('Esterno: attivazione (€)'),
      buyFixedCost: figure('Esterno: canone al mese (€)'),
      buyUnitCost: figure('Esterno: costo per unità (€)'),
      makeRunningVat: figure('IVA su costi interni correnti (%)', 22),
      investmentAndBuyVat: figure('IVA su investimento e fornitore (%)', 22),
      notes: long('Qualità, controllo, dipendenza dal fornitore'),
    },
  },
  fixedCosts: {
    name: 'spesa fissa',
    fields: {
      name: short('Spesa'),
      amount: figure('Importo al mese (€)'),
      startMonth: figure('Dal mese', 1),
      vat: figure('IVA (%)', 22),
    },
  },
  staff: {
    name: 'persona',
    fields: {
      name: short('Ruolo'),
      timeShare: figure('Quota di tempo (1 = pieno)', 1),
      grossSalary: figure('Lordo annuo a tempo pieno (€)'),
      socialCharges: figure('Contributi e oneri (%)', 38),
      startMonth: figure('Dal mese', 1),
      monthlyHours: figure('Ore al mese per clienti e produzione'),
    },
  },
  investments: {
    name: 'investimento',
    fields: {
      name: short('Bene o spesa di avvio'),
      amount: figure('Importo (€)'),
      vat: figure('IVA (%)', 22),
      month: figure('Mese di acquisto', 1),
      usefulYears: figure('Anni di utilizzo', 5),
    },
  },
  hypotheses: {
    name: 'ipotesi',
    fields: {
      name: short('Affermazione da cui dipende il piano'),
      basis: oneOf('Che cos’è oggi', BASIS_OPTIONS, 'hypothesis'),
      source: short('Fonte: documento, calcolo, persona o link'),
      test: short('Come la verifichi'),
      proceedIf: short('Risultato per proseguire'),
      stopIf: short('Risultato per fermarsi'),
      dueDate: day('Scadenza della prova'),
      cost: figure('Costo della prova (€)'),
      unlocks: short('Spesa che sblocca'),
      unlockedAmount: figure('Importo che sblocca (€)'),
      importance: oneOf(
        'Quanto è decisiva',
        options(['1', 'Poco'], ['2', 'Abbastanza'], ['3', 'Decisiva']),
        '2',
      ),
      outcome: oneOf(
        'Esito',
        options(
          ['pending', 'Da verificare'],
          ['running', 'In corso'],
          ['confirmed', 'Confermata'],
          ['refuted', 'Smentita'],
        ),
        'pending',
      ),
    },
  },
  objections: {
    name: 'critica',
    fields: {
      name: short('Critica o domanda scomoda'),
      raisedBy: oneOf(
        'Chi la fa',
        options(
          ['expert', 'Esperto del settore'],
          ['accountant', 'Commercialista'],
          ['skeptic', 'Scettico'],
          ['customer', 'Cliente'],
          ['investor', 'Banca o investitore'],
          ['other', 'Altro'],
          ['ai', 'Simulazione IA'],
        ),
        'expert',
      ),
      basis: oneOf('Su cosa si basa la risposta', BASIS_OPTIONS, 'hypothesis'),
      answer: long('La tua risposta'),
    },
  },
};

export type Section = keyof typeof SECTIONS;
export type EconomicSection = 'revenueLines' | 'fixedCosts' | 'staff' | 'investments' | 'makeOrBuy';
export type GeneralSection = Exclude<Section, EconomicSection>;
type ValueOf<C> = C extends ChoiceField<infer V> ? V : C extends NumberField ? number | null : string;
type FieldsOf<S extends Section> = (typeof SECTIONS)[S]['fields'];
/** Una riga di un elenco. `ai` segna ciò che ha proposto il consulente e nessuno ha ancora verificato. */
export type Item<S extends Section = Section> = S extends Section
  ? { -readonly [K in keyof FieldsOf<S>]: ValueOf<FieldsOf<S>[K]> } & { ai?: true }
  : never;

export const SECTION_KEYS = Object.keys(SECTIONS) as Section[];
export const ECONOMIC_SECTIONS: readonly EconomicSection[] = [
  'revenueLines',
  'fixedCosts',
  'staff',
  'investments',
  'makeOrBuy',
];

export const isSection = (x: unknown): x is Section => typeof x === 'string' && Object.hasOwn(SECTIONS, x);
export const isEconomic = (x: Section): x is EconomicSection =>
  (ECONOMIC_SECTIONS as readonly Section[]).includes(x);
export const fieldsOf = (section: Section): [string, Field][] => Object.entries(SECTIONS[section].fields);

/** Testo mostrato per il valore di un campo a scelta. */
export const labelOf = <S extends Section>(section: S, key: keyof FieldsOf<S>, value: string): string => {
  const field = (SECTIONS[section].fields as Record<PropertyKey, Field>)[key];
  return field?.type === 'choice' ? optionLabel(field.options, value) : value;
};

const fieldSchema = (field: Field): z.ZodType => {
  if (field.type === 'number') return optionalNumber(field.fallback);
  if (field.type === 'date') return date();
  if (field.type === 'choice')
    return choice(
      field.options.map((o) => o.value),
      field.fallback,
    );
  return text();
};
const schemas = Object.fromEntries(
  SECTION_KEYS.map((section) => [
    section,
    object({
      ...Object.fromEntries(fieldsOf(section).map(([key, field]) => [key, fieldSchema(field)])),
      ai: z.literal(true).optional().catch(undefined),
    }).transform(({ ai, ...item }) => (ai ? { ...item, ai } : item)),
  ]),
);
/** Schema di una voce. Il tipo è ricavato da SECTIONS, che costruisce anche lo schema. */
export const itemSchema = <S extends Section>(section: S) =>
  schemas[section] as unknown as z.ZodType<Item<S>>;
export const parseItem = <S extends Section>(section: S, data: unknown) => itemSchema(section).parse(data);
export const newItem = <S extends Section>(section: S) => parseItem(section, {});
