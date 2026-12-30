/*
 * Voci di costo tipiche, con un importo da cui partire. Gli importi sono ordini di grandezza scelti per l'app,
 * senza una fonte: la pagina lo dice, e chiede di sostituirli con un preventivo.
 */
import type { BusinessType } from '../schema/plan.ts';
import type { Item } from '../schema/sections.ts';

export type StarterSection = 'fixedCosts' | 'staff' | 'investments';
type Starters = {
  [S in StarterSection]: Partial<Record<BusinessType, (Partial<Item<S>> & { name: string })[]>> & {
    common: (Partial<Item<S>> & { name: string })[];
  };
};

export const STARTERS: Starters = {
  staff: {
    common: [
      { name: 'Il mio compenso', grossSalary: 18000, socialCharges: 24 },
      { name: 'Collaboratore a metà tempo', timeShare: 0.5, grossSalary: 22000 },
    ],
  },
  fixedCosts: {
    common: [
      { name: 'Commercialista', amount: 150 },
      { name: 'Pubblicità', amount: 200 },
      { name: 'Telefono e internet', amount: 50 },
      { name: 'Assicurazione', amount: 60, vat: 0 },
    ],
    retail: [
      { name: 'Affitto del locale', amount: 1000 },
      { name: 'Luce, gas e acqua', amount: 300 },
    ],
    services: [
      { name: 'Postazione di lavoro', amount: 180 },
      { name: 'Programmi in abbonamento', amount: 50 },
    ],
    online: [
      { name: 'Piattaforma del negozio online', amount: 60 },
      { name: 'Magazzino', amount: 250 },
    ],
    production: [
      { name: 'Affitto del laboratorio', amount: 800 },
      { name: 'Luce, gas e acqua', amount: 350 },
    ],
    subscription: [
      { name: 'Server e servizi cloud', amount: 150 },
      { name: 'Programmi in abbonamento', amount: 80 },
    ],
  },
  investments: {
    common: [
      { name: 'Pratiche di avvio', amount: 2000 },
      { name: 'Computer e telefono', amount: 1500 },
    ],
    retail: [{ name: 'Arredi e allestimento', amount: 10000 }],
    services: [{ name: 'Sito web', amount: 1200 }],
    online: [{ name: 'Creazione del negozio online', amount: 2500 }],
    production: [{ name: 'Macchinari e attrezzi', amount: 10000 }],
    subscription: [{ name: 'Sviluppo della prima versione', amount: 10000 }],
  },
};
