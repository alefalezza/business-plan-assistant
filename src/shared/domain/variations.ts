/* Variazioni di worst e best case: insiemi pronti, effetto sui numeri del piano, segni sbagliati. */
import { euro, euroCents, formatDecimal, toNumber } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import { type Lever, type LeverKey, SCENARIO_DEFAULTS } from './levers.ts';
import { calculate } from './model/calculate.ts';
import { toFactor } from './model/context.ts';
import { sum } from './model/time.ts';

type AdjustedScenario = 'worst' | 'best';
export interface Preset {
  key: 'narrow' | 'medium' | 'wide';
  name: string;
  description: string;
  values: Record<AdjustedScenario, Record<LeverKey, number>>;
}

/** Meno prove hai, più i numeri possono cambiare. Le ampiezze sono scelte per l'app, non statistiche. */
export const PRESETS: readonly Preset[] = [
  {
    key: 'narrow',
    name: 'Abbastanza sicuri',
    description: 'hai già clienti che pagano e preventivi scritti',
    values: {
      worst: {
        price: -3,
        volume: -10,
        growth: -15,
        variableCosts: 5,
        fixedCosts: 4,
        investments: 8,
        delay: 1,
        collectionDays: 7,
      },
      best: {
        price: 2,
        volume: 8,
        growth: 10,
        variableCosts: -2,
        fixedCosts: -2,
        investments: -3,
        delay: 0,
        collectionDays: 0,
      },
    },
  },
  {
    key: 'medium',
    name: 'Stime ragionate',
    description: 'hai fatto ricerche e confronti, ma non hai ancora venduto',
    values: SCENARIO_DEFAULTS,
  },
  {
    key: 'wide',
    name: 'Quasi tutto da verificare',
    description: 'i numeri sono soprattutto intuizioni',
    values: {
      worst: {
        price: -10,
        volume: -35,
        growth: -50,
        variableCosts: 20,
        fixedCosts: 15,
        investments: 30,
        delay: 4,
        collectionDays: 30,
      },
      best: {
        price: 5,
        volume: 25,
        growth: 30,
        variableCosts: -6,
        fixedCosts: -5,
        investments: -10,
        delay: 0,
        collectionDays: 0,
      },
    },
  },
];

/** L'insieme pronto uguale alle variazioni del piano, se nessuna è stata cambiata a mano. */
export const currentPreset = ({ scenarios }: Plan) =>
  PRESETS.find(({ values }) =>
    (['worst', 'best'] as const).every((scenario) =>
      Object.entries(values[scenario]).every(
        ([key, value]) => toNumber(scenarios[scenario][key as LeverKey]) === value,
      ),
    ),
  );

/** Vero se la variazione va nel verso opposto allo scenario: un worst case che migliora, o un best che peggiora. */
export const wrongDirection = ({ direction }: Lever, scenario: AdjustedScenario, value: unknown) =>
  toNumber(value) * direction * (scenario === 'worst' ? 1 : -1) < 0;

export interface LeverEffect {
  /** Il numero del piano che cambia. */
  subject: string;
  /** Quel numero dopo una variazione; zero dà il caso base. */
  after: (variation: unknown) => string;
}

const MAX_COLLECTION_DAYS = 90;

/** Che cosa cambia nel piano, in cifre. Null se la voce non c'è e quindi la variazione non ha effetto. */
export const leverEffect = ({ economics }: Plan, key: LeverKey): LeverEffect | null => {
  const lines = economics.revenueLines.filter((l) => toNumber(l.price) > 0 && toNumber(l.initialUnits) > 0);
  const named = (text: string, line: { name: string }) => (line.name ? `${text} di «${line.name}»` : text);
  switch (key) {
    case 'price': {
      const line = lines[0];
      return line
        ? { subject: named('Prezzo', line), after: (x) => euroCents(toNumber(line.price) * toFactor(x)) }
        : null;
    }
    case 'volume': {
      const line = lines[0];
      return line
        ? {
            subject: named('Vendite iniziali al mese', line),
            after: (x) => formatDecimal(toNumber(line.initialUnits) * toFactor(x)),
          }
        : null;
    }
    case 'growth': {
      const line = lines.find((l) => toNumber(l.growth));
      if (!line) return null;
      const growth = toNumber(line.growth);
      // Come nei conti: se le vendite già calano, un ritmo peggiore le fa calare di più.
      const factor = (x: unknown) => (growth < 0 ? 2 - toFactor(x) : toFactor(x));
      return {
        subject: named('Crescita al mese', line),
        after: (x) => `${formatDecimal(growth * factor(x))}%`,
      };
    }
    case 'variableCosts': {
      const line = lines.find((l) => toNumber(l.variableCost) > 0);
      return line
        ? {
            subject: named('Costo per unità', line),
            after: (x) => euroCents(toNumber(line.variableCost) * toFactor(x)),
          }
        : null;
    }
    case 'fixedCosts': {
      const atYearEnd = (x: unknown) => {
        const month = calculate(economics, { fixedCosts: toNumber(x) }).months[11];
        return month ? month.fixedCosts + month.staffCost : 0;
      };
      return atYearEnd(0)
        ? { subject: 'Spese e stipendi al mese 12', after: (x) => euro(atYearEnd(x)) }
        : null;
    }
    case 'investments': {
      const total = (x: unknown) =>
        sum(calculate(economics, { investments: toNumber(x) }).months, (m) => m.investments);
      return total(0) ? { subject: 'Investimenti in tutto', after: (x) => euro(total(x)) } : null;
    }
    case 'delay': {
      const start = Math.max(1, Math.round(toNumber(economics.salesStartMonth) || 1));
      return { subject: 'Prime vendite', after: (x) => `mese ${start + Math.round(toNumber(x))}` };
    }
    case 'collectionDays': {
      const days = (x: unknown) =>
        Math.max(0, Math.min(MAX_COLLECTION_DAYS, toNumber(economics.collectionDays) + toNumber(x)));
      return { subject: 'Attesa per incassare', after: (x) => `${formatDecimal(days(x))} giorni` };
    }
  }
};
