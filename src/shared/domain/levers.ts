/* Le leve degli scenari e i tre scenari: unica definizione per calcoli, schermate e consulente IA. */
export type LeverKey =
  'price' | 'volume' | 'growth' | 'variableCosts' | 'fixedCosts' | 'investments' | 'delay' | 'collectionDays';
/** Variazioni rispetto al caso base; una leva assente non cambia nulla. */
export type Adjustments = Partial<Record<LeverKey, number | null>>;

export interface Lever {
  key: LeverKey;
  name: string;
  shortName: string;
  unit: '%' | ' mesi' | ' giorni';
  /** Verso in cui la leva peggiora il piano. */
  direction: 1 | -1;
  /** Peggioramento più grande provato nella ricerca del punto di rottura. */
  limit: number;
}

export const LEVERS: readonly Lever[] = [
  { key: 'price', name: 'Prezzo', shortName: 'prezzo', unit: '%', direction: -1, limit: 100 },
  { key: 'volume', name: 'Volumi', shortName: 'volumi', unit: '%', direction: -1, limit: 100 },
  {
    key: 'growth',
    name: 'Velocità di crescita',
    shortName: 'crescita',
    unit: '%',
    direction: -1,
    limit: 100,
  },
  {
    key: 'variableCosts',
    name: 'Costi variabili',
    shortName: 'costi variabili',
    unit: '%',
    direction: 1,
    limit: 300,
  },
  {
    key: 'fixedCosts',
    name: 'Spese fisse e personale',
    shortName: 'spese fisse e personale',
    unit: '%',
    direction: 1,
    limit: 300,
  },
  {
    key: 'investments',
    name: 'Investimenti',
    shortName: 'investimenti',
    unit: '%',
    direction: 1,
    limit: 300,
  },
  { key: 'delay', name: 'Ritardo dell’avvio', shortName: 'ritardo', unit: ' mesi', direction: 1, limit: 24 },
  {
    key: 'collectionDays',
    name: 'Giorni in più per incassare',
    shortName: 'incassi',
    unit: ' giorni',
    direction: 1,
    limit: 90,
  },
];

/** Nome con l'unità tra parentesi, quando il nome non la dice già. */
export const leverLabel = ({ name, unit }: Lever) => (unit === ' giorni' ? name : `${name} (${unit.trim()})`);

export type ScenarioKey = 'worst' | 'base' | 'best';
export const SCENARIOS: readonly { key: ScenarioKey; name: string }[] = [
  { key: 'worst', name: 'Worst' },
  { key: 'base', name: 'Base' },
  { key: 'best', name: 'Best' },
];
/** Gli scenari con variazioni modificabili: il caso base non ne ha. */
export const ADJUSTED_SCENARIOS = ['worst', 'best'] as const;

/** Variazioni di un piano nuovo. */
export const SCENARIO_DEFAULTS: Record<(typeof ADJUSTED_SCENARIOS)[number], Record<LeverKey, number>> = {
  worst: {
    price: -5,
    volume: -20,
    growth: -30,
    variableCosts: 10,
    fixedCosts: 8,
    investments: 15,
    delay: 2,
    collectionDays: 15,
  },
  best: {
    price: 3,
    volume: 15,
    growth: 20,
    variableCosts: -4,
    fixedCosts: -3,
    investments: -5,
    delay: 0,
    collectionDays: 0,
  },
};
