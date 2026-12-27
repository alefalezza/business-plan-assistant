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

export const IMPORT_DIALOG = 'import-plan';
const dialog = () => document.getElementById(IMPORT_DIALOG) as HTMLDialogElement;

export const createPlanImport = ({ store, toasts, redraw }: Dependencies) => {
  let waiting: { plans: Plan[]; duplicates: Duplicate[] } | null = null;

  const insert = (plans: Plan[], whenPresent: 'replace' | 'keepBoth') => {
    const undo = store.importPlans(plans, whenPresent);
    location.hash = 'dashboard';
    toasts.show(plans.length === 1 ? 'Piano caricato.' : `${plans.length} piani caricati.`, undo);
  };

  return {
    get duplicates() {
      return waiting?.duplicates ?? [];
    },
    async load(file: File) {
      let plans: Plan[];
      try {
        plans = readPlanFile(await file.text());
      } catch (error) {
        toasts.show(error instanceof PlanFileError ? error.message : 'Non riesco a leggere questo file.');
        return;
      }
      const saved = new Map(store.plans.filter((p) => p.updatedAt > 0).map((p) => [p.id, p]));
      const duplicates = plans.flatMap((incoming) => {
        const present = saved.get(incoming.id);
        return present ? { incoming, present } : [];
      });
      if (!duplicates.length) return insert(plans, 'keepBoth');
      waiting = { plans, duplicates };
      redraw();
      dialog().showModal();
    },
    choose(whenPresent: 'replace' | 'keepBoth') {
      const plans = waiting?.plans;
      dialog().close();
      if (plans) insert(plans, whenPresent);
    },
    cancel: () => dialog().close(),
    /** Il riquadro si è chiuso, anche con il tasto Esc. */
    closed() {
      waiting = null;
      redraw();
    },
  };
};
export type PlanImport = ReturnType<typeof createPlanImport>;
