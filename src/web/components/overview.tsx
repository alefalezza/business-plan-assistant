/* L'essenziale del piano nel riepilogo: tre righe dopo l'idea e le conclusioni in fondo. */
import type { Gate } from '../../shared/domain/gates.ts';
import { riskReturn, riskReturnBrief, riskReturnText } from '../../shared/domain/riskReturn.ts';
import { euro } from '../../shared/formatting.ts';
import { GATE_DECISIONS } from '../../shared/schema/plan.ts';
import { optionLabel } from '../../shared/schema/sections.ts';
import { useApp } from '../useApp.tsx';
import { COLORS } from './chart.tsx';
import { Amount, NoNumbers } from './common.tsx';

const GateCard = ({ gate, decision }: { gate: Gate; decision: string }) => {
  const passedCount = gate.criteria.filter((x) => x.passed).length;
  return (
    <li>
      <b>{gate.title}</b>
      <span className={gate.passed ? 'state yes' : 'state'}>
        {gate.passed ? 'Superata' : 'Non ancora superata'}
      </span>
      <span className="steps" aria-hidden="true">
        {gate.criteria.map((x) => (
          <i key={x.text} className={x.passed ? 'yes' : ''} />
        ))}
      </span>
      <span>
        Criteri superati: {passedCount} su {gate.criteria.length}. Scelta: {decision}.
      </span>
    </li>
  );
};

const GateOverview = () => {
  const { plan, gates } = useApp().store;
  return (
    <ul className="gates">
      {gates.map((gate) => (
        <GateCard
          key={gate.key}
          gate={gate}
          decision={optionLabel(GATE_DECISIONS, plan.gates[gate.key].decision).toLowerCase()}
        />
      ))}
    </ul>
  );
};

/** Perdita a sinistra e utile a destra, sulla stessa scala: le due barre si confrontano a occhio. */
const RiskReturnTable = () => {
  const { plan, results } = useApp().store;
  const { maxLoss } = plan.goals;
  const rows = riskReturn(plan, results);
  const scale = Math.max(1, maxLoss ?? 0, ...rows.flatMap((x) => [x.loss, x.profit]));
  const width = (value: number) => `${(Math.max(0, value) / scale) * 100}%`;
  return (
    <div className="scroll">
      <table className="risk-return">
        <thead>
          <tr>
            <th>Scenario</th>
            <th>Puoi perdere</th>
            <td colSpan={2} />
            <th>Utile in 3 anni</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, name, loss, profit, withinLimit }) => (
            <tr key={key}>
              <td>{name}</td>
              <td>
                {euro(loss)}
                {withinLimit !== null && (
                  <small className={withinLimit ? '' : 'neg'}>
                    {withinLimit ? 'entro il limite' : 'oltre il limite'}
                  </small>
                )}
              </td>
              <td className="bar loss-bar" aria-hidden="true">
                <u style={{ width: width(loss), background: COLORS[key] }} />
                {maxLoss !== null && <s style={{ right: width(maxLoss) }} />}
              </td>
              <td className="bar" aria-hidden="true">
                <u style={{ width: width(profit), background: COLORS[key] }} />
              </td>
              <td>
                <Amount value={profit} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** Quante verifiche sono superate e quali mancano. */
const gatesInBrief = (gates: readonly Gate[]) => {
  const open = gates.filter((x) => !x.passed);
  const passed = `Superate ${gates.length - open.length} su ${gates.length}.`;
  if (!open.length) return passed;
  return `${passed} Da completare: ${open.map((x) => x.title.replace(/^Verifica \d+\. /, '')).join(' ')}`;
};

/** Tre righe per chi ha fretta: grafici e dettagli arrivano dopo. */
export const InBrief = () => {
  const { store } = useApp();
  const { plan, results, gates } = store;
  const critical = store.openIssues().filter((x) => x.severity === 'critical');
  return (
    <>
      <h3>In breve</h3>
      <dl>
        <dt>Verifiche</dt>
        <dd>{gatesInBrief(gates)}</dd>
        <dt>Rischio e guadagno</dt>
        <dd>
          {results.computable ? riskReturnBrief(plan, results) : 'Da calcolare: mancano prezzo e volumi.'}
        </dd>
        <dt>Punti critici</dt>
        <dd>{critical.length ? `${critical.map((x) => x.title).join('. ')}.` : 'Nessuno.'}</dd>
      </dl>
    </>
  );
};

/** In stampa il blocco `closing` resta intero e tiene con sé il piè di pagina. */
export const Overview = () => {
  const { plan, results } = useApp().store;
  const { maxLoss } = plan.goals;
  return (
    <section className="overview" aria-labelledby="overview-title">
      <h3 id="overview-title">Conclusioni</h3>
      <GateOverview />
      {results.computable ? (
        <div className="block closing">
          <h4>Quanto rischi e quanto guadagni</h4>
          <p>{riskReturnText(plan, results)}</p>
          <RiskReturnTable />
          <p className="note">
            {maxLoss !== null && `La linea tratteggiata è la perdita massima che accetti, ${euro(maxLoss)}. `}
            “Puoi perdere” è quanto ci rimetti se ti fermi nel mese peggiore. L’utile è dopo le imposte e dopo
            i compensi inseriti nel personale, compreso il tuo se c’è.
          </p>
        </div>
      ) : (
        <div className="block closing">
          <NoNumbers />
        </div>
      )}
    </section>
  );
};
