/*
 * Stato dell'app: i piani, quello aperto e il passo corrente.
 * Ogni modifica passa da `update`, che salva il piano, ricalcola i risultati e avvisa l'interfaccia.
 */
import { analyze, type Results } from '../../shared/domain/analysis.ts';
import { assessGates, type Gate } from '../../shared/domain/gates.ts';
import { applyRules, type RuleOutcome } from '../../shared/domain/rules/index.ts';
import { type Plan, parsePlan } from '../../shared/schema/plan.ts';
import type { Step } from '../../shared/steps.ts';
import type { SaveQueue } from '../saving/saveQueue.ts';

interface Derived {
  results: Results;
  gates: Gate[];
  outcomes: RuleOutcome[];
}
interface Options {
  queue: SaveQueue;
  initial: Plan;
  /** Piani già salvati. */
  plans?: readonly Plan[];
  /** Ricorda il piano aperto per la prossima visita. */
  remember?: (id: string) => void;
}

export const createStore = ({ queue, initial, plans: savedPlans = [], remember = () => {} }: Options) => {
  const plans = new Map([...savedPlans, initial].map((p) => [p.id, p]));
  const listeners = new Set<() => void>();
  let current = initial;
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
      notify();
    },
    open,
    /** Aggiunge un piano nuovo o importato, lo apre e lo salva. */
    add(plan: Plan) {
      open(plan);
      save(plan);
      notify();
    },
    /** Cambia un piano, anche se non è quello aperto. Un piano eliminato cambia solo in memoria. */
    update(plan: Plan, change: () => void) {
      change();
      if (plans.get(plan.id) === plan) save(plan);
      if (plan === current) derived = null;
      notify();
    },
    /** Elimina il piano aperto e ne apre un altro. Ritorna la funzione per annullare. */
    remove(alternative: () => Plan) {
      const removed = current;
      const wasSaved = removed.updatedAt > 0;
      plans.delete(removed.id);
      if (wasSaved) queue.remove(removed.id);
      open([...plans.values()].sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? alternative());
      return () => {
        open(removed);
        if (wasSaved) save(removed);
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
