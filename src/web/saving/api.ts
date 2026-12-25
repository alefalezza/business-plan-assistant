/* Chiamate al server per i piani salvati. */
import type { Plan } from '../../shared/schema/plan.ts';

/** Un piano come arriva dal server, ancora da controllare. */
export interface RemotePlan {
  plan: unknown;
  version: number;
}
export class ConflictError extends Error {
  readonly current: RemotePlan;
  constructor(current: RemotePlan) {
    super('Il piano è stato modificato altrove');
    this.current = current;
  }
}

/** I browser rifiutano richieste più grandi (64 KB) quando la pagina si chiude. */
const MAX_ON_CLOSE = 60_000;

const call = async (method: string, id = '', body?: string, onClose = false) => {
  const response = await fetch(`/api/plans${id && `/${id}`}`, {
    method,
    keepalive: onClose,
    ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body }),
  });
  if (response.status === 409) throw new ConflictError(await response.json());
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
};
const bodyOf = (plan: Plan, version: number) => JSON.stringify({ plan, version });

export const loadPlans = (): Promise<RemotePlan[]> => call('GET');

export const plansApi = {
  async save(plan: Plan, version: number, onClose = false): Promise<number> {
    const outcome = await call('PUT', plan.id, bodyOf(plan, version), onClose);
    return outcome.version;
  },
  async remove(id: string, onClose = false) {
    await call('DELETE', id, undefined, onClose);
  },
  /** Falso se il piano è troppo grande per essere inviato mentre la pagina si chiude. */
  sendableOnClose: (plan: Plan) => new TextEncoder().encode(bodyOf(plan, 0)).length < MAX_ON_CLOSE,
};
export type PlanTransport = typeof plansApi;
