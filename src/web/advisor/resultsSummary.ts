/* Risultati del piano nella forma, con nomi espliciti, inviata al modello. */
import type { Results } from '../../shared/domain/analysis.ts';
import type { Lever } from '../../shared/domain/levers.ts';
import type { ScenarioResult } from '../../shared/domain/model/types.ts';
import { formatSigned } from '../../shared/formatting.ts';

const scenario = (s: ScenarioResult) => ({
  yearlyRevenue: s.years.map((a) => Math.round(a.revenue)),
  yearlyNetProfit: s.years.map((a) => Math.round(a.netProfit)),
  minimumCash: Math.round(s.minimumCash),
  minimumCashMonth: s.minimumCashMonth,
  firstProfitableYear: s.firstProfitableYear,
  cashAfter36Months: Math.round(s.finalCash),
  maxVatCredit: Math.round(s.maxVatCredit),
  possibleLoss: Math.round(s.peakLoss),
});

const byLever = <T extends { lever: Lever }>(list: T[], value: (x: T) => string | number) =>
  Object.fromEntries(list.map((x) => [x.lever.name, value(x)]));

export const summarizeResults = (results: Results) =>
  results.computable
    ? {
        worst: scenario(results.worst),
        base: scenario(results.base),
        best: scenario(results.best),
        breakingPoints: byLever(results.breakingPoints, ({ lever, value }) =>
          value === null ? 'nessuno' : formatSigned(value) + lever.unit,
        ),
        minimumCashLostIf10PercentWorse: byLever(results.weights, (x) => Math.round(x.cashLost)),
        minimumCashWithSingleShock: byLever(results.shocks, (x) => Math.round(x.minimumCash)),
      }
    : null;
