/* Le leve degli scenari e i tre scenari: unica definizione per calcoli, schermate e consulente IA. */
export type ChiaveLeva = 'p' | 'v' | 'g' | 'cv' | 'f' | 'i' | 'd' | 'gg';
/** Variazioni rispetto al caso base; una leva assente non cambia nulla. */
export type Variazioni = Partial<Record<ChiaveLeva, number | null>>;

export interface Leva {
  chiave: ChiaveLeva;
  nome: string;
  nomeBreve: string;
  unita: '%' | ' mesi' | ' giorni';
  /** Verso in cui la leva peggiora il piano. */
  verso: 1 | -1;
  /** Peggioramento più grande provato nella ricerca del punto di rottura. */
  limite: number;
}

export const LEVE: readonly Leva[] = [
  { chiave: 'p', nome: 'Prezzo', nomeBreve: 'prezzo', unita: '%', verso: -1, limite: 100 },
  { chiave: 'v', nome: 'Volumi', nomeBreve: 'volumi', unita: '%', verso: -1, limite: 100 },
  { chiave: 'g', nome: 'Velocità di crescita', nomeBreve: 'crescita', unita: '%', verso: -1, limite: 100 },
  { chiave: 'cv', nome: 'Costi variabili', nomeBreve: 'costi variabili', unita: '%', verso: 1, limite: 300 },
  {
    chiave: 'f',
    nome: 'Spese fisse e personale',
    nomeBreve: 'spese fisse e personale',
    unita: '%',
    verso: 1,
    limite: 300,
  },
  { chiave: 'i', nome: 'Investimenti', nomeBreve: 'investimenti', unita: '%', verso: 1, limite: 300 },
  { chiave: 'd', nome: 'Ritardo dell’avvio', nomeBreve: 'ritardo', unita: ' mesi', verso: 1, limite: 24 },
  {
    chiave: 'gg',
    nome: 'Giorni in più per incassare',
    nomeBreve: 'incassi',
    unita: ' giorni',
    verso: 1,
    limite: 90,
  },
];

/** Nome con l'unità tra parentesi, quando il nome non la dice già. */
export const etichettaLeva = ({ nome, unita }: Leva) =>
  unita === ' giorni' ? nome : `${nome} (${unita.trim()})`;

export type ChiaveScenario = 'worst' | 'base' | 'best';
export const SCENARI: readonly { chiave: ChiaveScenario; nome: string }[] = [
  { chiave: 'worst', nome: 'Worst' },
  { chiave: 'base', nome: 'Base' },
  { chiave: 'best', nome: 'Best' },
];
/** Gli scenari con variazioni modificabili: il caso base non ne ha. */
export const SCENARI_VARIATI = ['worst', 'best'] as const;
