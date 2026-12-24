import type { Passo } from '../../passi.ts';
import type { Piano } from '../../schema/piano.ts';
import type { Risultati } from '../analisi.ts';
import type { Verifica } from '../verifiche.ts';

export interface ContestoRegole {
  piano: Piano;
  risultati: Risultati;
  verifiche: Verifica[];
  /** Data di oggi, AAAA-MM-GG. */
  oggi: string;
}
/** critico = blocca il piano, attenzione = da chiarire. */
export type Gravita = 'critico' | 'attenzione';
type Calcolato<T> = T | ((contesto: ContestoRegole) => T);

export interface Regola {
  /** Identificativo stabile: non cambia se cambia il testo mostrato. */
  id: string;
  passo: Passo;
  gravita: Calcolato<Gravita>;
  titolo: Calcolato<string>;
  /** Se falso la regola non si applica e non conta nel totale. */
  siApplica?: (contesto: ContestoRegole) => boolean;
  superata: (contesto: ContestoRegole) => boolean;
  /** Cosa fare quando la regola non è superata. */
  consiglio: Calcolato<string>;
}

export interface Esito {
  id: string;
  passo: Passo;
  gravita: Gravita;
  titolo: string;
  superata: boolean;
  /** Vuoto se la regola è superata. */
  consiglio: string;
}

export const nomi = (voci: readonly { n: string }[]) => voci.map((v) => v.n).join(', ');
