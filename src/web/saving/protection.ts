/* Quanto sono al sicuro i piani: archivio disponibile, conservazione permanente, ultima copia scaricata. */
import type { PlanArchive } from './browserPlans.ts';

interface Options {
  archive: PlanArchive;
  /** Falso se il browser non concede un archivio. */
  available: boolean;
  onChange: () => void;
}

export const createProtection = ({ archive, available, onChange }: Options) => {
  // Null finché il browser non ha risposto.
  let persistent: boolean | null = null;
  let requested = false;

  const settle = async (ask: () => Promise<boolean> | undefined) => {
    persistent = (await ask()?.catch(() => false)) ?? false;
    onChange();
  };

  return {
    available,
    /** Vero se il browser può cancellare i piani da solo. */
    get atRisk() {
      return available && persistent === false;
    },
    check: () => settle(() => navigator.storage?.persisted()),
    /** Chiede una volta per visita di conservare i dati, quando c'è qualcosa da conservare. */
    async request() {
      if (requested || persistent || !available) return;
      requested = true;
      await settle(() => navigator.storage?.persist());
    },
    copiedAt: archive.copiedAt,
    markCopied(ids: readonly string[]) {
      archive.markCopied(ids, Date.now()).catch(console.error);
      onChange();
    },
  };
};
export type Protection = ReturnType<typeof createProtection>;
