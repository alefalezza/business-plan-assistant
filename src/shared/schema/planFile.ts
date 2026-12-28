/* File JSON dei piani: formato, versione e lettura. */
import { newPlan, type Plan, parsePlan } from './plan.ts';

export const FORMAT = 'business-plan-assistant';

/**
 * Versione del formato, nei file e nell'archivio del browser. Quando si rinomina o si sposta un campo va
 * aumentata, e `readStoredPlan` deve convertire le versioni precedenti.
 */
export const PLAN_FORMAT_VERSION = 1;

/** Il messaggio è per la persona. */
export class PlanFileError extends Error {}

const NOT_A_PLAN = 'Questo file non è una copia di un piano.';
const NEWER = 'Questo file viene da una versione più recente dell’app. Aggiorna l’app e riprova.';

/** Legge un piano salvato con la versione del formato indicata. */
export const readStoredPlan = (data: unknown, version: number): Plan => {
  if (version > PLAN_FORMAT_VERSION) throw new PlanFileError(NEWER);
  return parsePlan(data);
};

export const writePlanFile = (plans: readonly Plan[], { chat = true } = {}) =>
  JSON.stringify(
    {
      format: FORMAT,
      version: PLAN_FORMAT_VERSION,
      exportedAt: new Date().toISOString(),
      plans: chat ? plans : plans.map((plan) => ({ ...plan, chat: [] })),
    },
    null,
    2,
  );

const parseJson = (content: string) => {
  try {
    return JSON.parse(content);
  } catch {
    throw new PlanFileError(NOT_A_PLAN);
  }
};

/** Piani contenuti in un file, con il loro id. Lancia PlanFileError se il file non è leggibile. */
export const readPlanFile = (content: string): Plan[] => {
  const data = parseJson(content);
  if (data?.format !== FORMAT || !Number.isInteger(data.version) || data.version < 1)
    throw new PlanFileError(NOT_A_PLAN);
  if (data.version > PLAN_FORMAT_VERSION) throw new PlanFileError(NEWER);
  const found: unknown = data.plans;
  if (!Array.isArray(found) || !found.length || !found.every((p) => p?.idea && p?.economics))
    throw new PlanFileError(NOT_A_PLAN);
  const ids = new Set<string>();
  return found.map((item) => {
    const plan = readStoredPlan(item, data.version);
    if (ids.has(plan.id)) plan.id = newPlan().id;
    ids.add(plan.id);
    return plan;
  });
};
