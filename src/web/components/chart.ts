/* Grafico della cassa nei tre scenari, leggibile con puntatore e tastiera. */
import { html, nothing, svg } from 'lit-html';
import { ref } from 'lit-html/directives/ref.js';
import type { Results } from '../../shared/domain/analysis.ts';
import { SCENARIOS, type ScenarioKey } from '../../shared/domain/levers.ts';
import { MONTHS } from '../../shared/domain/model/time.ts';
import { euro, formatDecimal, formatInteger } from '../../shared/formatting.ts';
import { noNumbers } from './common.ts';
import { cashScale } from './scale.ts';

const HEIGHT = 330;
const MARGINS = { left: 78, right: 16, top: 14, bottom: 30 };
const MONTH_TICKS = [0, 6, 12, 18, 24, 30, 36];
const COLORS: Record<ScenarioKey, string> = { worst: 'var(--w)', base: 'var(--b)', best: 'var(--g)' };

const clamp = (x: number) => Math.max(0, Math.min(MONTHS, x));

export const createChart = (redraw: () => void) => {
  let width = 640;
  let month: number | null = null;
  let container: Element | undefined;
  const observer = new ResizeObserver(([item]) => {
    const created = Math.round(item?.contentRect.width ?? 0);
    if (!created || created === width) return;
    width = created;
    redraw();
  });
  const observe = (entry?: Element) => {
    if (container) observer.unobserve(container);
    container = entry;
    if (entry) observer.observe(entry);
  };
  const show = (next: number | null) => {
    if (next === month) return;
    month = next;
    redraw();
  };

  const plotWidth = () => width - MARGINS.left - MARGINS.right;
  const x = (m: number) => MARGINS.left + (plotWidth() * m) / MONTHS;
  const onPointer = (e: PointerEvent) => {
    const { left } = (e.currentTarget as Element).getBoundingClientRect();
    show(clamp(Math.round(((e.clientX - left - MARGINS.left) / plotWidth()) * MONTHS)));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    show(clamp((month ?? 0) + step));
  };

  const draw = (results: Results) => {
    const series = SCENARIOS.map(({ key, name }) => ({
      name,
      color: COLORS[key],
      values: [results[key].initialCash, ...results[key].months.map((m) => m.cash)],
    }));
    const { low, high, step, lines } = cashScale(series.flatMap((s) => s.values));
    const y = (v: number) =>
      MARGINS.top + ((HEIGHT - MARGINS.top - MARGINS.bottom) * (high - v)) / (high - low);
    const label = (v: number) => (step >= 1000 ? `${formatDecimal(v / 1000)} mila` : formatInteger(v));
    const tooltip = (m: number) => {
      const side = x(m) > width / 2 ? `right:${width - x(m) + 10}px` : `left:${x(m) + 10}px`;
      return html`<div class="tooltip" style=${side}>
        ${m ? `Mese ${m}` : 'Avvio'}${series
          .toReversed()
          .map((s) => html`<br />${s.name} ${euro(s.values[m])}`)}
      </div>`;
    };
    return html`<p class="note" style="margin:0 0 4px">Denaro in cassa (€), mese per mese</p>
      <svg
        viewBox="0 0 ${width} ${HEIGHT}"
        role="img"
        tabindex="0"
        aria-label="Cassa nei tre scenari su 36 mesi. Usa le frecce per leggere i mesi."
        @pointermove=${onPointer}
        @pointerleave=${() => show(null)}
        @blur=${() => show(null)}
        @keydown=${onKeyDown}
      >
        ${lines.map(
          (v) => svg`<line x1=${MARGINS.left} x2=${width - MARGINS.right} y1=${y(v)} y2=${y(v)}
              stroke=${Math.abs(v) < 1 ? 'var(--ink)' : 'var(--line)'} />
            <text x=${MARGINS.left - 8} y=${y(v) + 4} text-anchor="end">${label(v)}</text>`,
        )}
        ${MONTH_TICKS.map(
          (m) =>
            svg`<text x=${x(m)} y=${HEIGHT - 8} text-anchor=${m === MONTHS ? 'end' : 'middle'}>${
              m || 'Avvio'
            }</text>`,
        )}
        ${series.map(
          (s) => svg`<path fill="none" stroke=${s.color} stroke-width="2" stroke-linejoin="round"
              d=${`M${s.values.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`} />
            <circle cx=${x(MONTHS)} cy=${y(s.values[MONTHS] ?? 0)} r="4.5" fill=${s.color}
              stroke="var(--bg)" stroke-width="2" />`,
        )}
        ${
          month === null
            ? nothing
            : svg`<line x1=${x(month)} x2=${x(month)} y1=${MARGINS.top} y2=${HEIGHT - MARGINS.bottom}
                stroke="var(--mut)" />`
        }
      </svg>
      ${month === null ? nothing : tooltip(month)}`;
  };

  return (results: Results) =>
    html`<div class="chart" id="chart" ${ref(observe)}>
      ${results.computable ? draw(results) : noNumbers}
    </div>`;
};
export type Chart = ReturnType<typeof createChart>;
