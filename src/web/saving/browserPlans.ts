/*
 * Archivio dei piani nel browser (IndexedDB). La versione cresce a ogni salvataggio: chi salva partendo da
 * una versione superata riceve un conflitto. Lettura, confronto e scrittura stanno in una sola transazione,
 * che il browser mette in fila anche tra schede diverse.
 */
import type { Plan } from '../../shared/schema/plan.ts';
import { PLAN_FORMAT_VERSION, readStoredPlan } from '../../shared/schema/planFile.ts';
import { ConflictError, type PlanTransport } from './transport.ts';

const DATABASE = 'business-plan-assistant';
const PLANS = 'plans';

interface Row {
  id: string;
  version: number;
  formatVersion: number;
  plan: Plan;
  /** Quando è stata scaricata l'ultima copia. Sta fuori dal piano: scaricare non lo modifica. */
  copiedAt?: number;
}

export interface PlanArchive extends PlanTransport {
  load(): Promise<{ plan: Plan; version: number }[]>;
  copiedAt(id: string): number | undefined;
  markCopied(ids: readonly string[], when: number): Promise<void>;
}

const resultOf = <T>(request: IDBRequest<T>) =>
  new Promise<T>((ok, fail) => {
    request.onsuccess = () => ok(request.result);
    request.onerror = () => fail(request.error);
  });
const completed = (transaction: IDBTransaction) =>
  new Promise<void>((ok, fail) => {
    transaction.oncomplete = () => ok();
    transaction.onabort = () => fail(transaction.error ?? new Error('Scrittura annullata'));
  });

export const createBrowserPlans = (factory: () => IDBFactory = () => indexedDB): PlanArchive => {
  let connection: Promise<IDBDatabase> | null = null;
  const copies = new Map<string, number>();

  const open = async () => {
    const request = factory().open(DATABASE, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PLANS, { keyPath: 'id' });
    };
    const db = await resultOf(request);
    db.onclose = () => {
      connection = null;
    };
    // Un'altra scheda sta aggiornando l'archivio: non va bloccata.
    db.onversionchange = () => {
      db.close();
      connection = null;
    };
    return db;
  };
  const connect = () => {
    connection ??= open().catch((error) => {
      connection = null; // si potrà riprovare
      throw error;
    });
    return connection;
  };
  const begin = async (mode: IDBTransactionMode) => {
    const transaction = (await connect()).transaction(PLANS, mode);
    return { transaction, plans: transaction.objectStore(PLANS) };
  };
  const rowOf = (plans: IDBObjectStore, id: string): Promise<Row | undefined> => resultOf(plans.get(id));
  const createRow = (plan: Plan, version: number): Row => {
    const copiedAt = copies.get(plan.id);
    return {
      id: plan.id,
      version,
      formatVersion: PLAN_FORMAT_VERSION,
      plan,
      ...(copiedAt !== undefined && { copiedAt }),
    };
  };
  const rememberCopy = ({ id, copiedAt }: Row) => {
    if (copiedAt) copies.set(id, Math.max(copiedAt, copies.get(id) ?? 0));
  };

  return {
    async load() {
      const { plans } = await begin('readonly');
      const rows: Row[] = await resultOf(plans.getAll());
      for (const row of rows) rememberCopy(row);
      return rows.map(({ plan, version, formatVersion }) => ({
        plan: readStoredPlan(plan, formatVersion),
        version,
      }));
    },

    async save(plan, version) {
      const { transaction, plans } = await begin('readwrite');
      const row = await rowOf(plans, plan.id);
      if (row) rememberCopy(row);
      if (row && row.version !== version) {
        // Stesso contenuto: è un nuovo tentativo di un salvataggio già riuscito.
        if (JSON.stringify(row.plan) === JSON.stringify(plan)) return row.version;
        throw new ConflictError({ plan: row.plan, version: row.version });
      }
      plans.put(createRow(plan, version + 1));
      await completed(transaction);
      return version + 1;
    },

    async remove(id) {
      const { transaction, plans } = await begin('readwrite');
      plans.delete(id);
      await completed(transaction);
    },

    copiedAt: (id) => copies.get(id),
    async markCopied(ids, when) {
      for (const id of ids) copies.set(id, when);
      const { transaction, plans } = await begin('readwrite');
      for (const id of ids) {
        const row = await rowOf(plans, id);
        // La versione non cambia: per le altre schede il piano è lo stesso.
        if (row) plans.put({ ...row, copiedAt: when });
      }
      await completed(transaction);
    },
  };
};

/** Quando il browser non concede un archivio: tutto resta in memoria fino alla chiusura della pagina. */
export const createMemoryPlans = (): PlanArchive => {
  const copies = new Map<string, number>();
  return {
    load: async () => [],
    save: async (_plan, version) => version + 1,
    remove: async () => {},
    copiedAt: (id) => copies.get(id),
    async markCopied(ids, when) {
      for (const id of ids) copies.set(id, when);
    },
  };
};
