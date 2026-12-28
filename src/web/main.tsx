/* Avvio dell'app nel browser. Archivio, ascoltatori e service worker partono una volta sola, fuori dai componenti. */
import './style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createConversation } from './advisor/conversation.ts';
import { createAdvisorSettings, createMemory } from './advisor/settings.ts';
import type { App } from './app.ts';
import { ErrorBoundary } from './components/errorBoundary.tsx';
import { createPlanImport } from './planImport.ts';
import { createBrowserPlans, createMemoryPlans, type PlanArchive } from './saving/browserPlans.ts';
import { createProtection } from './saving/protection.ts';
import { createSaveQueue } from './saving/saveQueue.ts';
import { createStore } from './state/store.ts';
import { createToasts } from './state/toasts.ts';
import { watchForUpdates } from './updates.ts';
import { AppProvider, createSignal } from './useApp.tsx';
import { AppFailure } from './views/failures.tsx';
import { Page } from './views/page.tsx';

/** Apre l'archivio del browser; se non è disponibile l'app funziona lo stesso, ma non conserva nulla. */
const openArchive = async () => {
  const archive: PlanArchive = createBrowserPlans();
  try {
    return { archive, available: true, saved: await archive.load() };
  } catch (error) {
    console.warn('Archivio del browser non disponibile:', error);
    return { archive: createMemoryPlans(), available: false, saved: [] };
  }
};

const start = async () => {
  const signal = createSignal();
  const redraw = signal.change;

  const { archive, available, saved: rows } = await openArchive();
  const protection = createProtection({ archive, available, onChange: redraw });
  const queue = createSaveQueue({
    transport: {
      async save(plan, version) {
        const created = await archive.save(plan, version);
        void protection.request();
        return created;
      },
      remove: archive.remove,
    },
    onChange: redraw,
  });
  for (const { plan, version } of rows) queue.register(plan.id, version);

  const store = createStore({ queue, plans: rows.map(({ plan }) => plan) });
  store.subscribe(redraw);
  const toasts = createToasts(redraw);
  const advisorSettings = createAdvisorSettings({
    lasting: createMemory(() => localStorage),
    session: createMemory(() => sessionStorage),
    onChange: redraw,
  });
  const conversation = createConversation({ store, toasts, redraw, settings: advisorSettings });
  const app: App = {
    store,
    toasts,
    conversation,
    advisorSettings,
    protection,
    planImport: createPlanImport({ store, toasts, redraw }),
    redraw,
  };

  addEventListener('beforeunload', (e) => {
    const unsaved = queue.onClose();
    if (unsaved || (!available && store.plans.some((p) => p.updatedAt > 0))) e.preventDefault();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void queue.flush();
  });

  createRoot(document.getElementById('app') as HTMLElement).render(
    <StrictMode>
      <AppProvider app={app} signal={signal}>
        <ErrorBoundary fallback={() => <AppFailure />}>
          <Page />
        </ErrorBoundary>
      </AppProvider>
    </StrictMode>,
  );
  void protection.check();
  watchForUpdates(app, queue).catch((error) => console.warn('Uso senza rete non disponibile:', error));
};

// Dentro un'altra pagina, che potrebbe ingannare chi clicca, l'app non parte.
if (window.top === window.self) void start();
else document.body.textContent = 'Apri l’app in una finestra propria.';
