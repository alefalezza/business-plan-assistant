import { formattaDecimale, haTesto, numero } from '../../formati.ts';
import { conNome, type Piano } from '../../schema/piano.ts';
import { quotaDiMercato } from '../quotaDiMercato.ts';
import {
  CONCORRENTI_MINIMI,
  INTERVISTE_MINIME,
  PAGANTI_MINIMI,
  QUOTA_MERCATO_ATTENZIONE,
  QUOTA_MERCATO_CRITICA,
} from '../soglie.ts';
import { type ContestoRegole, nomi, type Regola } from './tipi.ts';

const senzaConfronto = (piano: Piano) => conNome(piano.comp).filter((x) => !x.q.trim());
const mancanzeDellaProva = ({ m }: Piano) =>
  [
    m.stop === null && 'risultato per fermarsi',
    m.costo === null && 'costo',
    !m.entro && 'scadenza',
    !m.sblocca.trim() && 'spesa che sblocca',
  ].filter((x) => x !== false);
const quota = ({ piano, risultati }: ContestoRegole) => quotaDiMercato(piano, risultati)?.percentuale ?? 0;

export const REGOLE_MERCATO: Regola[] = [
  {
    id: 'cliente-tipo',
    passo: 'mercato',
    gravita: 'critico',
    titolo: 'Cliente troppo generico',
    superata: ({ piano }) => haTesto(piano.f.cliente, 30),
    consiglio: 'Indica chi è, dove si trova e cosa usa oggi.',
  },
  {
    id: 'clienti-potenziali',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Numero di clienti potenziali assente',
    superata: ({ piano }) => numero(piano.m.potenziali) > 0,
    consiglio: 'Stimalo dalla tua zona o dal tuo settore, e annota la fonte.',
  },
  {
    id: 'concorrenti-analizzati',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Pochi concorrenti analizzati',
    superata: ({ piano }) => conNome(piano.comp).length >= CONCORRENTI_MINIMI,
    consiglio: 'Indicane almeno due. Anche “fare da sé” è un concorrente.',
  },
  {
    id: 'confronto-concorrenti',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Manca il confronto con un concorrente',
    superata: ({ piano }) => !senzaConfronto(piano).length,
    consiglio: ({ piano }) => `${nomi(senzaConfronto(piano))}. Scrivi perché un cliente sceglierebbe te.`,
  },
  {
    id: 'interviste',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Poche conversazioni con i clienti',
    superata: ({ piano }) => numero(piano.m.interviste) >= INTERVISTE_MINIME,
    consiglio: ({ piano }) =>
      `Ne hai ${numero(piano.m.interviste)}. Arriva almeno a ${INTERVISTE_MINIME} prima di investire.`,
  },
  {
    id: 'clienti-paganti',
    passo: 'mercato',
    gravita: 'critico',
    titolo: 'Nessuno ha ancora pagato',
    superata: ({ piano }) => numero(piano.m.paganti) >= PAGANTI_MINIMI,
    consiglio: 'Cerca un preordine, un acconto o una vendita di prova.',
  },
  {
    id: 'prova-con-soglia',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Prova senza una soglia',
    superata: ({ piano }) => numero(piano.m.soglia) > 0,
    consiglio: 'Prima di provare a vendere, scrivi quale risultato considererai un successo.',
  },
  {
    id: 'prova-riuscita',
    passo: 'mercato',
    gravita: 'critico',
    titolo: 'La prova non ha raggiunto la soglia',
    superata: ({ piano: { m } }) =>
      !(numero(m.soglia) > 0) || m.esito === null || m.esito >= numero(m.soglia),
    consiglio: ({ piano: { m } }) =>
      m.stop !== null && numero(m.esito) <= m.stop
        ? 'Hai raggiunto la soglia per fermarti che avevi fissato: non spendere altro su questa versione dell’idea.'
        : 'Non abbassare la soglia adesso: cambia cliente, offerta o prezzo e riprova.',
  },
  {
    id: 'prova-completa',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Prova della domanda incompleta',
    superata: ({ piano }) => !mancanzeDellaProva(piano).length,
    consiglio: ({ piano }) => `Manca: ${mancanzeDellaProva(piano).join(', ')}.`,
  },
  {
    id: 'soglie-coerenti',
    passo: 'mercato',
    gravita: 'critico',
    titolo: 'Soglie della prova invertite',
    superata: ({ piano: { m } }) => m.stop === null || !(numero(m.soglia) > 0) || m.stop < numero(m.soglia),
    consiglio: 'Il risultato per fermarsi deve essere più basso di quello per proseguire.',
  },
  {
    id: 'prova-scaduta',
    passo: 'mercato',
    gravita: 'attenzione',
    titolo: 'Prova della domanda scaduta',
    superata: ({ piano: { m }, oggi }) => !m.entro || m.entro >= oggi || m.esito !== null,
    consiglio: 'Inserisci il risultato ottenuto, oppure decidi perché serve altro tempo.',
  },
  {
    id: 'quota-di-mercato',
    passo: 'mercato',
    gravita: (c) => (quota(c) > QUOTA_MERCATO_CRITICA ? 'critico' : 'attenzione'),
    titolo: (c) => `Il piano richiede il ${formattaDecimale(quota(c))}% dei clienti potenziali`,
    siApplica: ({ piano, risultati }) => quotaDiMercato(piano, risultati) !== null,
    superata: (c) => quota(c) <= QUOTA_MERCATO_ATTENZIONE,
    consiglio: 'Sopra il 10% serve una prova solida. Riduci i volumi o allarga il mercato.',
  },
];
