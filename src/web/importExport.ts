/* File scaricati dalla persona. */
import type { Results } from '../shared/domain/analysis.ts';
import { SCENARIOS } from '../shared/domain/levers.ts';
import type { Month } from '../shared/domain/model/types.ts';
import type { Plan } from '../shared/schema/plan.ts';
import { writePlanFile } from '../shared/schema/planFile.ts';
import type { App } from './app.ts';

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

export const download = (name: string, extension: string, type: string, content: string) => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = `business-plan-${fileName(name)}.${extension}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

/** Scarica uno o più piani in un file e ricorda la data della copia. */
export const downloadPlans = ({ protection }: App, name: string, plans: readonly Plan[], chat = true) => {
  download(name, 'json', 'application/json', writePlanFile(plans, { chat }));
  protection.markCopied(plans.map((p) => p.id));
};

/** Progetti da mettere in un file; l'esempio mai modificato non serve. */
export const savedPlans = ({ store }: App) => store.plans.filter((p) => p.updatedAt > 0);
export const downloadAllPlans = (app: App) =>
  downloadPlans(app, `progetti ${new Date().toISOString().slice(0, 10)}`, savedPlans(app));

/** Scarica un progetto intero e avvisa se il file contiene anche la conversazione. */
export const downloadProject = (app: App, plan: Plan) => {
  downloadPlans(app, plan.idea.name, [plan]);
  if (plan.chat.length)
    app.toasts.show(
      'Il file contiene anche la conversazione con il consulente. Dal Riepilogo puoi escluderla.',
    );
};
