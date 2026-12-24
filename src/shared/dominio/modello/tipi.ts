import type { Economia } from '../../schema/piano.ts';
import type { SezioneEconomica, Voce } from '../../schema/sezioni.ts';

type Righe<S extends SezioneEconomica> = readonly Partial<Voce<S>>[];
/** Dati del piano economico: ogni valore assente vale zero o il suo predefinito. */
export type DatiEconomici = Partial<Omit<Economia, SezioneEconomica>> & {
  linee: Righe<'linee'>;
  fissi: Righe<'fissi'>;
  pers: Righe<'pers'>;
  inv: Righe<'inv'>;
  mob?: Righe<'mob'>;
};

export interface VoceMakeOrBuy extends Partial<Voce<'mob'>> {}

/** Importi del conto economico, in euro senza IVA. Si sommano per anno. */
export interface ContoEconomico {
  unita: number;
  ricavi: number;
  costiVariabili: number;
  commissioni: number;
  personale: number;
  speseFisse: number;
  margineOperativo: number;
  ammortamenti: number;
  interessiPrestito: number;
  /** Interessi del prestito e dell'IVA trimestrale. */
  oneriFinanziari: number;
  utileLordo: number;
  /** Imposte di competenza, registrate all'ultimo mese dell'anno. */
  imposte: number;
  utileNetto: number;
  rimborsoPrestito: number;
  ivaVersata: number;
  impostePagate: number;
}

export interface Mese extends ContoEconomico {
  mese: number;
  /** Beni acquistati e scorta iniziale. */
  investimenti: number;
  /** Positiva se devi versare, negativa se sei a credito. */
  posizioneIva: number;
  oreNecessarie: number;
  oreDisponibili: number;
  debitoResiduo: number;
  cassa: number;
  /** Se ti fermi qui: capitale versato, debito residuo e IVA da versare, meno la cassa rimasta. */
  perdita: number;
}

export interface Anno extends ContoEconomico {
  /** Null se il margine non copre mai i costi. */
  ricaviPareggio: number | null;
  /** Cassa a fine anno. */
  cassa: number;
}

export interface EsitoScenario {
  mesi: Mese[];
  anni: Anno[];
  cassaIniziale: number;
  cassaMinima: number;
  meseCassaMinima: number;
  /** Primo mese con la cassa sotto zero. */
  meseSottoZero: number | null;
  capitaleMancante: number;
  /** Primo anno da cui il risultato resta positivo. */
  primoAnnoInUtile: number | null;
  /** Il più alto nei 36 mesi. */
  creditoIvaMassimo: number;
  cassaFinale: number;
  /** La più alta nei 36 mesi. */
  perditaMassima: number;
  /** Unità vendute nel mese migliore. */
  piccoUnita: number;
}
