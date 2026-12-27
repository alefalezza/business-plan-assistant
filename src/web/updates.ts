/* Uso senza rete e nuove versioni dell'app: si aggiorna solo quando lo decide la persona. */
import type { App } from './app.ts';
import type { SaveQueue } from './saving/saveQueue.ts';

export const watchForUpdates = async (app: App, queue: SaveQueue) => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;

  /** Esegue l'azione solo se tutto è salvato. */
  const whenSaved = async (action: () => void) => {
    await queue.flush();
    if (queue.onClose())
      app.toasts.show('Prima di aggiornare va salvato tutto: riprova tra poco, o scarica una copia.');
    else action();
  };
  const offer = (action: () => void) => {
    app.update = () => void whenSaved(action);
    app.redraw();
  };

  // La persona ha accettato, qui o in un'altra scheda: i file della vecchia versione non ci sono più.
  serviceWorker.addEventListener('controllerchange', () => {
    offer(() => location.reload());
    app.update?.();
  });

  const registration = await serviceWorker.register(new URL('sw.js', document.baseURI));
  const check = () => {
    const { waiting } = registration;
    if (waiting && serviceWorker.controller) offer(() => waiting.postMessage('update'));
  };
  check();
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', check);
  });
  // Un'app installata può restare aperta per giorni.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void registration.update().catch(() => {});
  });
};
