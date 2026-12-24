import { conSegno } from '../../formati.ts';
import { imprevistiFatali, meseOltrePerdita, valutaUscita } from '../uscita.ts';
import type { ContestoRegole, Regola } from './tipi.ts';

const oltreNelBase = ({ piano, risultati }: ContestoRegole) => meseOltrePerdita(piano, risultati, 'base');

export const REGOLE_SCENARI: Regola[] = [
  {
    id: 'un-solo-imprevisto',
    passo: 'scenari',
    gravita: 'critico',
    titolo: 'Basta un solo imprevisto a finire la cassa',
    siApplica: ({ risultati }) => risultati.calcolabili,
    superata: ({ risultati }) => !imprevistiFatali(risultati).length,
    consiglio: ({ risultati }) => {
      const elenco = imprevistiFatali(risultati).map(
        ({ leva, valore, meseSottoZero }) =>
          `${leva.nome} (${conSegno(valore)}${leva.unita}): cassa sotto zero al mese ${meseSottoZero}`,
      );
      return `${elenco.join('. ')}. Aumenta la riserva o riduci il rischio.`;
    },
  },
  {
    id: 'soglia-per-fermarsi',
    passo: 'scenari',
    gravita: 'critico',
    titolo: 'Manca una soglia utile per fermarsi',
    siApplica: ({ risultati }) => risultati.calcolabili,
    superata: ({ piano, risultati }) => valutaUscita(piano, risultati).superata,
    consiglio: ({ piano, risultati }) => valutaUscita(piano, risultati).testo,
  },
  {
    id: 'perdita-nel-caso-base',
    passo: 'scenari',
    gravita: 'critico',
    titolo: 'Anche nel caso base superi la perdita massima',
    superata: (c) => !oltreNelBase(c),
    consiglio: (c) =>
      `Succede al mese ${oltreNelBase(c)}. Riduci investimenti, prestito o spese iniziali, oppure rivedi il limite.`,
  },
];
