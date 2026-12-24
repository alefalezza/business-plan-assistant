/* Grafico della cassa nei tre scenari, leggibile con puntatore e tastiera. */
import { html, nothing, svg } from 'lit-html';
import { ref } from 'lit-html/directives/ref.js';
import type { Risultati } from '../../shared/dominio/analisi.ts';
import { type ChiaveScenario, SCENARI } from '../../shared/dominio/leve.ts';
import { MESI } from '../../shared/dominio/modello/tempo.ts';
import { euro, formattaDecimale, formattaIntero } from '../../shared/formati.ts';
import { senzaNumeri } from './comuni.ts';
import { scalaCassa } from './scala.ts';

const ALTEZZA = 330;
const MARGINI = { sinistra: 78, destra: 16, sopra: 14, sotto: 30 };
const TACCHE_MESI = [0, 6, 12, 18, 24, 30, 36];
const COLORI: Record<ChiaveScenario, string> = { worst: 'var(--w)', base: 'var(--b)', best: 'var(--g)' };

const entro = (x: number) => Math.max(0, Math.min(MESI, x));

export const creaGrafico = (ridisegna: () => void) => {
  let larghezza = 640;
  let mese: number | null = null;
  let contenitore: Element | undefined;
  const osservatore = new ResizeObserver(([voce]) => {
    const nuova = Math.round(voce?.contentRect.width ?? 0);
    if (!nuova || nuova === larghezza) return;
    larghezza = nuova;
    ridisegna();
  });
  const osserva = (elemento?: Element) => {
    if (contenitore) osservatore.unobserve(contenitore);
    contenitore = elemento;
    if (elemento) osservatore.observe(elemento);
  };
  const mostra = (nuovo: number | null) => {
    if (nuovo === mese) return;
    mese = nuovo;
    ridisegna();
  };

  const ampiezza = () => larghezza - MARGINI.sinistra - MARGINI.destra;
  const x = (m: number) => MARGINI.sinistra + (ampiezza() * m) / MESI;
  const alPuntatore = (e: PointerEvent) => {
    const { left } = (e.currentTarget as Element).getBoundingClientRect();
    mostra(entro(Math.round(((e.clientX - left - MARGINI.sinistra) / ampiezza()) * MESI)));
  };
  const allaTastiera = (e: KeyboardEvent) => {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    mostra(entro((mese ?? 0) + passo));
  };

  const disegna = (risultati: Risultati) => {
    const serie = SCENARI.map(({ chiave, nome }) => ({
      nome,
      colore: COLORI[chiave],
      valori: [risultati[chiave].cassaIniziale, ...risultati[chiave].mesi.map((m) => m.cassa)],
    }));
    const { basso, alto, passo, linee } = scalaCassa(serie.flatMap((s) => s.valori));
    const y = (v: number) =>
      MARGINI.sopra + ((ALTEZZA - MARGINI.sopra - MARGINI.sotto) * (alto - v)) / (alto - basso);
    const etichetta = (v: number) =>
      passo >= 1000 ? `${formattaDecimale(v / 1000)} mila` : formattaIntero(v);
    const fumetto = (m: number) => {
      const lato = x(m) > larghezza / 2 ? `right:${larghezza - x(m) + 10}px` : `left:${x(m) + 10}px`;
      return html`<div class="tip" style=${lato}>
        ${m ? `Mese ${m}` : 'Avvio'}${serie
          .toReversed()
          .map((s) => html`<br />${s.nome} ${euro(s.valori[m])}`)}
      </div>`;
    };
    return html`<p class="note" style="margin:0 0 4px">Denaro in cassa (€), mese per mese</p>
      <svg
        viewBox="0 0 ${larghezza} ${ALTEZZA}"
        role="img"
        tabindex="0"
        aria-label="Cassa nei tre scenari su 36 mesi. Usa le frecce per leggere i mesi."
        @pointermove=${alPuntatore}
        @pointerleave=${() => mostra(null)}
        @blur=${() => mostra(null)}
        @keydown=${allaTastiera}
      >
        ${linee.map(
          (v) => svg`<line x1=${MARGINI.sinistra} x2=${larghezza - MARGINI.destra} y1=${y(v)} y2=${y(v)}
              stroke=${Math.abs(v) < 1 ? 'var(--ink)' : 'var(--line)'} />
            <text x=${MARGINI.sinistra - 8} y=${y(v) + 4} text-anchor="end">${etichetta(v)}</text>`,
        )}
        ${TACCHE_MESI.map(
          (m) =>
            svg`<text x=${x(m)} y=${ALTEZZA - 8} text-anchor=${m === MESI ? 'end' : 'middle'}>${
              m || 'Avvio'
            }</text>`,
        )}
        ${serie.map(
          (s) => svg`<path fill="none" stroke=${s.colore} stroke-width="2" stroke-linejoin="round"
              d=${`M${s.valori.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`} />
            <circle cx=${x(MESI)} cy=${y(s.valori[MESI] ?? 0)} r="4.5" fill=${s.colore}
              stroke="var(--bg)" stroke-width="2" />`,
        )}
        ${
          mese === null
            ? nothing
            : svg`<line x1=${x(mese)} x2=${x(mese)} y1=${MARGINI.sopra} y2=${ALTEZZA - MARGINI.sotto}
                stroke="var(--mut)" />`
        }
      </svg>
      ${mese === null ? nothing : fumetto(mese)}`;
  };

  return (risultati: Risultati) =>
    html`<div class="chart" id="chart" ${ref(osserva)}>
      ${risultati.calcolabili ? disegna(risultati) : senzaNumeri}
    </div>`;
};
export type Grafico = ReturnType<typeof creaGrafico>;
