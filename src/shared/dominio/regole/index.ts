/* Regole di validazione del piano: ognuna è un dato, qui si applicano tutte. */
import type { Piano } from '../../schema/piano.ts';
import type { Risultati } from '../analisi.ts';
import { type Verifica, valutaVerifiche } from '../verifiche.ts';
import { REGOLE_ECONOMICO } from './economico.ts';
import { REGOLE_IDEA } from './idea.ts';
import { REGOLE_MERCATO } from './mercato.ts';
import { REGOLE_RISORSE } from './risorse.ts';
import { REGOLE_SCENARI } from './scenari.ts';
import type { ContestoRegole, Esito, Regola } from './tipi.ts';
import { REGOLE_DECISIONI, REGOLE_IPOTESI, REGOLE_VERIFICHE } from './validazione.ts';

export type { Esito, Gravita } from './tipi.ts';

export const REGOLE: readonly Regola[] = [
  ...REGOLE_IDEA,
  ...REGOLE_MERCATO,
  ...REGOLE_RISORSE,
  ...REGOLE_ECONOMICO,
  ...REGOLE_SCENARI,
  ...REGOLE_DECISIONI,
  ...REGOLE_IPOTESI,
  ...REGOLE_VERIFICHE,
];

/** Data di oggi AAAA-MM-GG, nell'ora locale. */
export const oggiLocale = () => new Date().toLocaleDateString('sv');

const risolvi = <T extends string>(valore: T | ((c: ContestoRegole) => T), contesto: ContestoRegole): T =>
  typeof valore === 'function' ? valore(contesto) : valore;

export const applicaRegole = (
  piano: Piano,
  risultati: Risultati,
  oggi = oggiLocale(),
  verifiche: Verifica[] = valutaVerifiche(piano, risultati),
): Esito[] => {
  const contesto: ContestoRegole = { piano, risultati, verifiche, oggi };
  return REGOLE.filter((regola) => regola.siApplica?.(contesto) ?? true).map((regola) => {
    const superata = regola.superata(contesto);
    return {
      id: regola.id,
      passo: regola.passo,
      gravita: risolvi(regola.gravita, contesto),
      titolo: risolvi(regola.titolo, contesto),
      superata,
      consiglio: superata ? '' : risolvi(regola.consiglio, contesto),
    };
  });
};
