/* Suggerimenti pronti: comuni a tutti e specifici per tipo di attività. */
import type { TipoAttivita } from '../schema/piano.ts';
import type { Voce } from '../schema/sezioni.ts';

export type SezioneSuggerita = 'asset' | 'opp' | 'risk';
type Suggerimenti = {
  [S in SezioneSuggerita]: Record<
    TipoAttivita | 'comuni',
    Pick<Voce<S>, 'n' | Extract<keyof Voce<S>, 'c'>>[]
  >;
};

export const SUGGERIMENTI: Suggerimenti = {
  asset: {
    comuni: [
      {
        n: 'Esperienza nel settore',
        c: 'Competenze',
      },
      {
        n: 'Risparmi da investire',
        c: 'Capitale',
      },
      {
        n: 'Rete di contatti locale',
        c: 'Relazioni e canali',
      },
      {
        n: 'Collaboratori o familiari disponibili',
        c: 'Persone',
      },
      {
        n: 'Dominio, sito o profilo social già seguito',
        c: 'Marchio e dati',
      },
    ],
    negozio: [
      {
        n: 'Locale in una zona di passaggio',
        c: 'Strumenti e tecnologia',
      },
      {
        n: 'Fornitori con condizioni concordate',
        c: 'Relazioni e canali',
      },
    ],
    servizi: [
      {
        n: 'Primi clienti già seguiti',
        c: 'Relazioni e canali',
      },
      {
        n: 'Certificazioni o abilitazioni',
        c: 'Competenze',
      },
    ],
    online: [
      {
        n: 'Negozio online già impostato',
        c: 'Strumenti e tecnologia',
      },
      {
        n: 'Lista di contatti email',
        c: 'Marchio e dati',
      },
    ],
    produzione: [
      {
        n: 'Laboratorio e macchinari',
        c: 'Strumenti e tecnologia',
      },
      {
        n: 'Tecnica o ricetta propria',
        c: 'Competenze',
      },
    ],
    abbonamento: [
      {
        n: 'Prototipo funzionante',
        c: 'Strumenti e tecnologia',
      },
      {
        n: 'Dati di utilizzo dei primi utenti',
        c: 'Marchio e dati',
      },
    ],
    altro: [],
  },
  opp: {
    comuni: [
      {
        n: 'Clienti insoddisfatti delle alternative attuali',
      },
      {
        n: 'Bandi o contributi per nuove imprese',
      },
      {
        n: 'Collaborazioni con attività vicine o complementari',
      },
      {
        n: 'Vendere altri prodotti agli stessi clienti',
      },
    ],
    negozio: [
      {
        n: 'Consegna a domicilio e asporto',
      },
      {
        n: 'Eventi e stagionalità turistica',
      },
    ],
    servizi: [
      {
        n: 'Contratti ricorrenti al posto di lavori singoli',
      },
      {
        n: 'Pacchetti a prezzo fisso',
      },
    ],
    online: [
      {
        n: 'Vendita all’estero',
      },
      {
        n: 'Presenza sui marketplace',
      },
    ],
    produzione: [
      {
        n: 'Personalizzazione su richiesta',
      },
      {
        n: 'Fornitura ad altre aziende',
      },
    ],
    abbonamento: [
      {
        n: 'Piani annuali pagati in anticipo',
      },
      {
        n: 'Integrazione con strumenti già usati dai clienti',
      },
    ],
    altro: [],
  },
  risk: {
    comuni: [
      {
        n: 'La domanda è più bassa del previsto',
        c: 'Mercato',
      },
      {
        n: 'La cassa finisce prima del pareggio',
        c: 'Finanziario',
      },
      {
        n: 'I costi fissi crescono',
        c: 'Finanziario',
      },
      {
        n: 'Il titolare si ammala o si ferma',
        c: 'Persone',
      },
      {
        n: 'Permessi e obblighi non considerati',
        c: 'Normativo',
      },
      {
        n: 'Un concorrente abbassa i prezzi',
        c: 'Mercato',
      },
    ],
    negozio: [
      {
        n: 'Affitto non rinnovato o aumentato',
        c: 'Finanziario',
      },
      {
        n: 'Calo di passaggio nella zona',
        c: 'Mercato',
      },
    ],
    servizi: [
      {
        n: 'Un solo cliente pesa troppo sui ricavi',
        c: 'Mercato',
      },
      {
        n: 'Pagamenti in ritardo',
        c: 'Finanziario',
      },
    ],
    online: [
      {
        n: 'Il costo per acquisire clienti sale',
        c: 'Mercato',
      },
      {
        n: 'Resi e spedizioni erodono il margine',
        c: 'Operativo',
      },
    ],
    produzione: [
      {
        n: 'Aumento delle materie prime',
        c: 'Finanziario',
      },
      {
        n: 'Fermo di un macchinario',
        c: 'Operativo',
      },
    ],
    abbonamento: [
      {
        n: 'Troppe disdette ogni mese',
        c: 'Mercato',
      },
      {
        n: 'Interruzione del servizio o perdita di dati',
        c: 'Operativo',
      },
    ],
    altro: [],
  },
};
