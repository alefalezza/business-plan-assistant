/* Il piano in una pagina: documento da leggere, stampare o copiare. */
import { Fragment } from 'react';
import { SAVING_ADVICE } from '../../shared/content/bootstrap.ts';
import { isBootstrapping, personalMonths, relevantFormalities } from '../../shared/domain/bootstrap.ts';
import { LEVERS } from '../../shared/domain/levers.ts';
import { assessStopPlan } from '../../shared/domain/stopPlan.ts';
import { unconfirmed } from '../../shared/domain/unconfirmed.ts';
import { verdict } from '../../shared/domain/verdict.ts';
import { euro, formatDate, formatDecimal, formatInteger, toNumber } from '../../shared/formatting.ts';
import {
  CURRENT_WORK_OPTIONS,
  FORMALITY_OPTIONS,
  LEGAL_FORM_OPTIONS,
  SAVING_TECHNIQUES,
  TRANSITION_OPTIONS,
} from '../../shared/schema/bootstrap.ts';
import { GATE_DECISIONS, named, OFFERING_OPTIONS, type Plan, priority } from '../../shared/schema/plan.ts';
import { BASIS_NAMES, type Item, labelOf, optionLabel } from '../../shared/schema/sections.ts';
import { formalityAdvice } from '../components/bootstrapPanels.tsx';
import { Chart } from '../components/chart.tsx';
import { Criteria, IssueList, NoNumbers } from '../components/common.tsx';
import { keyOf } from '../components/keyOf.ts';
import { HypothesisMatrix, RiskMatrix } from '../components/matrix.tsx';
import { InBrief, Overview } from '../components/overview.tsx';
import {
  BREAKING_POINTS_HELP,
  BreakingPointsTable,
  CHEAPER_NAMES,
  ComparisonTable,
  makeOrBuyComparison,
  YearlyTable,
} from '../components/tables.tsx';
import { useApp } from '../useApp.tsx';
import { unlockedSpending } from './validation.tsx';

const Definitions = ({
  pairs,
}: {
  pairs: readonly (readonly [term: string, text: string | undefined])[];
}) => (
  <dl>
    {pairs.map(([term, text]) => (
      <Fragment key={term}>
        <dt>{term}</dt>
        <dd>{text || 'Da completare'}</dd>
      </Fragment>
    ))}
  </dl>
);
const BulletList = <V extends { name: string }>({
  items,
  describe,
  numbered = false,
}: {
  items: readonly V[];
  describe: (item: V) => string;
  /** Con i numeri della matrice che precede l'elenco. */
  numbered?: boolean;
}) => {
  const List = numbered ? 'ol' : 'ul';
  return named(items).length ? (
    <List>
      {named(items).map((item) => (
        <li key={keyOf(item)}>
          <b>{item.name}</b>
          {describe(item)}
        </li>
      ))}
    </List>
  ) : (
    <p>Da completare.</p>
  );
};
const lower = (text: string) => text.toLowerCase();
/** Unisce frasi facoltative: quelle vuote non lasciano segni. */
const sentence = (...parts: (string | false)[]) => parts.filter(Boolean).join('');
const byPriority = <V extends { impact: string; probability: string }>(items: readonly V[]) =>
  items.toSorted((a, b) => priority(b) - priority(a));
const joinParts = (parts: (string | false)[], separator: string) => parts.filter(Boolean).join(separator);

const demandTestSummary = ({ market }: Plan) => {
  const { proceedThreshold, stopThreshold, testResult, testCost, interviews, payingCustomers } = market;
  const thresholds =
    proceedThreshold !== null &&
    `Soglia della prova: ${formatDecimal(proceedThreshold)} per proseguire${stopThreshold === null ? '' : `, ${formatDecimal(stopThreshold)} per fermarsi`}. Risultato: ${testResult === null ? 'da inserire' : formatDecimal(testResult)}`;
  const details = joinParts(
    [
      testCost !== null && `costo ${euro(testCost)}`,
      market.testDueDate && `scadenza ${formatDate(market.testDueDate)}`,
      market.testUnlocks && `sblocca: ${market.testUnlocks}`,
    ],
    ', ',
  );
  return joinParts(
    [
      market.demandTest,
      thresholds,
      details,
      interviews !== null && `${interviews} potenziali clienti ascoltati`,
      payingCustomers !== null && `${payingCustomers} hanno pagato o prenotato`,
      market.findings,
    ],
    '\n',
  );
};

const hypotheses = (x: Item<'hypotheses'>) =>
  sentence(
    ` (${lower(BASIS_NAMES[x.basis])}, ${lower(labelOf('hypotheses', 'outcome', x.outcome))})`,
    x.source && `. Fonte: ${x.source}`,
    x.test && `. Prova: ${x.test}`,
    x.proceedIf && `. Per proseguire: ${x.proceedIf}`,
    x.stopIf && `. Per fermarsi: ${x.stopIf}`,
    x.cost !== null && `. Costo: ${euro(x.cost)}`,
    x.dueDate && `. Scadenza: ${formatDate(x.dueDate)}`,
    unlockedSpending(x) && `. Sblocca: ${unlockedSpending(x)}`,
  );

const scenarioAdjustments = ({ scenarios }: Plan) =>
  LEVERS.map(
    ({ key, shortName, unit }) =>
      `${shortName} ${toNumber(scenarios.worst[key])}${unit} e ${toNumber(scenarios.best[key])}${unit}`,
  ).join(', ');

/** Percorso per chi parte con poco, solo se scelto. */
const BootstrapSummary = ({ plan }: { plan: Plan }) => {
  if (!isBootstrapping(plan)) return null;
  const { bootstrap } = plan;
  const months = personalMonths(bootstrap);
  const { currentWork, transition, fullTimeRevenue, cashReserve, legalForm } = bootstrap;
  return (
    <>
      <h3>Partire con poco</h3>
      <Definitions
        pairs={[
          [
            'Lavoro attuale',
            currentWork &&
              joinParts(
                [
                  optionLabel(CURRENT_WORK_OPTIONS, currentWork),
                  currentWork !== 'none' && transition && lower(optionLabel(TRANSITION_OPTIONS, transition)),
                  currentWork !== 'none' &&
                    transition !== 'quit' &&
                    fullTimeRevenue !== null &&
                    `tempo pieno da ${euro(fullTimeRevenue)} di ricavi al mese`,
                ],
                ', ',
              ),
          ],
          [
            'Risparmi di casa',
            months === null
              ? ''
              : Number.isFinite(months)
                ? `Coprono ${formatDecimal(months)} mesi di vita`
                : 'Le altre entrate coprono le spese',
          ],
          ['Riserva di cassa', cashReserve === null ? '' : euro(cashReserve)],
          [
            'Come spende meno',
            SAVING_TECHNIQUES.filter((t) => bootstrap.savings[t] === 'use')
              .map((t) => SAVING_ADVICE[t].name)
              .join(', '),
          ],
          ['Forma giuridica', legalForm && optionLabel(LEGAL_FORM_OPTIONS, legalForm)],
        ]}
      />
      <ul>
        {relevantFormalities(bootstrap).map((f) => (
          <li key={f}>
            <b>{formalityAdvice(bootstrap, f).name}</b>:{' '}
            {lower(optionLabel(FORMALITY_OPTIONS, bootstrap.formalities[f]))}
          </li>
        ))}
      </ul>
    </>
  );
};

export const PlanDocument = () => {
  const { store } = useApp();
  const { plan, results, gates } = store;
  const { idea, goals, market, economics, scenarios, gates: gateAnswers } = plan;
  const { computable } = results;
  const issues = store.openIssues();
  const risks = byPriority(named(plan.risks));
  const unconfirmedCount = unconfirmed(plan).length;
  const cheaper = (item: Item<'makeOrBuy'>) =>
    makeOrBuyComparison(plan, item)
      .map((x) => `${CHEAPER_NAMES[x.cheaper]} nel ${lower(x.name)}`)
      .join(', ');

  return (
    <article className="doc" id="report">
      <h2>{idea.name || 'Piano senza nome'}</h2>
      {plan.isExample && <p>Esempio inventato: i dati non sono reali.</p>}
      <p style={{ fontSize: 18, marginTop: 10 }}>{verdict(results)}</p>
      <h3>Idea</h3>
      <Definitions
        pairs={[
          ['In una frase', idea.summary],
          ['Che cosa vende', idea.offering && optionLabel(OFFERING_OPTIONS, idea.offering)],
          ['Problema', idea.problem],
          ['Soluzione', idea.solution],
          ['Perché noi', idea.differentiation],
          ['Ricavi', idea.revenueModel],
          ['Richiesta', idea.request],
        ]}
      />
      <InBrief />
      <h3>Obiettivi e limiti</h3>
      <Definitions
        pairs={[
          [
            'Reddito desiderato',
            goals.monthlyIncome === null ? '' : `${euro(goals.monthlyIncome)} netti al mese`,
          ],
          [
            'Tempo disponibile',
            goals.weeklyHours === null ? '' : `${formatDecimal(goals.weeklyHours)} ore a settimana`,
          ],
          [
            'Perdita massima',
            goals.maxLoss === null
              ? ''
              : sentence(
                  euro(goals.maxLoss),
                  computable && `. Perdita possibile nel worst case: ${euro(results.worst.peakLoss)}`,
                ),
          ],
        ]}
      />
      <BootstrapSummary plan={plan} />
      <h3>Verifiche per proseguire</h3>
      {gates.map((v) => {
        const { decision, reason } = gateAnswers[v.key];
        return (
          <Fragment key={v.key}>
            <p>
              <b>{v.title}</b> {v.passed ? 'Criteri superati.' : 'Non ancora superata.'} Scelta:{' '}
              {lower(optionLabel(GATE_DECISIONS, decision))}
              {reason ? `. ${reason}` : ''}
            </p>
            <Criteria list={v.criteria} />
          </Fragment>
        );
      })}
      <h3>Clienti e mercato</h3>
      <Definitions
        pairs={[
          ['Cliente tipo', idea.targetCustomer],
          [
            'Clienti potenziali',
            market.potentialCustomers === null ? '' : formatInteger(market.potentialCustomers),
          ],
          ['Prove', demandTestSummary(plan)],
        ]}
      />
      <h3>Concorrenti e alternative</h3>
      <BulletList
        items={plan.competitors}
        describe={(x) =>
          sentence(
            x.prices && `, prezzi: ${x.prices}`,
            x.weaknesses && `. Punti deboli: ${x.weaknesses}`,
            x.advantage ? `. Perché noi: ${x.advantage}` : '. Confronto da completare',
          )
        }
      />
      <h3>Asset</h3>
      <BulletList
        items={plan.assets}
        describe={(x) =>
          sentence(` (${lower(labelOf('assets', 'status', x.status))})`, x.usage && `: ${x.usage}`)
        }
      />
      <h3>Opportunità</h3>
      <BulletList
        items={byPriority(plan.opportunities)}
        describe={(x) =>
          sentence(
            `, priorità ${priority(x)} su 25, prova: ${lower(labelOf('opportunities', 'evidence', x.evidence))}`,
            x.action && `. ${x.action}`,
          )
        }
      />
      <h3>Rischi</h3>
      {risks.length > 0 && (
        <div className="visual">
          <p className="note">
            In verticale l’impatto, in orizzontale la probabilità. I numeri sono quelli dell’elenco qui sotto.
            Cerchio vuoto: manca la contromisura.
          </p>
          <RiskMatrix risks={risks} />
        </div>
      )}
      <BulletList
        numbered
        items={risks}
        describe={(x) =>
          sentence(
            `, peso ${priority(x)} su 25. `,
            x.mitigation ? `Contromisura: ${x.mitigation}` : 'Contromisura da definire',
            x.warningSign && `. Segnale d’allarme: ${x.warningSign}`,
          )
        }
      />
      <h3>Piano economico</h3>
      {computable ? <YearlyTable results={results} /> : <NoNumbers />}
      <h3>Worst, base e best case</h3>
      {computable ? (
        <>
          <Chart results={results} stopCash={scenarios.stopCash} />
          <ComparisonTable results={results} />
          <p style={{ marginTop: 12, fontSize: 14 }}>
            Variazioni sul caso base, worst e best: {scenarioAdjustments(plan)}.
          </p>
          <div className="block">
            <h4>Quanto margine hai sugli imprevisti</h4>
            <p>{BREAKING_POINTS_HELP}</p>
            <BreakingPointsTable plan={plan} results={results} />
          </div>
        </>
      ) : (
        <NoNumbers />
      )}
      <h3>Quando fermarsi</h3>
      <p>{assessStopPlan(plan, results).text}</p>
      <p>{scenarios.contingencyPlan || 'Piano da completare.'}</p>
      <h3>Fare o comprare</h3>
      <BulletList
        items={economics.makeOrBuy}
        describe={(x) =>
          sentence(
            `: ${lower(labelOf('makeOrBuy', 'choice', x.choice))}`,
            computable && `. Conviene: ${cheaper(x)}`,
            x.notes && `. ${x.notes}`,
          )
        }
      />
      <h3>Decisioni</h3>
      <BulletList
        items={plan.decisions}
        describe={(x) =>
          sentence(
            ` (${lower(labelOf('decisions', 'status', x.status))}${x.date ? `, ${x.date}` : ''})`,
            x.reason && `. Motivo: ${x.reason}`,
            x.alternatives && `. Alternative scartate: ${x.alternatives}`,
          )
        }
      />
      <h3>Registro delle ipotesi</h3>
      {named(plan.hypotheses).length > 0 && (
        <div className="visual">
          <p className="note">
            In verticale quanto è decisiva, in orizzontale quanto è solida. I numeri sono quelli dell’elenco
            qui sotto. Cerchio vuoto: non ancora confermata.
          </p>
          <HypothesisMatrix hypotheses={named(plan.hypotheses)} />
        </div>
      )}
      <BulletList numbered items={plan.hypotheses} describe={hypotheses} />
      <h3>Critiche e risposte</h3>
      <BulletList
        items={plan.objections}
        describe={(x) =>
          sentence(
            ` (${lower(labelOf('objections', 'raisedBy', x.raisedBy))}). `,
            x.answer ? `Risposta, ${lower(BASIS_NAMES[x.basis])}: ${x.answer}` : 'Risposta da scrivere',
          )
        }
      />
      {unconfirmedCount > 0 && (
        <p>Il piano contiene {unconfirmedCount} proposte dell’IA non ancora verificate.</p>
      )}
      <h3>Punti da rivedere</h3>
      {issues.length ? (
        <ul className="find">
          <IssueList issues={issues} />
        </ul>
      ) : (
        <p>Nessun punto aperto.</p>
      )}
      <Overview />
    </article>
  );
};
