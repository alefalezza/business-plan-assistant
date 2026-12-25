/* Fare o comprare: confronto dei costi tra le due alternative di una voce. */
import { toNumber } from '../formatting.ts';
import type { Adjustments } from './levers.ts';
import { calculate } from './model/calculate.ts';
import { sum } from './model/time.ts';
import type { EconomicInputs, MakeOrBuyItem } from './model/types.ts';

export interface AlternativeCost {
  /** Uscite di cassa. */
  cash: number;
  /** Costo di gestione più ammortamento. */
  economic: number;
}

/** Costo in 36 mesi di un'alternativa, senza imposte e interessi. */
export const alternativeCost = (
  economics: EconomicInputs,
  item: MakeOrBuyItem,
  choice: 'make' | 'buy',
  adjustments?: Adjustments,
): AlternativeCost => {
  const { months: withItem } = calculate({ ...economics, makeOrBuy: [{ ...item, choice }] }, adjustments);
  const { months: withoutItem } = calculate({ ...economics, makeOrBuy: [] }, adjustments);
  const difference = (cost: (month: (typeof withItem)[number]) => number) =>
    sum(withItem, cost) - sum(withoutItem, cost);
  return {
    cash: difference((m) => m.investments + m.fixedCosts + m.variableCosts),
    economic: difference((m) => m.depreciation + m.fixedCosts + m.variableCosts),
  };
};

/** Costo economico delle due alternative e quale conviene. */
export const compareAlternatives = (
  economics: EconomicInputs,
  item: MakeOrBuyItem,
  adjustments?: Adjustments,
) => {
  const make = alternativeCost(economics, item, 'make', adjustments).economic;
  const buy = alternativeCost(economics, item, 'buy', adjustments).economic;
  const cheaper: 'make' | 'buy' | 'even' = Math.abs(make - buy) < 1 ? 'even' : make < buy ? 'make' : 'buy';
  return { make, buy, cheaper };
};

/** Quantità mensile oltre la quale conviene l'interno, oppure null se non c'è un punto di pari costo. */
export const breakEvenQuantity = (item: MakeOrBuyItem) => {
  const monthlyInvestment = toNumber(item.makeInvestment) / ((toNumber(item.usefulYears) || 5) * 12);
  const extraFixedCost = toNumber(item.makeFixedCost) + monthlyInvestment - toNumber(item.buyFixedCost);
  const quantity = extraFixedCost / (toNumber(item.buyUnitCost) - toNumber(item.makeUnitCost));
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
};
