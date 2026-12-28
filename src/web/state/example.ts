/* Il piano di esempio: si può togliere dalla dashboard e rimettere. */
import { EXAMPLE_ID, examplePlan } from '../../shared/content/example.ts';
import type { Plan } from '../../shared/schema/plan.ts';
import { recall, remember } from './browserMemory.ts';

const KEY = 'bpa-example-hidden';
let hidden = recall(KEY) === 'yes';

export const isExampleHidden = () => hidden;
export const hideExample = (value: boolean) => {
  hidden = value;
  remember(KEY, value ? 'yes' : 'no');
};

/** Il piano con questo identificativo; l'esempio c'è anche se non è mai stato aperto. */
export const findPlan = (plans: readonly Plan[], id: string) =>
  plans.find((p) => p.id === id) ?? (id === EXAMPLE_ID && !hidden ? examplePlan() : undefined);
