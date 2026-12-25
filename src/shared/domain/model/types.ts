import type { Economics } from '../../schema/plan.ts';
import type { EconomicSection, Item } from '../../schema/sections.ts';

type Rows<S extends EconomicSection> = readonly Partial<Item<S>>[];
/** Dati del piano economico: ogni valore assente vale zero o il suo predefinito. */
export type EconomicInputs = Partial<Omit<Economics, EconomicSection>> & {
  revenueLines: Rows<'revenueLines'>;
  fixedCosts: Rows<'fixedCosts'>;
  staff: Rows<'staff'>;
  investments: Rows<'investments'>;
  makeOrBuy?: Rows<'makeOrBuy'>;
};

export interface MakeOrBuyItem extends Partial<Item<'makeOrBuy'>> {}

/** Importi del conto economico, in euro senza IVA. Si sommano per anno. */
export interface IncomeStatement {
  units: number;
  revenue: number;
  variableCosts: number;
  commissions: number;
  staffCost: number;
  fixedCosts: number;
  operatingMargin: number;
  depreciation: number;
  loanInterest: number;
  /** Interessi del prestito e dell'IVA trimestrale. */
  financialCharges: number;
  profitBeforeTax: number;
  /** Imposte di competenza, registrate all'ultimo mese dell'anno. */
  taxes: number;
  netProfit: number;
  loanRepayment: number;
  vatPaid: number;
  taxesPaid: number;
}

export interface Month extends IncomeStatement {
  month: number;
  /** Beni acquistati e scorta iniziale. */
  investments: number;
  /** Positiva se devi versare, negativa se sei a credito. */
  vatPosition: number;
  hoursNeeded: number;
  hoursAvailable: number;
  outstandingDebt: number;
  cash: number;
  /** Se ti fermi qui: capitale versato, debito residuo e IVA da versare, meno la cassa rimasta. */
  loss: number;
}

export interface Year extends IncomeStatement {
  /** Null se il margine non copre mai i costi. */
  breakEvenRevenue: number | null;
  /** Cassa a fine anno. */
  cash: number;
}

export interface ScenarioResult {
  months: Month[];
  years: Year[];
  initialCash: number;
  minimumCash: number;
  minimumCashMonth: number;
  /** Primo mese con la cassa sotto zero. */
  firstNegativeMonth: number | null;
  missingCapital: number;
  /** Primo anno da cui il risultato resta positivo. */
  firstProfitableYear: number | null;
  /** Il più alto nei 36 mesi. */
  maxVatCredit: number;
  finalCash: number;
  /** La più alta nei 36 mesi. */
  peakLoss: number;
  /** Unità vendute nel mese migliore. */
  peakUnits: number;
}
