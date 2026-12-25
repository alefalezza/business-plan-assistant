/* File scaricati e caricati dalla persona. */
import type { Results } from '../shared/domain/analysis.ts';
import { SCENARIOS } from '../shared/domain/levers.ts';
import type { Month } from '../shared/domain/model/types.ts';
import { newPlan, type Plan, parsePlan } from '../shared/schema/plan.ts';

const COLUMNS: readonly (readonly [title: string, key: keyof Month])[] = [
  ['Unità', 'units'],
  ['Ricavi', 'revenue'],
  ['Costi variabili', 'variableCosts'],
  ['Commissioni', 'commissions'],
  ['Personale', 'staffCost'],
  ['Spese fisse', 'fixedCosts'],
  ['Ammortamenti', 'depreciation'],
  ['Interessi', 'financialCharges'],
  ['Rimborso prestito', 'loanRepayment'],
  ['Investimenti e scorta', 'investments'],
  ['Imposte di competenza', 'taxes'],
  ['Imposte pagate', 'taxesPaid'],
  ['IVA versata', 'vatPaid'],
  ['Posizione IVA', 'vatPosition'],
  ['Utile netto', 'netProfit'],
  ['Cassa', 'cash'],
];
const BYTE_ORDER_MARK = '\ufeff'; // fa riconoscere l'UTF-8 a Excel

const figure = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');

/** Conti mensili dei tre scenari, nel formato CSV italiano. */
export const accountsToCsv = (results: Results) => {
  const header = ['Scenario', 'Mese', ...COLUMNS.map(([title]) => title)];
  const rows = SCENARIOS.flatMap(({ key, name }) =>
    results[key].months.map((m) => [name, m.month, ...COLUMNS.map(([, k]) => figure(m[k]))]),
  );
  return BYTE_ORDER_MARK + [header, ...rows].map((r) => r.join(';')).join('\r\n');
};

export const fileName = (name: string) =>
  (name || 'piano')
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 50);

export const download = (plan: Plan, extension: string, type: string, content: string) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = `business-plan-${fileName(plan.idea.name)}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

/** Legge una copia scaricata: diventa un piano nuovo e non sostituisce l'originale. */
export const importPlan = (content: string): Plan => {
  const data = JSON.parse(content);
  if (!data?.idea || !data?.economics) throw new Error('Il file non contiene un piano');
  return parsePlan({ ...data, id: newPlan().id });
};
