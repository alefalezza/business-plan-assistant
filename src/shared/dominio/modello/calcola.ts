/*
 * Modello economico a 36 mesi. Funzione pura, usata dal browser e dai test.
 * Segue il foglio "modello-economico-business-plan.xlsx" (scheda "Regole di calcolo").
 * Importi in euro senza IVA: con il regime "no" i costi si intendono IVA inclusa. Percentuali scritte come numeri (10 = 10%).
 */
import { numero } from '../../formati.ts';
import type { Variazioni } from '../leve.ts';
import { creaContesto } from './contesto.ts';
import { variazioniAperto } from './dilazioni.ts';
import { gestioneDelMese } from './gestione.ts';
import { calendarioImposte, impostePerAnno } from './imposte.ts';
import { liquidazioneIva } from './iva.ts';
import { pianoDelPrestito } from './prestito.ts';
import { MESI_ANNO, mesiDellAnno, somma, TUTTI_GLI_ANNI, TUTTI_I_MESI } from './tempo.ts';
import type { Anno, ContoEconomico, DatiEconomici, EsitoScenario, Mese } from './tipi.ts';

const VOCI_ANNUALI = [
  'unita',
  'ricavi',
  'costiVariabili',
  'commissioni',
  'personale',
  'speseFisse',
  'margineOperativo',
  'ammortamenti',
  'interessiPrestito',
  'oneriFinanziari',
  'utileLordo',
  'imposte',
  'utileNetto',
  'rimborsoPrestito',
  'ivaVersata',
  'impostePagate',
] as const satisfies readonly (keyof ContoEconomico)[];

/** Valore di una serie mensile, che ha sempre un elemento per ogni mese del piano. */
const al = <T>(serie: readonly T[], indice: number) => serie[indice] as T;

const calcolaMesi = (eco: DatiEconomici, variazioni: Variazioni): Mese[] => {
  const contesto = creaContesto(eco, variazioni);
  const gestione = TUTTI_I_MESI.map((mese) => gestioneDelMese(contesto, mese));
  const prestito = pianoDelPrestito(eco);
  const iva = liquidazioneIva(
    contesto,
    gestione.map((g) => g.vendite.iva - g.variabili.iva - g.fisse.iva - g.investimenti.iva),
  );
  const nuoviCrediti = variazioniAperto(
    gestione.map((g) => g.vendite.importo + g.vendite.iva),
    numero(eco.gcli) + numero(variazioni.gg),
  );
  const nuoviDebiti = variazioniAperto(
    gestione.map((g) => g.variabili.importo + g.variabili.iva),
    numero(eco.gfor),
  );
  const risultati = gestione.map((g, i) => {
    const oneriFinanziari = al(prestito, i).interessi + al(iva, i).interessi;
    return {
      margineOperativo: g.margineOperativo,
      ammortamenti: g.ammortamenti,
      oneriFinanziari,
      utileLordo: g.margineOperativo - g.ammortamenti - oneriFinanziari,
    };
  });
  const imposteAnnue = impostePerAnno(eco, risultati);
  const impostePagate = calendarioImposte(eco, imposteAnnue);

  const capitale = numero(eco.cap);
  let cassa = capitale + numero(eco.fin);
  return gestione.map((g, i) => {
    const { interessi, rimborso, debitoResiduo } = al(prestito, i);
    const { versata, posizione } = al(iva, i);
    const imposte = g.mese % MESI_ANNO === 0 ? al(imposteAnnue, g.mese / MESI_ANNO - 1) : 0;
    const flussoIva = g.vendite.iva - g.variabili.iva - g.fisse.iva - g.investimenti.iva - versata;
    cassa +=
      g.margineOperativo +
      flussoIva -
      al(nuoviCrediti, i) +
      al(nuoviDebiti, i) -
      al(impostePagate, i) -
      g.investimenti.importo -
      interessi -
      rimborso;
    return {
      ...al(risultati, i),
      mese: g.mese,
      unita: g.unita,
      ricavi: g.vendite.importo,
      costiVariabili: g.variabili.importo,
      commissioni: g.commissioni,
      personale: g.personale,
      speseFisse: g.fisse.importo,
      interessiPrestito: interessi,
      imposte,
      utileNetto: al(risultati, i).utileLordo - imposte,
      rimborsoPrestito: rimborso,
      ivaVersata: versata,
      impostePagate: al(impostePagate, i),
      investimenti: g.investimenti.importo,
      posizioneIva: posizione,
      oreNecessarie: g.oreNecessarie,
      oreDisponibili: g.oreDisponibili,
      debitoResiduo,
      cassa,
      perdita: capitale + debitoResiduo + Math.max(0, posizione) - cassa,
    };
  });
};

const riassumiAnno = (mesi: readonly Mese[]): Anno => {
  const totali = Object.fromEntries(
    VOCI_ANNUALI.map((voce) => [voce, somma(mesi, (m) => m[voce])]),
  ) as unknown as ContoEconomico;
  const { ricavi, costiVariabili, commissioni, personale, speseFisse, ammortamenti, oneriFinanziari } =
    totali;
  const margine = ricavi ? (ricavi - costiVariabili - commissioni) / ricavi : 0;
  return {
    ...totali,
    ricaviPareggio: margine > 0 ? (personale + speseFisse + ammortamenti + oneriFinanziari) / margine : null,
    cassa: mesi.at(-1)?.cassa ?? 0,
  };
};

const primoAnnoInUtile = (anni: readonly Anno[]) => {
  const ultimoInPerdita = anni.findLastIndex((a) => !(a.utileNetto > 0));
  return ultimoInPerdita === anni.length - 1 ? null : ultimoInPerdita + 2;
};

export const calcola = (eco: DatiEconomici, variazioni: Variazioni = {}): EsitoScenario => {
  const mesi = calcolaMesi(eco, variazioni);
  const anni = TUTTI_GLI_ANNI.map((anno) => riassumiAnno(mesiDellAnno(mesi, anno)));
  const peggiore = mesi.reduce((a, b) => (b.cassa < a.cassa ? b : a));
  return {
    mesi,
    anni,
    cassaIniziale: numero(eco.cap) + numero(eco.fin),
    cassaMinima: peggiore.cassa,
    meseCassaMinima: peggiore.mese,
    meseSottoZero: mesi.find((m) => m.cassa < 0)?.mese ?? null,
    capitaleMancante: Math.max(0, -peggiore.cassa),
    primoAnnoInUtile: primoAnnoInUtile(anni),
    creditoIvaMassimo: Math.max(0, ...mesi.map((m) => -m.posizioneIva)),
    cassaFinale: al(mesi, mesi.length - 1).cassa,
    perditaMassima: Math.max(0, ...mesi.map((m) => m.perdita)),
    piccoUnita: Math.max(...mesi.map((m) => m.unita)),
  };
};
