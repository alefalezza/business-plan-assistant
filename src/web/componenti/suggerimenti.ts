/* Voci pronte da aggiungere, scelte in base al tipo di attività. */
import { html, nothing } from 'lit-html';
import { type SezioneSuggerita, SUGGERIMENTI } from '../../shared/contenuti/suggerimenti.ts';
import { TIPI_ATTIVITA, vociDi } from '../../shared/schema/piano.ts';
import { leggiVoce } from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';

export const suggerimenti = ({ store, avvisi }: App, sezione: SezioneSuggerita) => {
  const { piano } = store;
  const presenti = new Set(vociDi(piano, sezione).map((v) => v.n));
  const proposti = [...SUGGERIMENTI[sezione][piano.tipo], ...SUGGERIMENTI[sezione].comuni].filter(
    (s) => !presenti.has(s.n),
  );
  if (!proposti.length) return nothing;
  const aggiungi = (suggerimento: { n: string }) => {
    store.modifica(piano, () => vociDi(piano, sezione).push(leggiVoce(sezione, suggerimento)));
    avvisi.mostra('Aggiunto. Apri la voce per completare i dettagli.');
  };
  return html`<h3>Suggerimenti per ${TIPI_ATTIVITA[piano.tipo].toLowerCase()}</h3>
    <p class="lead" style="margin:0">Aggiungi solo ciò che vale per te, poi completa i dettagli.</p>
    <div class="chips">
      ${proposti.map((s) => html`<button class="btn" @click=${() => aggiungi(s)}>+ ${s.n}</button>`)}
    </div>`;
};
