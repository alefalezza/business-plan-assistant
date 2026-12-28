/* Caricamento di un file di piani. Se un piano è già presente si aspetta la scelta della persona. */
import type { Plan } from '../shared/schema/plan.ts';
import { PlanFileError, readPlanFile } from '../shared/schema/planFile.ts';
import type { Store } from './state/store.ts';
import type { Toasts } from './state/toasts.ts';

/** Un piano del file già presente nel browser. */
export interface Duplicate {
  incoming: Plan;
  present: Plan;
}
interface Dependencies {
  store: Store;
  toasts: Toasts;
  redraw: () => void;
}

export const createPlanImport = ({ store, toasts, redraw }: Dependencies) => {
  let waiting: { plans: Plan[]; duplicates: Duplicate[] } | null = null;

  const insert = (plans: Plan[], whenPresent: 'replace' | 'keepBoth') => {
    const undo = store.importPlans(plans, whenPresent);
    toasts.show(plans.length === 1 ? 'Piano caricato.' : `${plans.length} piani caricati.`, undo);
  };

  return {
    get duplicates() {
      return waiting?.duplicates ?? [];
    },
    /** Ritorna vero se i piani sono già nell'elenco; falso se il file non va bene o serve una scelta. */
    async load(file: File): Promise<boolean> {
      let plans: Plan[];
      try {
        plans = readPlanFile(await file.text());
      } catch (error) {
        toasts.show(error instanceof PlanFileError ? error.message : 'Non riesco a leggere questo file.');
        return false;
      }
      const saved = new Map(store.plans.filter((p) => p.updatedAt > 0).map((p) => [p.id, p]));
      const duplicates = plans.flatMap((incoming) => {
        const present = saved.get(incoming.id);
        return present ? { incoming, present } : [];
      });
      if (!duplicates.length) {
        insert(plans, 'keepBoth');
        return true;
      }
      waiting = { plans, duplicates };
      redraw();
      return false;
    },
    choose(whenPresent: 'replace' | 'keepBoth') {
      const plans = waiting?.plans;
      waiting = null;
      if (plans) insert(plans, whenPresent);
    },
    /** Rinuncia, anche con il tasto Esc. */
    cancel() {
      if (!waiting) return;
      waiting = null;
      redraw();
    },
  };
};
export type PlanImport = ReturnType<typeof createPlanImport>;
