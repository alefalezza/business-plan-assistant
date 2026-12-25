/* Ciò di cui hanno bisogno viste e componenti. */

import type { Conversation } from './advisor/conversation.ts';
import type { Chart } from './components/chart.ts';
import type { Store } from './state/store.ts';
import type { Toasts } from './state/toasts.ts';

export interface App {
  store: Store;
  conversation: Conversation;
  toasts: Toasts;
  chart: Chart;
  redraw: () => void;
}
