/* Regole sui passi Decisioni e Validazione. */
import { conNome, type Piano } from '../../schema/piano.ts';
import { daVerificare } from '../daVerificare.ts';
import { IPOTESI_MINIME } from '../soglie.ts';
import type { ChiaveVerifica } from '../verifiche.ts';
import { type ContestoRegole, nomi, type Regola } from './tipi.ts';

const ipotesi = (piano: Piano) => conNome(piano.hyp);
const ipotesiAperte = (piano: Piano) =>
  ipotesi(piano).filter((x) => x.s === 'Da verificare' || x.s === 'In corso');

const daPrendere = (piano: Piano) => conNome(piano.dec).filter((x) => x.s !== 'Presa');
const senzaMotivo = (piano: Piano) => conNome(piano.dec).filter((x) => x.s === 'Presa' && !x.q.trim());
const decisiveIncomplete = (piano: Piano) =>
  ipotesiAperte(piano).filter(
    (x) => x.i === '3' && !(x.x.trim() && x.co !== null && x.da && (x.sb.trim() || x.se !== null)),
  );
const scadute = ({ piano, oggi }: ContestoRegole) => ipotesiAperte(piano).filter((x) => x.da && x.da < oggi);
const decisiveNonConfermate = (piano: Piano) =>
  ipotesi(piano).filter((x) => x.i === '3' && x.s !== 'Confermata');
const smentite = (piano: Piano) => ipotesi(piano).filter((x) => x.s === 'Smentita');
const senzaFonte = (piano: Piano) =>
  ipotesi(piano).filter((x) => (x.e !== 'Ipotesi' || x.s === 'Confermata') && !x.f.trim());
const fattiNonConfermati = (piano: Piano) =>
  ipotesi(piano).filter((x) => x.e === 'Fatto' && x.s !== 'Confermata');

export const REGOLE_DECISIONI: Regola[] = [
  {
    id: 'decisioni-registrate',
    passo: 'decisioni',
    gravita: 'attenzione',
    titolo: 'Nessuna decisione registrata',
    superata: ({ piano }) => conNome(piano.dec).length > 0,
    consiglio: 'Annota le scelte importanti e il motivo: ti serviranno quando le cose cambiano.',
  },
  {
    id: 'decisioni-aperte',
    passo: 'decisioni',
    gravita: 'attenzione',
    titolo: 'Decisioni ancora aperte',
    superata: ({ piano }) => !daPrendere(piano).length,
    consiglio: ({ piano }) => nomi(daPrendere(piano)),
  },
  {
    id: 'decisioni-motivate',
    passo: 'decisioni',
    gravita: 'attenzione',
    titolo: 'Decisione senza motivo',
    superata: ({ piano }) => !senzaMotivo(piano).length,
    consiglio: ({ piano }) => nomi(senzaMotivo(piano)),
  },
];

export const REGOLE_IPOTESI: Regola[] = [
  {
    id: 'ipotesi-scritte',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Poche ipotesi scritte',
    superata: ({ piano }) => ipotesi(piano).length >= IPOTESI_MINIME,
    consiglio: 'Elenca almeno tre cose che devono essere vere perché il piano funzioni.',
  },
  {
    id: 'ipotesi-con-prova',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Ipotesi senza prova o senza soglia',
    superata: ({ piano }) => ipotesi(piano).every((x) => x.q.trim() && x.k.trim()),
    consiglio: 'Per ognuna scrivi come la verifichi e il risultato atteso.',
  },
  {
    id: 'prove-decisive-complete',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Prove decisive incomplete',
    superata: ({ piano }) => !decisiveIncomplete(piano).length,
    consiglio: ({ piano }) =>
      `${nomi(decisiveIncomplete(piano))}. Servono risultato per fermarsi, costo, scadenza e spesa che la prova sblocca.`,
  },
  {
    id: 'prove-scadute',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Prove scadute',
    superata: (c) => !scadute(c).length,
    consiglio: (c) => `${nomi(scadute(c))}. Chiudile o riprogrammale.`,
  },
  {
    id: 'decisive-confermate',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Ipotesi decisive non confermate',
    superata: ({ piano }) => ipotesi(piano).length > 0 && !decisiveNonConfermate(piano).length,
    consiglio: ({ piano }) => nomi(decisiveNonConfermate(piano)) || 'Segna quali sono decisive.',
  },
  {
    id: 'ipotesi-smentite',
    passo: 'validazione',
    gravita: 'critico',
    titolo: 'Ipotesi smentita',
    superata: ({ piano }) => !smentite(piano).length,
    consiglio: ({ piano }) => {
      const elenco = smentite(piano).map(
        (x) => x.n + (x.sb.trim() ? ` (non spendere per: ${x.sb.trim()})` : ''),
      );
      return `${elenco.join(', ')}. Aggiorna il piano di conseguenza.`;
    },
  },
  {
    id: 'fonti',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Fatti o stime senza fonte',
    superata: ({ piano }) => !senzaFonte(piano).length,
    consiglio: ({ piano }) => `${nomi(senzaFonte(piano))}. Senza una fonte resta un’ipotesi.`,
  },
  {
    id: 'fatti-confermati',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Fatti non ancora confermati',
    superata: ({ piano }) => !fattiNonConfermati(piano).length,
    consiglio: ({ piano }) =>
      `${nomi(fattiNonConfermati(piano))}. È un fatto solo se la verifica l’ha confermato.`,
  },
  {
    id: 'proposte-ia-verificate',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Proposte dell’IA da verificare',
    superata: ({ piano }) => !daVerificare(piano).length,
    consiglio: ({ piano }) =>
      `Sono ${daVerificare(piano).length}. Restano ipotesi finché non controlli la fonte o il calcolo.`,
  },
];

const verificaDi = ({ verifiche }: ContestoRegole, chiave: ChiaveVerifica) =>
  verifiche.find((v) => v.chiave === chiave);
const proseguiSenzaSuperare = (chiave: ChiaveVerifica, passo: Regola['passo']): Regola => ({
  id: `prosegui-senza-${chiave}`,
  passo,
  gravita: 'critico',
  titolo: 'Prosegui con una verifica non superata',
  superata: (c) =>
    c.piano.ver[chiave].d !== 'Proseguo' ||
    !!verificaDi(c, chiave)?.superata ||
    !!c.piano.ver[chiave].q.trim(),
  consiglio: (c) => `${verificaDi(c, chiave)?.titolo} Scrivi perché vai avanti lo stesso.`,
});

export const REGOLE_VERIFICHE: Regola[] = [
  proseguiSenzaSuperare('domanda', 'mercato'),
  proseguiSenzaSuperare('conti', 'scenari'),
  proseguiSenzaSuperare('critiche', 'validazione'),
  {
    id: 'critiche-superate',
    passo: 'validazione',
    gravita: 'attenzione',
    titolo: 'Il piano non ha ancora superato le critiche',
    superata: (c) => !!verificaDi(c, 'critiche')?.superata,
    consiglio: (c) =>
      (verificaDi(c, 'critiche')?.criteri ?? [])
        .filter((x) => !x.superato)
        .map((x) => x.testo)
        .join(' '),
  },
];
