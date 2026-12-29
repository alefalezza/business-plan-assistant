/* Matrici con le voci numerate nelle celle; nome e dettagli compaiono in un riquadro. */
import { Fragment } from 'react';
import { HIGH_PRIORITY, MEDIUM_PRIORITY } from '../../shared/domain/thresholds.ts';
import { priority } from '../../shared/schema/plan.ts';
import { BASIS_NAMES, type Item, labelOf } from '../../shared/schema/sections.ts';
import { Tip } from './infoTip.tsx';
import { keyOf } from './keyOf.ts';

interface Axis {
  value: string;
  label: string;
}
type Tone = '' | 'm' | 'h';
interface Mark {
  item: { name: string };
  /** Numero della voce nell'elenco accanto. */
  position: number;
  row: string;
  column: string;
  /** Manca qualcosa di importante: il cerchio è vuoto. */
  incomplete: boolean;
  summary: readonly string[];
  details: readonly (readonly [name: string, text: string])[];
}
interface MatrixProps {
  /** Come si chiama una voce, per i lettori di schermo. */
  noun: string;
  rows: readonly Axis[];
  columns: readonly Axis[];
  tone: (row: string, column: string) => Tone;
  marks: readonly Mark[];
  axisWidth?: string;
}

const Dot = ({ noun, mark }: { noun: string; mark: Mark }) => {
  const { item, position, incomplete, summary, details } = mark;
  return (
    <Tip
      id={`${noun.toLowerCase()}-tip-${position}`}
      label={`${noun} ${position}: ${item.name}`}
      className={incomplete ? 'dot empty' : 'dot'}
      trigger={position}
    >
      <strong>{item.name}</strong>
      {summary.map((text) => (
        <span key={text}>{text}</span>
      ))}
      {details
        .filter(([, text]) => text)
        .map(([name, text]) => (
          <span key={name} className="detail">
            <b>{name}:</b> {text}
          </span>
        ))}
    </Tip>
  );
};

const Matrix = ({ noun, rows, columns, tone, marks, axisWidth = '28px' }: MatrixProps) => (
  <div
    className="mx"
    style={{ gridTemplateColumns: `${axisWidth} repeat(${columns.length}, minmax(0, 1fr))` }}
  >
    {rows.map((row) => (
      <Fragment key={row.value}>
        <div className="ax">{row.label}</div>
        {columns.map((column) => (
          <div key={column.value} className={tone(row.value, column.value)}>
            {marks
              .filter((x) => x.row === row.value && x.column === column.value)
              .map((mark) => (
                <Dot key={keyOf(mark.item)} noun={noun} mark={mark} />
              ))}
          </div>
        ))}
      </Fragment>
    ))}
    <div className="ax" />
    {columns.map((column) => (
      <div key={column.value} className="ax">
        {column.label}
      </div>
    ))}
  </div>
);

/** I numeri seguono l'ordine ricevuto; le voci senza nome non compaiono. */
const numbered = <V extends { name: string }>(items: readonly V[]) =>
  items.map((item, i) => ({ item, position: i + 1 })).filter(({ item }) => item.name.trim());

export const MAX_PRIORITY = 25;
const LEVELS = ['1', '2', '3', '4', '5'].map((value) => ({ value, label: value }));

export const RiskMatrix = ({ risks }: { risks: readonly Item<'risks'>[] }) => (
  <Matrix
    noun="Rischio"
    rows={LEVELS.toReversed()}
    columns={LEVELS}
    tone={(impact, probability) => {
      const weight = Number(impact) * Number(probability);
      return weight >= HIGH_PRIORITY ? 'h' : weight >= MEDIUM_PRIORITY ? 'm' : '';
    }}
    marks={numbered(risks).map(({ item, position }) => ({
      item,
      position,
      row: item.impact,
      column: item.probability,
      incomplete: !item.mitigation.trim(),
      summary: [
        `${labelOf('risks', 'category', item.category)} · peso ${priority(item)} su ${MAX_PRIORITY}`,
        `Impatto ${labelOf('risks', 'impact', item.impact)} · Probabilità ${labelOf('risks', 'probability', item.probability)}`,
      ],
      details: [
        ['Come lo riduci', item.mitigation.trim() || 'da scrivere'],
        ['Segnale d’allarme', item.warningSign.trim() || 'da scrivere'],
        ['Note', item.notes.trim()],
      ],
    }))}
  />
);

const IMPORTANCE = (['3', '2', '1'] as const).map((value) => ({
  value,
  label: labelOf('hypotheses', 'importance', value),
}));
const BASIS = Object.entries(BASIS_NAMES).map(([value, label]) => ({ value, label }));
/** Più è decisiva e meno è provata, più è urgente. */
const URGENCY: Record<string, Tone> = {
  '3 hypothesis': 'h',
  '3 estimate': 'm',
  '2 hypothesis': 'm',
};

export const HypothesisMatrix = ({ hypotheses }: { hypotheses: readonly Item<'hypotheses'>[] }) => (
  <Matrix
    noun="Ipotesi"
    rows={IMPORTANCE}
    columns={BASIS}
    axisWidth="84px"
    tone={(importance, basis) => URGENCY[`${importance} ${basis}`] ?? ''}
    marks={numbered(hypotheses).map(({ item, position }) => ({
      item,
      position,
      row: item.importance,
      column: item.basis,
      incomplete: item.outcome !== 'confirmed',
      summary: [`${BASIS_NAMES[item.basis]} · ${labelOf('hypotheses', 'outcome', item.outcome)}`],
      details: [
        ['Prova', item.test.trim() || 'da scrivere'],
        ['Fonte', item.source.trim()],
      ],
    }))}
  />
);
