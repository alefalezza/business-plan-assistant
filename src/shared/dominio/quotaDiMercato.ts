import { numero } from '../formati.ts';
import type { Piano } from '../schema/piano.ts';
import type { Risultati } from './analisi.ts';

/** Clienti attivi richiesti dal mese migliore e loro quota (%) sui potenziali, oppure null se mancano i dati. */
export const quotaDiMercato = ({ m }: Piano, { calcolabili, base }: Risultati) => {
  const potenziali = numero(m.potenziali);
  const frequenza = numero(m.freq);
  if (!calcolabili || !potenziali || !frequenza) return null;
  const clienti = base.piccoUnita / frequenza;
  return { clienti, percentuale: (clienti / potenziali) * 100 };
};
