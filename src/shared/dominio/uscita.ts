/* Limiti decisi dalla persona: perdita massima, imprevisti fatali e soglia di cassa per fermarsi. */
import { euro, haTesto } from '../formati.ts';
import type { Piano } from '../schema/piano.ts';
import type { Risultati } from './analisi.ts';
import type { ChiaveScenario } from './leve.ts';

const TOLLERANZA = 0.5;

/** Primo mese dello scenario in cui si supera la perdita massima, oppure null. */
export const meseOltrePerdita = (piano: Piano, risultati: Risultati, scenario: ChiaveScenario) => {
  const massima = piano.ob.perdita;
  if (!risultati.calcolabili || massima === null) return null;
  return risultati[scenario].mesi.find((m) => m.perdita > massima + TOLLERANZA)?.mese ?? null;
};

/** Imprevisti del worst case che, da soli, portano la cassa sotto zero. */
export const imprevistiFatali = (risultati: Risultati) =>
  risultati.calcolabili && risultati.base.cassaMinima >= 0
    ? risultati.imprevisti.filter((x) => x.cassaMinima < 0)
    : [];

/** Che cosa non va nella soglia per fermarsi, oppure null se è a posto. */
const problemaDellaSoglia = (piano: Piano, risultati: Risultati, limite: number | null) => {
  const soglia = piano.sc.fermo;
  if (soglia === null)
    return 'Se va male tutto insieme il piano non regge: scrivi sotto quale cassa ti fermi.';
  if (soglia < 0) return 'La soglia per fermarti deve essere almeno zero.';
  const meseDiScatto = (scenario: ChiaveScenario) =>
    risultati[scenario].mesi.find((m) => m.cassa < soglia)?.mese ?? null;
  const nelBase = meseDiScatto('base');
  const nelWorst = meseDiScatto('worst');
  if (nelBase)
    return `La soglia di ${euro(soglia)} scatta anche nel caso base, al mese ${nelBase}: abbassala.`;
  if (limite && (!nelWorst || nelWorst > limite)) {
    const scatto = nelWorst ? `scatta al mese ${nelWorst}` : 'non scatta';
    return `La soglia di ${euro(soglia)} ${scatto}, ma superi la perdita massima già al mese ${limite}: alzala.`;
  }
  if (!haTesto(piano.sc.piano, 30))
    return `La soglia di ${euro(soglia)} scatta in tempo, al mese ${nelWorst}. Scrivi cosa fai quando la raggiungi.`;
  return null;
};

/**
 * Soglia per fermarsi. Nel worst case peggiora tutto insieme: non si chiede che la cassa basti,
 * ma che una soglia scritta prima scatti in tempo e non scatti per errore nel caso base.
 */
export const valutaUscita = (piano: Piano, risultati: Risultati): { superata: boolean; testo: string } => {
  if (!risultati.calcolabili) return { superata: false, testo: 'Soglia per fermarsi ancora da valutare.' };
  const limite = meseOltrePerdita(piano, risultati, 'worst');
  if (risultati.worst.cassaMinima >= 0 && !limite)
    return {
      superata: true,
      testo: 'Anche se va male tutto insieme, la cassa basta e resti entro la perdita massima.',
    };
  const problema = problemaDellaSoglia(piano, risultati, limite);
  if (problema) return { superata: false, testo: problema };
  const soglia = piano.sc.fermo as number;
  const mese = risultati.worst.mesi.find((m) => m.cassa < soglia)?.mese ?? null;
  return {
    superata: true,
    testo: `Se va male tutto insieme, la soglia di ${euro(soglia)} ti ferma in tempo, al mese ${mese}.`,
  };
};
