import type { ReactNode } from 'react';
import { ADJUSTED_SCENARIOS, LEVERS, leverLabel, SCENARIOS } from '../../shared/domain/levers.ts';
import { assessStopPlan } from '../../shared/domain/stopPlan.ts';
import { euro } from '../../shared/formatting.ts';
import { Chart } from '../components/chart.tsx';
import { Figures, NoNumbers, StepHeader } from '../components/common.tsx';
import { NumberField, NumberInput, TextAreaField, usePath } from '../components/fields.tsx';
import { GatePanel } from '../components/gatePanel.tsx';
import { BreakingPointsTable, ComparisonTable } from '../components/tables.tsx';
import { useApp } from '../useApp.tsx';

const AdjustmentInput = ({ path, label }: { path: string; label: string }) => (
  <NumberInput binding={usePath(path)} hiddenLabel={label} />
);

const Adjustments = () => (
  <div className="scroll">
    <table>
      <thead>
        <tr>
          <th>Ipotesi</th>
          <th>Worst</th>
          <th>Best</th>
        </tr>
      </thead>
      <tbody>
        {LEVERS.map((lever) => {
          const label = leverLabel(lever);
          return (
            <tr key={lever.key}>
              <td>{label}</td>
              {ADJUSTED_SCENARIOS.map((s) => (
                <td key={s}>
                  <AdjustmentInput path={`scenarios.${s}.${lever.key}`} label={`${label}, ${s} case`} />
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const LeverWeights = () => {
  const { weights } = useApp().store.results;
  const maximum = Math.max(1, weights[0]?.cashLost ?? 0);
  return (
    <div className="bars">
      {weights.map(({ lever, cashLost }) => (
        <div key={lever.key}>
          <span>{lever.name}</span>
          <span>
            <u style={{ width: `${Math.max(0, (cashLost / maximum) * 100)}%`, background: 'var(--w)' }} />
          </span>
          <span>{euro(-cashLost)}</span>
        </div>
      ))}
    </div>
  );
};

const PossibleLoss = () => {
  const { plan, results } = useApp().store;
  const { maxLoss } = plan.goals;
  return (
    <div className="box loss">
      <p className="lead" style={{ marginTop: 0 }}>
        Capitale versato, debito da restituire e IVA da versare, meno la cassa rimasta, nel mese peggiore. Non
        conta quanto ricaveresti dai beni usati, i crediti da incassare, l’IVA a credito e le fatture o
        imposte ancora da pagare.
      </p>
      <Figures
        items={[
          ...SCENARIOS.map((s) => ({ label: s.name, value: euro(results[s.key].peakLoss) })),
          { label: 'La tua perdita massima', value: maxLoss === null ? 'da indicare' : euro(maxLoss) },
        ]}
      />
      <p>{assessStopPlan(plan, results).text}</p>
    </div>
  );
};

/** Voce della legenda, con il colore del suo scenario. */
const Legend = ({ color, children }: { color: string; children: ReactNode }) => (
  <span style={{ '--c': `var(${color})` }}>{children}</span>
);

export const ScenariosView = () => {
  const { plan, results } = useApp().store;
  const { computable } = results;
  return (
    <>
      <StepHeader title="E se va male? E se va bene?">
        Ogni scenario cambia le ipotesi del caso base. Nel worst case peggiora tutto insieme: serve a decidere
        quando fermarti, non è la somma da avere in banca. I valori iniziali sono una proposta: adattali alla
        tua attività.
      </StepHeader>
      <div className="leg">
        <Legend color="--w">Worst case</Legend>
        <Legend color="--b">Caso base</Legend>
        <Legend color="--g">Best case</Legend>
      </div>
      <Chart results={results} />
      <h3>Confronto</h3>
      {computable ? <ComparisonTable results={results} /> : <NoNumbers />}
      <h3>Variazioni rispetto al caso base</h3>
      <Adjustments />
      <h3>Dove si rompe il piano</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        Per ogni voce, il primo peggioramento che da solo porta la cassa sotto zero. In alto quelle con meno
        margine rispetto al tuo worst case. Chiediti quanto è plausibile ciascuna.
      </p>
      {computable ? <BreakingPointsTable plan={plan} results={results} /> : <NoNumbers />}
      <h3>Quale leva pesa di più</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        Quanto scende la cassa minima se una sola voce peggiora del 10%. Dedica il tempo alle prime due o tre.
      </p>
      {computable ? <LeverWeights /> : <NoNumbers />}
      <h3>Quando ti fermi</h3>
      {computable ? <PossibleLoss /> : <NoNumbers />}
      <div className="g2">
        <NumberField
          path="scenarios.stopCash"
          label="Cassa sotto la quale ti fermi (€)"
          help="Decidila ora: a metà strada è molto più difficile."
          className="full"
        />
        <TextAreaField
          path="scenarios.contingencyPlan"
          label="Cosa fai se si avvicina il worst case"
          help="Cosa tagli, cosa rinvii, a chi chiedi denaro e come chiudi se raggiungi la soglia."
        />
      </div>
      <GatePanel gate="finances" />
    </>
  );
};
