/*
 * Collega React allo stato dell'app, che vive fuori dai componenti: salvataggi e risposte del consulente non
 * dipendono da ciò che è a schermo. A ogni cambiamento si aggiorna tutta la pagina.
 *
 * I piani e le loro voci si modificano sul posto, quindi per React sono sempre gli stessi oggetti: niente
 * `memo`, `useMemo` o `useEffect` che dipendano da un piano o da una voce, o la pagina resta ferma.
 */
import { createContext, type ReactNode, use, useMemo, useSyncExternalStore } from 'react';
import type { App } from './app.ts';

/** Avvisa la pagina che lo stato è cambiato. */
export const createSignal = () => {
  const listeners = new Set<() => void>();
  let version = 0;
  return {
    version: () => version,
    change() {
      version++;
      for (const f of listeners) f();
    },
    subscribe(f: () => void) {
      listeners.add(f);
      return () => listeners.delete(f);
    },
  };
};
export type Signal = ReturnType<typeof createSignal>;

const AppContext = createContext<App | null>(null);

export const AppProvider = ({ app, signal, children }: { app: App; signal: Signal; children: ReactNode }) => {
  const version = useSyncExternalStore(signal.subscribe, signal.version);
  // Un oggetto nuovo a ogni versione aggiorna chi usa `useApp`.
  // biome-ignore lint/correctness/useExhaustiveDependencies: la versione segnala i cambiamenti dentro `app`
  const value = useMemo(() => ({ ...app }), [app, version]);
  return <AppContext value={value}>{children}</AppContext>;
};

export const useApp = () => {
  const app = use(AppContext);
  if (!app) throw new Error('useApp va usato dentro AppProvider');
  return app;
};
