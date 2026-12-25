/*
 * Salvataggio automatico. Ogni piano ha la sua attesa, il suo invio e i suoi nuovi tentativi:
 * un errore su un piano non blocca gli altri e non viene dimenticato cambiando piano.
 */
import type { Plan } from '../../shared/schema/plan.ts';
import { ConflictError, type PlanTransport, type RemotePlan } from './api.ts';

export type SaveStatus = 'saved' | 'saving' | 'error' | 'conflict';

interface Entry {
  /** Come deve essere sul server; null se va eliminato. */
  plan: Plan | null;
  /** Versione del server da cui partono le modifiche; zero se non c'è ancora. */
  version: number;
  pending: boolean;
  inFlight: boolean;
  error: boolean;
  conflict: RemotePlan | null;
  timer: ReturnType<typeof setTimeout> | null;
}
interface Options {
  transport: PlanTransport;
  onChange: () => void;
  /** Pausa dopo l'ultima modifica, in millisecondi. */
  debounceDelay?: number;
  retryDelay?: number;
}

export const createSaveQueue = ({ transport, onChange, debounceDelay = 600, retryDelay = 5000 }: Options) => {
  const entries = new Map<string, Entry>();

  const entry = (id: string) => {
    let e = entries.get(id);
    if (!e) {
      e = {
        plan: null,
        version: 0,
        pending: false,
        inFlight: false,
        error: false,
        conflict: null,
        timer: null,
      };
      entries.set(id, e);
    }
    return e;
  };

  const schedule = (id: string, delay: number) => {
    const e = entry(id);
    if (e.timer) clearTimeout(e.timer);
    e.timer = setTimeout(() => send(id), delay);
  };

  const send = async (id: string, onClose = false): Promise<void> => {
    const e = entry(id);
    if (e.timer) clearTimeout(e.timer);
    e.timer = null;
    if (!e.pending || e.inFlight || e.conflict) return;
    e.pending = false;
    e.inFlight = true;
    try {
      if (e.plan) e.version = await transport.save(e.plan, e.version, onClose);
      else {
        await transport.remove(id, onClose);
        e.version = 0;
      }
      e.error = false;
    } catch (error) {
      e.pending = true;
      if (error instanceof ConflictError && e.plan) e.conflict = error.current;
      else e.error = true;
    }
    e.inFlight = false;
    // Modifiche arrivate durante l'invio, oppure un invio non riuscito.
    if (e.pending && !e.conflict && !e.timer) schedule(id, e.error ? retryDelay : 0);
    onChange();
  };

  const mark = (id: string, plan: Plan | null, delay: number) => {
    const e = entry(id);
    e.plan = plan;
    e.pending = true;
    if (!plan) e.conflict = null;
    schedule(id, delay);
  };

  return {
    /** Registra la versione di un piano appena letto dal server. */
    register(id: string, version: number) {
      entry(id).version = version;
    },
    save: (plan: Plan) => mark(plan.id, plan, debounceDelay),
    remove: (id: string) => mark(id, null, 0),
    /** Invia subito ciò che è in attesa. */
    clear: () => Promise.all([...entries.keys()].map((id) => send(id))),

    /** Stato di tutti i salvataggi; un conflitto conta solo per il piano aperto. */
    status(currentId: string): SaveStatus {
      const all = [...entries.values()];
      if (entries.get(currentId)?.conflict) return 'conflict';
      if (all.some((e) => e.error)) return 'error';
      return all.some((e) => !e.conflict && (e.pending || e.inFlight)) ? 'saving' : 'saved';
    },

    /** Tiene la copia locale: il prossimo invio sostituisce quella del server. */
    keepLocal(id: string) {
      const e = entry(id);
      if (!e.conflict) return;
      e.version = e.conflict.version;
      e.conflict = null;
      schedule(id, 0);
    },
    /** Rinuncia alle modifiche locali e ritorna la copia del server. */
    takeRemote(id: string): unknown {
      const e = entry(id);
      if (!e.conflict) return null;
      const { plan, version } = e.conflict;
      Object.assign(e, { version, conflict: null, pending: false, error: false });
      return plan;
    },

    /** Ultimo invio mentre la pagina si chiude. Ritorna vero se qualcosa rischia di andare perso. */
    onClose(): boolean {
      const atRisk = [...entries.values()].some(
        (e) =>
          e.pending &&
          (e.error || e.inFlight || !!e.conflict || (e.plan && !transport.sendableOnClose(e.plan))),
      );
      for (const id of entries.keys()) void send(id, true);
      return atRisk;
    },
  };
};
export type SaveQueue = ReturnType<typeof createSaveQueue>;
