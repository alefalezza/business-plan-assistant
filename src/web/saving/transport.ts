/* Contratto tra la coda di salvataggio e l'archivio dei piani. */
import type { Plan } from '../../shared/schema/plan.ts';

/** Un piano come sta nell'archivio, ancora da controllare. */
export interface StoredPlan {
  plan: unknown;
  version: number;
}
export class ConflictError extends Error {
  readonly current: StoredPlan;
  constructor(current: StoredPlan) {
    super('Il piano è stato modificato altrove');
    this.current = current;
  }
}
export interface PlanTransport {
  /** `version`: quella da cui parte la modifica, zero per un piano nuovo. Ritorna la nuova versione. */
  save(plan: Plan, version: number): Promise<number>;
  remove(id: string): Promise<void>;
}
