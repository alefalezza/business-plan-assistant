/* Ciò di cui hanno bisogno viste e componenti. */
import type { Grafico } from './componenti/grafico.ts';
import type { Conversazione } from './consulente/conversazione.ts';
import type { Avvisi } from './stato/avvisi.ts';
import type { Store } from './stato/store.ts';

export interface App {
  store: Store;
  conversazione: Conversazione;
  avvisi: Avvisi;
  grafico: Grafico;
  ridisegna: () => void;
}
