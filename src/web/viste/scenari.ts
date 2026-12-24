import { html } from 'lit-html';
import { etichettaLeva, LEVE, SCENARI, SCENARI_VARIATI } from '../../shared/dominio/leve.ts';
import { valutaUscita } from '../../shared/dominio/uscita.ts';
import { euro } from '../../shared/formati.ts';
import type { App } from '../app.ts';
import { campiDelPiano, controlloNumero, legaPercorso } from '../componenti/campi.ts';
import { cifre, intestazione, senzaNumeri } from '../componenti/comuni.ts';
import { tabellaConfronto, tabellaRotture } from '../componenti/tabelle.ts';
import { riquadroVerifica } from '../componenti/verifica.ts';

const variazioni = (app: App) =>
  html`<div class="scroll">
    <table>
      <thead>
        <tr>
          <th>Ipotesi</th>
          <th>Worst</th>
          <th>Best</th>
        </tr>
      </thead>
      <tbody>
        ${LEVE.map((leva) => {
          const etichetta = etichettaLeva(leva);
          return html`<tr>
            <td>${etichetta}</td>
            ${SCENARI_VARIATI.map(
              (s) =>
                html`<td>
                  ${controlloNumero(legaPercorso(app, `sc.${s}.${leva.chiave}`), `${etichetta}, ${s} case`)}
                </td>`,
            )}
          </tr>`;
        })}
      </tbody>
    </table>
  </div>`;

const pesoDelleLeve = ({ store }: App) => {
  const { pesi } = store.risultati;
  const massimo = Math.max(1, pesi[0]?.cassaPersa ?? 0);
  return html`<div class="bars">
    ${pesi.map(({ leva, cassaPersa }) => {
      const larghezza = Math.max(0, (cassaPersa / massimo) * 100);
      return html`<div>
        <span>${leva.nome}</span><span><u style="width:${larghezza}%;background:var(--w)"></u></span
        ><span>${euro(-cassaPersa)}</span>
      </div>`;
    })}
  </div>`;
};

const perditaPossibile = ({ store }: App) => {
  const { piano, risultati } = store;
  const massima = piano.ob.perdita;
  return html`<div class="riquadro perdita">
    <p class="lead" style="margin-top:0">
      Capitale versato, debito da restituire e IVA da versare, meno la cassa rimasta, nel mese peggiore. Non
      conta quanto ricaveresti dai beni usati, i crediti da incassare, l’IVA a credito e le fatture o imposte
      ancora da pagare.
    </p>
    ${cifre([
      ...SCENARI.map((s) => ({ etichetta: s.nome, valore: euro(risultati[s.chiave].perditaMassima) })),
      { etichetta: 'La tua perdita massima', valore: massima === null ? 'da indicare' : euro(massima) },
    ])}
    <p>${valutaUscita(piano, risultati).testo}</p>
  </div>`;
};

export const vistaScenari = (app: App) => {
  const { numero, area } = campiDelPiano(app);
  const { piano, risultati } = app.store;
  const seCalcolabili = (vista: () => unknown) => (risultati.calcolabili ? vista() : senzaNumeri);
  return html`${intestazione(app, 'E se va male? E se va bene?', 'Ogni scenario cambia le ipotesi del caso base. Nel worst case peggiora tutto insieme: serve a decidere quando fermarti, non è la somma da avere in banca. I valori iniziali sono una proposta: adattali alla tua attività.')}
    <div class="leg">
      <span style="--c:var(--w)">Worst case</span><span style="--c:var(--b)">Caso base</span
      ><span style="--c:var(--g)">Best case</span>
    </div>
    ${app.grafico(risultati)}
    <h3>Confronto</h3>
    ${seCalcolabili(() => tabellaConfronto(risultati))}
    <h3>Variazioni rispetto al caso base</h3>
    ${variazioni(app)}
    <h3>Dove si rompe il piano</h3>
    <p class="lead" style="margin-top:0">
      Per ogni voce, il primo peggioramento che da solo porta la cassa sotto zero. In alto quelle con meno
      margine rispetto al tuo worst case. Chiediti quanto è plausibile ciascuna.
    </p>
    ${seCalcolabili(() => tabellaRotture(piano, risultati))}
    <h3>Quale leva pesa di più</h3>
    <p class="lead" style="margin-top:0">
      Quanto scende la cassa minima se una sola voce peggiora del 10%. Dedica il tempo alle prime due o tre.
    </p>
    ${seCalcolabili(() => pesoDelleLeve(app))}
    <h3>Quando ti fermi</h3>
    ${seCalcolabili(() => perditaPossibile(app))}
    <div class="g2">
      ${numero('sc.fermo', 'Cassa sotto la quale ti fermi (€)', 'Decidila ora: a metà strada è molto più difficile.', 'full')}
      ${area('sc.piano', 'Cosa fai se si avvicina il worst case', 'Cosa tagli, cosa rinvii, a chi chiedi denaro e come chiudi se raggiungi la soglia.')}
    </div>
    ${riquadroVerifica(app, 'conti')}`;
};
