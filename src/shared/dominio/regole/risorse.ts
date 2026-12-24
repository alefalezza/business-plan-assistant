/* Regole sui passi Asset, Opportunità e Rischi. */
import { conNome, type Piano, priorita } from '../../schema/piano.ts';
import { CATEGORIE_ASSET } from '../../schema/sezioni.ts';
import { ASSET_MINIMI, OPPORTUNITA_MINIME, PRIORITA_ALTA, RISCHI_MINIMI } from '../soglie.ts';
import { nomi, type Regola } from './tipi.ts';

const TIPI_DA_VALUTARE = ['Mercato', 'Operativo', 'Finanziario', 'Normativo'] as const;

const areeScoperte = (piano: Piano) =>
  CATEGORIE_ASSET.filter((c) => !conNome(piano.asset).some((x) => x.c === c));
const indispensabiliDaOttenere = (piano: Piano) =>
  conNome(piano.asset).filter((x) => x.i === '3' && x.s !== 'Disponibile');
const importantiSenzaProve = (piano: Piano) =>
  conNome(piano.opp).filter((x) => priorita(x) >= PRIORITA_ALTA && x.e === 'Nessuna');
const senzaAzione = (piano: Piano) => conNome(piano.opp).filter((x) => !x.q.trim());
const rischiAlti = (piano: Piano) => conNome(piano.risk).filter((x) => priorita(x) >= PRIORITA_ALTA);
const senzaContromisura = (piano: Piano) => rischiAlti(piano).filter((x) => !x.q.trim());
const senzaSegnale = (piano: Piano) => rischiAlti(piano).filter((x) => !x.a.trim());
const tipiNonValutati = (piano: Piano) =>
  TIPI_DA_VALUTARE.filter((t) => !conNome(piano.risk).some((x) => x.c === t));

export const REGOLE_RISORSE: Regola[] = [
  {
    id: 'asset-elencati',
    passo: 'asset',
    gravita: 'critico',
    titolo: 'Pochi asset elencati',
    superata: ({ piano }) => conNome(piano.asset).length >= ASSET_MINIMI,
    consiglio: 'Indicane almeno tre: competenze, contatti, denaro, strumenti.',
  },
  {
    id: 'aree-coperte',
    passo: 'asset',
    gravita: 'attenzione',
    titolo: 'Aree senza asset',
    superata: ({ piano }) => areeScoperte(piano).length <= 1,
    consiglio: ({ piano }) => `Non hai indicato nulla per: ${areeScoperte(piano).join(', ').toLowerCase()}.`,
  },
  {
    id: 'asset-indispensabili',
    passo: 'asset',
    gravita: 'attenzione',
    titolo: 'Asset indispensabili ancora da ottenere',
    superata: ({ piano }) => !indispensabiliDaOttenere(piano).length,
    consiglio: ({ piano }) => `${nomi(indispensabiliDaOttenere(piano))}. Stabilisci costo e data.`,
  },
  {
    id: 'opportunita-elencate',
    passo: 'opportunita',
    gravita: 'attenzione',
    titolo: 'Poche opportunità',
    superata: ({ piano }) => conNome(piano.opp).length >= OPPORTUNITA_MINIME,
    consiglio: 'Elencane almeno due per poter scegliere la priorità.',
  },
  {
    id: 'opportunita-con-prove',
    passo: 'opportunita',
    gravita: 'attenzione',
    titolo: 'Opportunità senza prove',
    superata: ({ piano }) => conNome(piano.opp).some((x) => x.e !== 'Nessuna'),
    consiglio: 'Cerca almeno un indizio per la più importante.',
  },
  {
    id: 'opportunita-importanti-con-prove',
    passo: 'opportunita',
    gravita: 'attenzione',
    titolo: 'Opportunità importante senza prove',
    superata: ({ piano }) => !importantiSenzaProve(piano).length,
    consiglio: ({ piano }) => nomi(importantiSenzaProve(piano)),
  },
  {
    id: 'opportunita-con-azione',
    passo: 'opportunita',
    gravita: 'attenzione',
    titolo: 'Opportunità senza un’azione',
    superata: ({ piano }) => !senzaAzione(piano).length,
    consiglio: ({ piano }) => `${nomi(senzaAzione(piano))}. Scrivi come la cogli.`,
  },
  {
    id: 'rischi-elencati',
    passo: 'rischi',
    gravita: 'critico',
    titolo: 'Pochi rischi elencati',
    superata: ({ piano }) => conNome(piano.risk).length >= RISCHI_MINIMI,
    consiglio: 'Un piano con meno di tre rischi è incompleto.',
  },
  {
    id: 'rischi-alti-con-contromisura',
    passo: 'rischi',
    gravita: 'critico',
    titolo: 'Rischio alto senza contromisura',
    superata: ({ piano }) => !senzaContromisura(piano).length,
    consiglio: ({ piano }) => nomi(senzaContromisura(piano)),
  },
  {
    id: 'tipi-di-rischio',
    passo: 'rischi',
    gravita: 'attenzione',
    titolo: 'Tipi di rischio non valutati',
    superata: ({ piano }) => !tipiNonValutati(piano).length,
    consiglio: ({ piano }) => `Controlla anche: ${tipiNonValutati(piano).join(', ').toLowerCase()}.`,
  },
  {
    id: 'rischi-alti-con-segnale',
    passo: 'rischi',
    gravita: 'attenzione',
    titolo: 'Rischio alto senza segnale d’allarme',
    superata: ({ piano }) => !senzaSegnale(piano).length,
    consiglio: ({ piano }) => `${nomi(senzaSegnale(piano))}. Scrivi quale numero o fatto ti avvisa in tempo.`,
  },
];
