/* Dati del piano e variazioni dello scenario, già convertiti e pronti per i calcoli mensili. */
import { toNumber } from '../../formatting.ts';
import type { Adjustments } from '../levers.ts';
import { MONTHS_PER_YEAR, sum } from './time.ts';
import type { EconomicInputs, MakeOrBuyItem } from './types.ts';

const DEFAULT_USEFUL_YEARS = 5;

/** Moltiplicatore di una percentuale: 10 diventa 1,1. */
export const toFactor = (percentage: unknown) => 1 + toNumber(percentage) / 100;
/** Mese da cui vale una voce: il primo, se non è indicato. */
export const startOf = (item: { startMonth?: number | null }) => toNumber(item.startMonth) || 1;

/** L'opzione scelta di una voce fare o comprare. */
export interface Alternative {
  startMonth: number;
  years: number;
  linkedTo: string;
  quantity: number;
  investment: number;
  setupCost: number;
  fixedCost: number;
  unitCost: number;
  runningVat: number;
  setupVat: number;
}

export interface DepreciableAsset {
  amount: number;
  month: number;
  usefulLife: number;
  vatRate: number;
}

const alternative = (item: MakeOrBuyItem, vatRate: (percentage: unknown) => number): Alternative | null => {
  if (item.choice !== 'make' && item.choice !== 'buy') return null;
  const make = item.choice === 'make';
  return {
    startMonth: startOf(item),
    years: toNumber(item.usefulYears),
    linkedTo: item.linkedTo ?? '',
    quantity: item.quantityPerUnit == null ? 1 : toNumber(item.quantityPerUnit),
    investment: make ? toNumber(item.makeInvestment) : 0,
    setupCost: make ? 0 : toNumber(item.buySetupCost),
    fixedCost: toNumber(make ? item.makeFixedCost : item.buyFixedCost),
    unitCost: toNumber(make ? item.makeUnitCost : item.buyUnitCost),
    runningVat: vatRate(make ? item.makeRunningVat : item.investmentAndBuyVat),
    setupVat: vatRate(item.investmentAndBuyVat),
  };
};

export const createContext = (economics: EconomicInputs, adjustments: Adjustments) => {
  const vatApplies = economics.vatRegime === 'monthly' || economics.vatRegime === 'quarterly';
  const vatRate = (percentage: unknown) => (vatApplies ? toNumber(percentage) / 100 : 0);
  const investmentFactor = toFactor(adjustments.investments);

  const weights = Array.from({ length: MONTHS_PER_YEAR }, (_, i) => {
    const weight = economics.seasonality?.[i];
    return weight == null ? 100 : toNumber(weight);
  });
  const averageWeight = sum(weights, (x) => x) / MONTHS_PER_YEAR || 1;
  const firstCalendarMonth = (Number(String(economics.startMonth ?? '').slice(5, 7)) || 1) - 1;
  const calendarIndex = (month: number) => (firstCalendarMonth + month - 1) % MONTHS_PER_YEAR;

  // Fare o comprare: entra nei conti solo l'opzione scelta.
  const alternatives = (economics.makeOrBuy ?? [])
    .map((x) => alternative(x, vatRate))
    .filter((x) => x !== null);
  const asset = (amount: unknown, month: unknown, years: unknown, vat: number): DepreciableAsset => ({
    amount: toNumber(amount) * investmentFactor,
    month: Math.max(1, toNumber(month) || 1),
    usefulLife: Math.max(1, (toNumber(years) || DEFAULT_USEFUL_YEARS) * MONTHS_PER_YEAR),
    vatRate: vat,
  });

  return {
    economics,
    adjustments,
    vatApplies,
    vatRate,
    alternatives,
    investmentFactor,
    depreciableAssets: [
      ...economics.investments.map((x) => asset(x.amount, x.month, x.usefulYears, vatRate(x.vat))),
      ...alternatives.map((x) => asset(x.investment, x.startMonth, x.years, x.setupVat)),
    ],
    /** Primo mese di vendita, con il ritardo dello scenario. */
    salesStart:
      Math.max(1, Math.round(toNumber(economics.salesStartMonth) || 1)) +
      Math.round(toNumber(adjustments.delay)),
    seasonality: (month: number) => (weights[calendarIndex(month)] ?? 0) / averageWeight,
    /** Mese dell'anno solare, da 1 a 12. */
    calendarMonth: (month: number) => calendarIndex(month) + 1,
  };
};
export type CalculationContext = ReturnType<typeof createContext>;
