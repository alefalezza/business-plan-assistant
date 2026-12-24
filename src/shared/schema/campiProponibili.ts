/* Campi del piano, fuori dagli elenchi, che il consulente può proporre di cambiare. */
import { etichettaLeva, LEVE, SCENARI_VARIATI } from '../dominio/leve.ts';

export interface CampoProponibile {
  etichetta: string;
  tipo: 'testo' | 'numero';
}
const testo = (etichetta: string): CampoProponibile => ({ etichetta, tipo: 'testo' });
const cifra = (etichetta: string): CampoProponibile => ({ etichetta, tipo: 'numero' });

export const CAMPI_PROPONIBILI: Readonly<Record<string, CampoProponibile>> = {
  'f.idea': testo('L’idea in una frase'),
  'f.problema': testo('Problema'),
  'f.soluzione': testo('Soluzione'),
  'f.differenza': testo('Perché te'),
  'f.ricavo': testo('Come guadagni'),
  'f.cliente': testo('Cliente tipo'),
  'f.richiesta': testo('La richiesta in una frase'),
  'm.prova': testo('Prova economica della domanda'),
  'm.soglia': cifra('Risultato per proseguire'),
  'm.stop': cifra('Risultato per fermarsi'),
  'm.costo': cifra('Costo della prova (€)'),
  'm.sblocca': testo('Spesa che la prova sblocca'),
  'm.prove': testo('Cosa hai imparato'),
  'm.potenziali': cifra('Clienti potenziali'),
  'm.freq': cifra('Acquisti al mese per cliente'),
  'm.prezzoConc': cifra('Prezzo tipico dei concorrenti (€)'),
  'eco.open': cifra('Mese in cui inizi a vendere'),
  'eco.cap': cifra('Capitale proprio (€)'),
  'eco.fin': cifra('Finanziamento (€)'),
  'eco.gcli': cifra('Giorni per incassare'),
  'eco.gfor': cifra('Giorni per pagare i fornitori'),
  'eco.comm': cifra('Commissioni sulle vendite (%)'),
  'eco.scorta': cifra('Scorta iniziale (€)'),
  'eco.ivaScorta': cifra('IVA sulla scorta (%)'),
  'sc.piano': testo('Cosa fai se si avvicina il worst case'),
  ...Object.fromEntries(
    SCENARI_VARIATI.flatMap((scenario) =>
      LEVE.map((leva) => [
        `sc.${scenario}.${leva.chiave}`,
        cifra(`${scenario === 'worst' ? 'Worst' : 'Best'} case, ${etichettaLeva(leva).toLowerCase()}`),
      ]),
    ),
  ),
};

export const campoProponibile = (percorso: string): CampoProponibile | undefined =>
  Object.hasOwn(CAMPI_PROPONIBILI, percorso) ? CAMPI_PROPONIBILI[percorso] : undefined;
