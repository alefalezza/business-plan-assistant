import { haTesto } from '../../formati.ts';
import type { Regola } from './tipi.ts';

export const REGOLE_IDEA: Regola[] = [
  {
    id: 'idea-descritta',
    passo: 'idea',
    gravita: 'critico',
    titolo: 'Idea non descritta',
    superata: ({ piano }) => haTesto(piano.f.idea),
    consiglio: 'Spiegala in una frase: cosa offri, a chi, dove.',
  },
  {
    id: 'problema-chiaro',
    passo: 'idea',
    gravita: 'critico',
    titolo: 'Problema poco chiaro',
    superata: ({ piano }) => haTesto(piano.f.problema, 30),
    consiglio: 'Descrivi una situazione concreta che il cliente vive oggi.',
  },
  {
    id: 'soluzione-precisa',
    passo: 'idea',
    gravita: 'attenzione',
    titolo: 'Soluzione da precisare',
    superata: ({ piano }) => haTesto(piano.f.soluzione, 30),
    consiglio: 'Scrivi cosa riceve il cliente e come risolve il problema.',
  },
  {
    id: 'differenza',
    passo: 'idea',
    gravita: 'attenzione',
    titolo: 'Manca il motivo per scegliere te',
    superata: ({ piano }) => haTesto(piano.f.differenza, 30),
    consiglio: 'Indica una differenza che un concorrente non può copiare subito.',
  },
  {
    id: 'modello-di-ricavo',
    passo: 'idea',
    gravita: 'attenzione',
    titolo: 'Modello di ricavo assente',
    superata: ({ piano }) => haTesto(piano.f.ricavo),
    consiglio: 'Scrivi chi paga, per cosa e quando.',
  },
  {
    id: 'tipo-di-offerta',
    passo: 'idea',
    gravita: 'attenzione',
    titolo: 'Prodotto, servizio o mix?',
    superata: ({ piano }) => piano.f.vende !== '',
    consiglio: 'Indica che cosa vendi: cambiano costi e ore di lavoro.',
  },
  {
    id: 'perdita-massima',
    passo: 'idea',
    gravita: 'critico',
    titolo: 'Perdita massima non indicata',
    superata: ({ piano }) => piano.ob.perdita !== null,
    consiglio: 'Decidi ora, a mente fredda, quanto puoi perdere senza metterti in difficoltà.',
  },
  {
    id: 'obiettivi-personali',
    passo: 'idea',
    gravita: 'attenzione',
    titolo: 'Obiettivi personali da completare',
    superata: ({ piano }) => piano.ob.reddito !== null && piano.ob.ore !== null,
    consiglio: 'Indica il reddito che vuoi e le ore che hai: il piano deve servire a te.',
  },
];
