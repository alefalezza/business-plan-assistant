/* Ciò di cui hanno bisogno viste e componenti. */

import type { Conversation } from './advisor/conversation.ts';
import type { Chart } from './components/chart.ts';
import type { Store } from './state/store.ts';
import type { Toasts } from './state/toasts.ts';

/** Ancora della pagina iniziale; le altre sono i passi del piano. */
export const DASHBOARD = 'dashboard';

export interface App {
  store: Store;
  conversation: Conversation;
  toasts: Toasts;
  chart: Chart;
  /** Falso se all’avvio il server non ha dato i piani salvati. */
  plansLoaded: boolean;
  redraw: () => void;
}
