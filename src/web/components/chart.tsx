/* Grafico della cassa nei tre scenari, leggibile con puntatore e tastiera. */
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import type { Results } from '../../shared/domain/analysis.ts';
import { SCENARIOS, type ScenarioKey } from '../../shared/domain/levers.ts';
import { MONTHS } from '../../shared/domain/model/time.ts';
import { euro, formatDecimal, formatInteger } from '../../shared/formatting.ts';
import { NoNumbers } from './common.tsx';
import { cashScale } from './scale.ts';

const HEIGHT = 330;
const MARGINS = { left: 78, right: 16, top: 14, bottom: 30 };
const MONTH_TICKS = [0, 6, 12, 18, 24, 30, 36];
const COLORS: Record<ScenarioKey, string> = { worst: 'var(--w)', base: 'var(--b)', best: 'var(--g)' };

const clamp = (x: number) => Math.max(0, Math.min(MONTHS, x));

const Plot = ({ results, width }: { results: Results; width: number }) => {
  const [month, setMonth] = useState<number | null>(null);
  const series = SCENARIOS.map(({ key, name }) => ({
    key,
    name,
    color: COLORS[key],
    values: [results[key].initialCash, ...results[key].months.map((m) => m.cash)],
  }));
  const { low, high, step, lines } = cashScale(series.flatMap((s) => s.values));
  const plotWidth = width - MARGINS.left - MARGINS.right;
  const x = (m: number) => MARGINS.left + (plotWidth * m) / MONTHS;
  const y = (v: number) =>
    MARGINS.top + ((HEIGHT - MARGINS.top - MARGINS.bottom) * (high - v)) / (high - low);
  const label = (v: number) => (step >= 1000 ? `${formatDecimal(v / 1000)} mila` : formatInteger(v));

  const onPointer = (e: PointerEvent) => {
    const { left } = e.currentTarget.getBoundingClientRect();
    setMonth(clamp(Math.round(((e.clientX - left - MARGINS.left) / plotWidth) * MONTHS)));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setMonth(clamp((month ?? 0) + move));
  };

  return (
    <>
      <p className="note" style={{ margin: '0 0 4px' }}>
        Denaro in cassa (€), mese per mese
      </p>
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: si legge anche con le frecce
        tabIndex={0}
        aria-label="Cassa nei tre scenari su 36 mesi. Usa le frecce per leggere i mesi."
        onPointerMove={onPointer}
        onPointerLeave={() => setMonth(null)}
        onBlur={() => setMonth(null)}
        onKeyDown={onKeyDown}
      >
        {lines.map((v) => (
          <g key={v}>
            <line
              x1={MARGINS.left}
              x2={width - MARGINS.right}
              y1={y(v)}
              y2={y(v)}
              stroke={Math.abs(v) < 1 ? 'var(--ink)' : 'var(--line)'}
            />
            <text x={MARGINS.left - 8} y={y(v) + 4} textAnchor="end">
              {label(v)}
            </text>
          </g>
        ))}
        {MONTH_TICKS.map((m) => (
          <text key={m} x={x(m)} y={HEIGHT - 8} textAnchor={m === MONTHS ? 'end' : 'middle'}>
            {m || 'Avvio'}
          </text>
        ))}
        {series.map((s) => (
          <g key={s.key}>
            <path
              fill="none"
              stroke={s.color}
              strokeWidth="2"
              strokeLinejoin="round"
              d={`M${s.values.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L')}`}
            />
            <circle
              cx={x(MONTHS)}
              cy={y(s.values[MONTHS] ?? 0)}
              r="4.5"
              fill={s.color}
              stroke="var(--bg)"
              strokeWidth="2"
            />
          </g>
        ))}
        {month !== null && (
          <line
            x1={x(month)}
            x2={x(month)}
            y1={MARGINS.top}
            y2={HEIGHT - MARGINS.bottom}
            stroke="var(--mut)"
          />
        )}
      </svg>
      {month !== null && (
        <div
          className="tooltip"
          style={x(month) > width / 2 ? { right: width - x(month) + 10 } : { left: x(month) + 10 }}
        >
          {month ? `Mese ${month}` : 'Avvio'}
          {series.toReversed().map((s) => (
            <span key={s.key}>
              <br />
              {s.name} {euro(s.values[month])}
            </span>
          ))}
        </div>
      )}
    </>
  );
};

export const Chart = ({ results }: { results: Results }) => {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const measured = Math.round(entry?.contentRect.width ?? 0);
      if (measured) setWidth(measured);
    });
    if (container.current) observer.observe(container.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="chart" id="chart" ref={container}>
      {results.computable ? <Plot results={results} width={width} /> : <NoNumbers />}
    </div>
  );
};
