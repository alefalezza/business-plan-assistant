/* Azioni sul piano usate da più viste. */
import type { Item } from '../shared/schema/sections.ts';
import type { App } from './app.ts';

const markConfirmed = ({ store, toasts }: App, mark: (unconfirmed: boolean) => void) => {
  const { plan } = store;
  store.update(plan, () => mark(false));
  toasts.show('Segnata come verificata.', () => store.update(plan, () => mark(true)));
};

export const confirmItem = (app: App, item: Item) =>
  markConfirmed(app, (unconfirmed) => {
    if (unconfirmed) item.ai = true;
    else delete item.ai;
  });

export const confirmField = (app: App, path: string) => {
  const { plan } = app.store;
  markConfirmed(app, (unconfirmed) => {
    if (unconfirmed) plan.aiFields[path] = true;
    else delete plan.aiFields[path];
  });
};
