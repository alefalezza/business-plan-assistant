/* Quanto del margine fino al punto di rottura consuma il worst case, una leva alla volta. */
import { toNumber } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import type { Results } from './analysis.ts';
import type { Lever } from './levers.ts';
import { TIGHT_MARGIN } from './thresholds.ts';

export interface Margin {
  lever: Lever;
  /** Variazione che da sola finisce la cassa; null se non succede mai. */
  breaksAt: number | null;
  /** Variazione scritta nel worst case. */
  worst: number;
  /** Parte del margine usata: 0 niente, 1 la cassa finisce. Null se la leva non rompe il piano. */
  share: number | null;
  holds: boolean;
}

/** Dalla leva con meno margine. */
export const margins = ({ scenarios }: Plan, { breakingPoints, shocks }: Results): Margin[] =>
  breakingPoints
    .map(({ lever, value }) => {
      const worst = toNumber(scenarios.worst[lever.key]);
      const shock = shocks.find((x) => x.lever === lever);
      return {
        lever,
        breaksAt: value,
        worst,
        share: value === null ? null : Math.max(0, worst / value),
        holds: !shock || shock.minimumCash >= 0,
      };
    })
    .sort((a, b) => (b.share ?? -1) - (a.share ?? -1));

/** Quota in punti percentuali, sempre coerente con il fatto che la cassa finisca o no. */
export const sharePercent = ({ share, holds }: Margin) => {
  const percent = Math.round((share ?? 0) * 100);
  return holds ? Math.min(99, percent) : Math.max(100, percent);
};

/** Leve da cui cominciare: quelle che non reggono o reggono per poco. */
export const tightMargins = (list: readonly Margin[]) =>
  list.filter((m) => !m.holds || (m.share ?? 0) >= TIGHT_MARGIN);
