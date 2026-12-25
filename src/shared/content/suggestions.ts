/* Suggerimenti pronti: comuni a tutti e specifici per tipo di attività. */
import type { BusinessType } from '../schema/plan.ts';
import type { Item } from '../schema/sections.ts';

export type SuggestedSection = 'assets' | 'opportunities' | 'risks';
type Suggestions = {
  [S in SuggestedSection]: Record<
    BusinessType | 'common',
    Pick<Item<S>, 'name' | Extract<keyof Item<S>, 'category'>>[]
  >;
};

export const SUGGESTIONS: Suggestions = {
  assets: {
    common: [
      {
        name: 'Esperienza nel settore',
        category: 'skills',
      },
      {
        name: 'Risparmi da investire',
        category: 'capital',
      },
      {
        name: 'Rete di contatti locale',
        category: 'relationships',
      },
      {
        name: 'Collaboratori o familiari disponibili',
        category: 'people',
      },
      {
        name: 'Dominio, sito o profilo social già seguito',
        category: 'brand',
      },
    ],
    retail: [
      {
        name: 'Locale in una zona di passaggio',
        category: 'tools',
      },
      {
        name: 'Fornitori con condizioni concordate',
        category: 'relationships',
      },
    ],
    services: [
      {
        name: 'Primi clienti già seguiti',
        category: 'relationships',
      },
      {
        name: 'Certificazioni o abilitazioni',
        category: 'skills',
      },
    ],
    online: [
      {
        name: 'Negozio online già impostato',
        category: 'tools',
      },
      {
        name: 'Lista di contatti email',
        category: 'brand',
      },
    ],
    production: [
      {
        name: 'Laboratorio e macchinari',
        category: 'tools',
      },
      {
        name: 'Tecnica o ricetta propria',
        category: 'skills',
      },
    ],
    subscription: [
      {
        name: 'Prototipo funzionante',
        category: 'tools',
      },
      {
        name: 'Dati di utilizzo dei primi utenti',
        category: 'brand',
      },
    ],
    other: [],
  },
  opportunities: {
    common: [
      {
        name: 'Clienti insoddisfatti delle alternative attuali',
      },
      {
        name: 'Bandi o contributi per nuove imprese',
      },
      {
        name: 'Collaborazioni con attività vicine o complementari',
      },
      {
        name: 'Vendere altri prodotti agli stessi clienti',
      },
    ],
    retail: [
      {
        name: 'Consegna a domicilio e asporto',
      },
      {
        name: 'Eventi e stagionalità turistica',
      },
    ],
    services: [
      {
        name: 'Contratti ricorrenti al posto di lavori singoli',
      },
      {
        name: 'Pacchetti a prezzo fisso',
      },
    ],
    online: [
      {
        name: 'Vendita all’estero',
      },
      {
        name: 'Presenza sui marketplace',
      },
    ],
    production: [
      {
        name: 'Personalizzazione su richiesta',
      },
      {
        name: 'Fornitura ad altre aziende',
      },
    ],
    subscription: [
      {
        name: 'Piani annuali pagati in anticipo',
      },
      {
        name: 'Integrazione con strumenti già usati dai clienti',
      },
    ],
    other: [],
  },
  risks: {
    common: [
      {
        name: 'La domanda è più bassa del previsto',
        category: 'market',
      },
      {
        name: 'La cassa finisce prima del pareggio',
        category: 'financial',
      },
      {
        name: 'I costi fissi crescono',
        category: 'financial',
      },
      {
        name: 'Il titolare si ammala o si ferma',
        category: 'people',
      },
      {
        name: 'Permessi e obblighi non considerati',
        category: 'regulatory',
      },
      {
        name: 'Un concorrente abbassa i prezzi',
        category: 'market',
      },
    ],
    retail: [
      {
        name: 'Affitto non rinnovato o aumentato',
        category: 'financial',
      },
      {
        name: 'Calo di passaggio nella zona',
        category: 'market',
      },
    ],
    services: [
      {
        name: 'Un solo cliente pesa troppo sui ricavi',
        category: 'market',
      },
      {
        name: 'Pagamenti in ritardo',
        category: 'financial',
      },
    ],
    online: [
      {
        name: 'Il costo per acquisire clienti sale',
        category: 'market',
      },
      {
        name: 'Resi e spedizioni erodono il margine',
        category: 'operational',
      },
    ],
    production: [
      {
        name: 'Aumento delle materie prime',
        category: 'financial',
      },
      {
        name: 'Fermo di un macchinario',
        category: 'operational',
      },
    ],
    subscription: [
      {
        name: 'Troppe disdette ogni mese',
        category: 'market',
      },
      {
        name: 'Interruzione del servizio o perdita di dati',
        category: 'operational',
      },
    ],
    other: [],
  },
};
