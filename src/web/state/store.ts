/*
 * Stato dell'app: i piani, quello aperto e la pagina corrente, dashboard o passo del piano.
 * Ogni modifica passa da `update`, che salva il piano, ricalcola i risultati e avvisa l'interfaccia.
 */
import { analyze, type Results } from '../../shared/domain/analysis.ts';
import { assessGates, type Gate } from '../../shared/domain/gates.ts';
import { applyRules, type RuleOutcome } from '../../shared/domain/rules/index.ts';
import { newPlan, type Plan, parsePlan } from '../../shared/schema/plan.ts';
import type { Step } from '../../shared/steps.ts';
import type { SaveQueue } from '../saving/saveQueue.ts';

interface Derived {
  results: Results;
  gates: Gate[];
  outcomes: RuleOutcome[];
}
interface Options {
  queue: SaveQueue;
  /** Piano aperto all'avvio, se c'è. */
  initial?: Plan | undefined;
  /** Piani già salvati. */
  plans?: readonly Plan[];
  /** Ricorda il piano aperto per la prossima visita. */
  remember?: (id: string) => void;
}

export const createStore = ({ queue, initial, plans: savedPlans = [], remember = () => {} }: Options) => {
  const plans = new Map([...savedPlans, ...(initial ? [initial] : [])].map((p) => [p.id, p]));
  const listeners = new Set<() => void>();
  // Senza un piano aperto ce n'è uno vuoto, fuori dall'elenco: si vede solo la dashboard.
  let current = initial ?? newPlan();
  let onDashboard = true;
  let step: Step = 'idea';
  let derived: Derived | null = null;

  const notify = () => {
    for (const f of listeners) f();
  };
  const calculate = () => {
    if (!derived) {
      const results = analyze(current);
      const gates = assessGates(current, results);
      derived = { results, gates, outcomes: applyRules(current, results, undefined, gates) };
    }
    return derived;
  };
  const open = (plan: Plan) => {
    plans.set(plan.id, plan);
    current = plan;
    derived = null;
    remember(plan.id);
    notify();
  };
  const save = (plan: Plan) => {
    plan.updatedAt = Date.now();
    queue.save(plan);
  };

  return {
    get plan() {
      return current;
    },
    get step() {
      return step;
    },
    get onDashboard() {
      return onDashboard;
    },
    /** Falso se non è stato aperto un piano, o se quello aperto è stato eliminato. */
    get hasOpenPlan() {
      return plans.get(current.id) === current;
    },
    get results() {
      return calculate().results;
    },
    get gates() {
      return calculate().gates;
    },
    get outcomes() {
      return calculate().outcomes;
    },
    get saveStatus() {
      return queue.status(current.id);
    },
    /** Dal modificato più di recente. */
    get plans() {
      return [...plans.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    },
    /** Regole non superate, prima le critiche. */
    openIssues(ofStep?: Step) {
      const issues = calculate().outcomes.filter((e) => !e.passed && (!ofStep || e.step === ofStep));
      return [
        ...issues.filter((e) => e.severity === 'critical'),
        ...issues.filter((e) => e.severity !== 'critical'),
      ];
    },

    subscribe(f: () => void) {
      listeners.add(f);
    },
    goTo(next: Step) {
      step = next;
      onDashboard = false;
      notify();
    },
    showDashboard() {
      onDashboard = true;
      notify();
    },
    open,
    /** Aggiunge un piano nuovo o importato, lo apre e lo salva. */
    add(plan: Plan) {
      open(plan);
      save(plan);
      notify();
    },
    /**
     * Inserisce i piani di un file. Quelli già presenti si sostituiscono, oppure diventano copie separate.
     * La data di modifica resta quella del file. Ritorna la funzione per annullare.
     */
    importPlans(incoming: readonly Plan[], whenPresent: 'replace' | 'keepBoth') {
      const undos = incoming.map((plan) => {
        plan.updatedAt ||= Date.now();
        const existing = plans.get(plan.id);
        if (existing && existing.updatedAt > 0 && whenPresent === 'replace') {
          const before = structuredClone(existing);
          // Lo stesso oggetto resta valido per chi lo sta usando.
          Object.assign(existing, plan);
          queue.save(existing);
          return () => {
            Object.assign(existing, before);
            if (plans.get(existing.id) === existing) queue.save(existing);
          };
        }
        if (existing && existing.updatedAt > 0) plan.id = newPlan().id;
        plans.set(plan.id, plan);
        queue.save(plan);
        return () => {
          if (plans.get(plan.id) !== plan) return;
          plans.delete(plan.id);
          queue.remove(plan.id);
        };
      });
      derived = null;
      notify();
      return () => {
        for (const undo of undos) undo();
        derived = null;
        notify();
      };
    },
    /** Cambia un piano, anche se non è quello aperto. Un piano eliminato cambia solo in memoria. */
    update(plan: Plan, change: () => void) {
      change();
      if (plans.get(plan.id) === plan) save(plan);
      if (plan === current) derived = null;
      notify();
    },
    /** Elimina un piano. Ritorna la funzione per annullare, che non cambia la data di modifica. */
    remove(plan: Plan) {
      const wasSaved = plan.updatedAt > 0;
      plans.delete(plan.id);
      if (wasSaved) queue.remove(plan.id);
      notify();
      return () => {
        plans.set(plan.id, plan);
        // Intanto può essere stato riaperto l'esempio originale, che ha lo stesso id.
        if (current.id === plan.id) {
          current = plan;
          derived = null;
        }
        if (wasSaved) queue.save(plan);
        notify();
      };
    },
    resolveConflict(keep: 'local' | 'remote') {
      if (keep === 'local') queue.keepLocal(current.id);
      else {
        const remote = queue.takeRemote(current.id);
        // Lo stesso oggetto resta valido per chi lo sta usando, per esempio una risposta in arrivo.
        if (remote) Object.assign(current, parsePlan(remote));
        derived = null;
      }
      notify();
    },
  };
};
export type Store = ReturnType<typeof createStore>;
