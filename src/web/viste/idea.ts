import { html } from 'lit-html';
import { OPZIONI_VENDITA, TIPI_ATTIVITA } from '../../shared/schema/piano.ts';
import type { App } from '../app.ts';
import { campiDelPiano } from '../componenti/campi.ts';
import { intestazione } from '../componenti/comuni.ts';

const OPZIONI_ATTIVITA = Object.entries(TIPI_ATTIVITA).map(([valore, etichetta]) => ({ valore, etichetta }));

export const vistaIdea = (app: App) => {
  const { testo, area, numero, scelta } = campiDelPiano(app);
  return html`${intestazione(app, 'Qual è l’idea?', 'Scrivi come lo spiegheresti a un cliente. Le frasi vaghe finiscono tra i punti da rivedere.')}
    <div class="g2">
      ${testo('f.nome', 'Nome del progetto')}
      ${scelta('tipo', 'Tipo di attività', OPZIONI_ATTIVITA)}
      ${scelta('f.vende', 'Che cosa vendi', OPZIONI_VENDITA, 'full')}
      ${area('f.idea', 'L’idea in una frase', 'Cosa offri, a chi e dove.')}
      ${area('f.problema', 'Problema', 'Quale difficoltà concreta ha oggi il cliente?')}
      ${area('f.soluzione', 'Soluzione', 'Cosa riceve e perché risolve il problema?')}
      ${area('f.differenza', 'Perché te', 'Cosa fai meglio delle alternative e perché è difficile da copiare?')}
      ${area('f.ricavo', 'Come guadagni', 'Chi paga, per cosa e con quale frequenza?')}
    </div>
    <h3>I tuoi obiettivi e limiti</h3>
    <div class="g2">
      ${numero('ob.reddito', 'Reddito mensile che vuoi (€)', 'Netto, quando l’attività è a regime.')}
      ${numero('ob.ore', 'Ore a settimana che puoi dedicare')}
      ${numero('ob.perdita', 'Perdita massima che accetti (€)', 'La somma che puoi perdere senza metterti in difficoltà. L’app la confronta con il worst case.', 'full')}
    </div>`;
};
