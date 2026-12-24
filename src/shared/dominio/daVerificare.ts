/* Voci e campi proposti dall'IA che la persona non ha ancora verificato. */
import { type Piano, vociDi } from '../schema/piano.ts';
import { NOMI_SEZIONI, type Sezione, type Voce } from '../schema/sezioni.ts';

export type DaVerificare =
  { tipo: 'voce'; sezione: Sezione; voce: Voce } | { tipo: 'campo'; percorso: string };

export const daVerificare = (piano: Piano): DaVerificare[] => [
  ...NOMI_SEZIONI.flatMap((sezione) =>
    vociDi(piano, sezione)
      .filter((voce) => voce.ia)
      .map((voce) => ({ tipo: 'voce' as const, sezione, voce: voce as Voce })),
  ),
  ...Object.keys(piano.ia).map((percorso) => ({ tipo: 'campo' as const, percorso })),
];
