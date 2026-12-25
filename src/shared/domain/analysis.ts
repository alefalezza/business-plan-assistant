/* Analisi del piano: tre scenari, imprevisti presi uno alla volta, punti di rottura e peso delle leve. */
import { toNumber } from '../formatting.ts';
import type { Plan } from '../schema/plan.ts';
import { LEVERS, type Lever, type LeverKey } from './levers.ts';
import { calculate } from './model/calculate.ts';
import type { EconomicInputs, ScenarioResult } from './model/types.ts';

const PERCENT_STEP = 10;
const TEST_VARIATION = 10;

/** Una sola variazione del worst case, applicata al caso base. */
export interface Shock {
  lever: Lever;
  value: number;
  minimumCash: number;
  firstNegativeMonth: number | null;
}
export interface BreakingPoint {
  lever: Lever;
  /** Null se la leva, da sola, non porta mai la cassa sotto zero. */
  value: number | null;
}
export interface LeverWeight {
  lever: Lever;
  /** Cassa minima persa se la leva peggiora del 10%. */
  cashLost: number;
}
export interface Results extends Record<'worst' | 'base' | 'best', ScenarioResult> {
  /** Ci sono almeno un prezzo e un volume: i numeri hanno senso. */
  computable: boolean;
  shocks: Shock[];
  readonly breakingPoints: BreakingPoint[];
  /** Dalla leva più pesante. */
  readonly weights: LeverWeight[];
}

const withOneLever = (economics: EconomicInputs, key: LeverKey, value: number) =>
  calculate(economics, { [key]: value });

/** Primo peggioramento intero di una sola leva che porta la cassa sotto zero, oppure null. */
export const breakingPoint = (economics: EconomicInputs, { key, direction, limit, unit }: Lever) => {
  const breaks = (worsening: number) => withOneLever(economics, key, direction * worsening).minimumCash < 0;
  const step = unit === '%' ? PERCENT_STEP : 1;
  for (let x = step; x <= limit; x += step) {
    if (!breaks(x)) continue;
    let exact = x - step + 1;
    while (exact < x && !breaks(exact)) exact++;
    return direction * exact;
  }
  return null;
};

export const analyze = ({
  economics,
  scenarios,
}: {
  economics: EconomicInputs;
  scenarios: Pick<Plan['scenarios'], 'worst' | 'best'>;
}): Results => {
  const base = calculate(economics);
  let breakingPoints: BreakingPoint[] | undefined;
  let weights: LeverWeight[] | undefined;
  return {
    base,
    worst: calculate(economics, scenarios.worst),
    best: calculate(economics, scenarios.best),
    computable: economics.revenueLines.some((l) => toNumber(l.price) > 0 && toNumber(l.initialUnits) > 0),
    shocks: LEVERS.filter((lever) => toNumber(scenarios.worst[lever.key])).map((lever) => {
      const value = toNumber(scenarios.worst[lever.key]);
      const { minimumCash, firstNegativeMonth } = withOneLever(economics, lever.key, value);
      return { lever, value, minimumCash, firstNegativeMonth };
    }),
    // Calcoli più lunghi: solo quando servono.
    get breakingPoints() {
      breakingPoints ??= LEVERS.map((lever) => ({ lever, value: breakingPoint(economics, lever) }));
      return breakingPoints;
    },
    get weights() {
      weights ??= LEVERS.filter((lever) => lever.unit === '%')
        .map((lever) => ({
          lever,
          cashLost:
            base.minimumCash -
            withOneLever(economics, lever.key, lever.direction * TEST_VARIATION).minimumCash,
        }))
        .sort((a, b) => b.cashLost - a.cashLost);
      return weights;
    },
  };
};
