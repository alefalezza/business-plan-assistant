/* Azioni sul piano usate da più viste. */
import type { Voce } from '../shared/schema/sezioni.ts';
import type { App } from './app.ts';

const segnaVerificata = ({ store, avvisi }: App, segna: (daVerificare: boolean) => void) => {
  const { piano } = store;
  store.modifica(piano, () => segna(false));
  avvisi.mostra('Segnata come verificata.', () => store.modifica(piano, () => segna(true)));
};

export const verificaVoce = (app: App, voce: Voce) =>
  segnaVerificata(app, (daVerificare) => {
    if (daVerificare) voce.ia = true;
    else delete voce.ia;
  });

export const verificaCampo = (app: App, percorso: string) => {
  const { piano } = app.store;
  segnaVerificata(app, (daVerificare) => {
    if (daVerificare) piano.ia[percorso] = true;
    else delete piano.ia[percorso];
  });
};
