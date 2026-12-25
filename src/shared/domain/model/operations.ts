/* Gestione di un mese: vendite, costi e investimenti con la loro IVA, prima di imposte e finanziamenti. */
import { toNumber } from '../../formatting.ts';
import { type Alternative, type CalculationContext, startOf, toFactor } from './context.ts';
import { sum, yearOf } from './time.ts';

interface WithVat {
  amount: number;
  vat: number;
}
const sumWithVat = (items: readonly WithVat[]): WithVat => ({
  amount: sum(items, (x) => x.amount),
  vat: sum(items, (x) => x.vat),
});

/** Unità vendute di ogni linea di ricavo. */
const monthlyVolumes = (
  { economics, adjustments, salesStart, seasonality }: CalculationContext,
  month: number,
) =>
  economics.revenueLines.map((line) => {
    if (month < salesStart) return 0;
    const volumeFactor = toFactor(adjustments.volume);
    const growthFactor = toFactor(adjustments.growth);
    // Con meno volumi scende anche il massimo; con più volumi la capacità non cambia.
    const maximum =
      toNumber(line.maxUnits) > 0
        ? toNumber(line.maxUnits) * Math.min(1, volumeFactor)
        : Number.POSITIVE_INFINITY;
    // Se le vendite calano già, una crescita "peggiore" le fa calare più in fretta.
    const growth = toNumber(line.growth) / 100;
    const adjustedGrowth = growth * (growth < 0 ? 2 - growthFactor : growthFactor);
    const base = Math.min(
      maximum,
      toNumber(line.initialUnits) * volumeFactor * (1 + adjustedGrowth) ** (month - salesStart),
    );
    return Math.max(0, Math.min(maximum, base * seasonality(month)));
  });

const isLinked = (alternative: Alternative, lineType: string | undefined, index: number) => {
  const { linkedTo } = alternative;
  if (linkedTo === 'products') return lineType !== 'service';
  if (linkedTo === 'services') return lineType === 'service';
  if (linkedTo.startsWith('line')) return linkedTo === `line${index + 1}`;
  return true;
};

const monthlySales = (
  { economics, adjustments, vatRate }: CalculationContext,
  volumes: number[],
  prices: number,
) =>
  sumWithVat(
    economics.revenueLines.map((line, i) => {
      const amount = (volumes[i] ?? 0) * toNumber(line.price) * toFactor(adjustments.price) * prices;
      return { amount, vat: amount * vatRate(line.salesVat) };
    }),
  );

const monthlyVariableCosts = (
  context: CalculationContext,
  month: number,
  volumes: number[],
  costs: number,
) => {
  const { economics, adjustments, vatRate, alternatives } = context;
  const factor = toFactor(adjustments.variableCosts) * costs;
  const fromLines = economics.revenueLines.map((line, i) => {
    const amount = (volumes[i] ?? 0) * toNumber(line.variableCost) * factor;
    return { amount, vat: amount * vatRate(line.purchaseVat) };
  });
  const fromAlternatives = alternatives
    .filter((x) => month >= x.startMonth)
    .map((x) => {
      const units = sum(
        volumes.filter((_, i) => isLinked(x, economics.revenueLines[i]?.type, i)),
        (v) => v,
      );
      const amount = units * x.quantity * x.unitCost * factor;
      return { amount, vat: amount * x.runningVat };
    });
  return sumWithVat([...fromLines, ...fromAlternatives]);
};

const monthlyFixedCosts = (context: CalculationContext, month: number, factor: number) => {
  const { economics, vatRate, alternatives, investmentFactor } = context;
  const expenses = economics.fixedCosts
    .filter((x) => month >= startOf(x))
    .map((x) => ({ amount: toNumber(x.amount) * factor, vatRate: vatRate(x.vat) }));
  const recurringFees = alternatives
    .filter((x) => month >= x.startMonth)
    .map((x) => ({ amount: x.fixedCost * factor, vatRate: x.runningVat }));
  const setupCosts = alternatives
    .filter((x) => x.startMonth === month)
    .map((x) => ({ amount: x.setupCost * investmentFactor, vatRate: x.setupVat }));
  return sumWithVat(
    [...expenses, ...recurringFees, ...setupCosts].map((x) => ({
      amount: x.amount,
      vat: x.amount * x.vatRate,
    })),
  );
};

const monthlyInvestments = (
  { economics, vatRate, depreciableAssets, investmentFactor }: CalculationContext,
  month: number,
) => {
  const stock = month === 1 ? toNumber(economics.initialStock) * investmentFactor : 0;
  return sumWithVat([
    ...depreciableAssets
      .filter((b) => b.month === month)
      .map((b) => ({ amount: b.amount, vat: b.amount * b.vatRate })),
    { amount: stock, vat: stock * vatRate(economics.stockVat) },
  ]);
};

export const monthlyOperations = (context: CalculationContext, month: number) => {
  const { economics, adjustments, depreciableAssets } = context;
  const prices = toFactor(economics.priceInflation) ** yearOf(month);
  const costs = toFactor(economics.costInflation) ** yearOf(month);
  const structureCosts = toFactor(adjustments.fixedCosts) * costs;
  const onStaff = economics.staff.filter((x) => month >= startOf(x));

  const volumes = monthlyVolumes(context, month);
  const sales = monthlySales(context, volumes, prices);
  const variable = monthlyVariableCosts(context, month, volumes, costs);
  const fixed = monthlyFixedCosts(context, month, structureCosts);
  const investments = monthlyInvestments(context, month);
  const commissions = (sales.amount * toNumber(economics.salesCommission)) / 100;
  const staffCost =
    sum(onStaff, (x) => (toNumber(x.timeShare) * toNumber(x.grossSalary) * toFactor(x.socialCharges)) / 12) *
    structureCosts;

  return {
    month,
    units: sum(volumes, (v) => v),
    sales,
    variable,
    fixed,
    investments,
    commissions,
    staffCost,
    operatingMargin: sales.amount - variable.amount - commissions - staffCost - fixed.amount,
    depreciation: sum(
      depreciableAssets.filter((b) => month >= b.month && month < b.month + b.usefulLife),
      (b) => b.amount / b.usefulLife,
    ),
    hoursNeeded: sum(
      economics.revenueLines.map((line, i) => (volumes[i] ?? 0) * toNumber(line.hoursPerUnit)),
      (x) => x,
    ),
    hoursAvailable: sum(onStaff, (x) => toNumber(x.monthlyHours)),
  };
};
export type MonthlyOperations = ReturnType<typeof monthlyOperations>;
