import { Fragment } from 'react';
import { type Unconfirmed, unconfirmed } from '../../shared/domain/unconfirmed.ts';
import { euro, formatDate } from '../../shared/formatting.ts';
import { named, readPath } from '../../shared/schema/plan.ts';
import { proposableField } from '../../shared/schema/proposableFields.ts';
import { type Item, SECTIONS } from '../../shared/schema/sections.ts';
import { STEPS } from '../../shared/steps.ts';
import { Figures, IssueList, StepHeader } from '../components/common.tsx';
import { NumberField, TextAreaField } from '../components/fields.tsx';
import { GatePanel } from '../components/gatePanel.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { confirmField, confirmItem } from '../planActions.ts';
import { StepLink } from '../routes.tsx';
import { useApp } from '../useApp.tsx';

/** Che cosa si può comprare se la prova riesce: spesa, importo o entrambi. */
export const unlockedSpending = ({ unlocks, unlockedAmount }: Item<'hypotheses'>) =>
  [unlocks.trim(), unlockedAmount === null ? '' : euro(unlockedAmount)].filter(Boolean).join(' ');

const Register = () => {
  const hypotheses = named(useApp().store.plan.hypotheses);
  if (!hypotheses.length) return null;
  const count = (basis: Item<'hypotheses'>['basis']) => hypotheses.filter((x) => x.basis === basis).length;
  return (
    <div className="box">
      <Figures
        items={[
          { label: 'Fatti', value: count('fact') },
          { label: 'Stime', value: count('estimate') },
          { label: 'Ipotesi', value: count('hypothesis') },
        ]}
      />
    </div>
  );
};

const TestFirst = () => {
  const cost = (x: Item<'hypotheses'>) => x.cost ?? Number.MAX_VALUE;
  const hypotheses = named(useApp().store.plan.hypotheses)
    .filter((x) => x.importance !== '1' && (x.outcome === 'pending' || x.outcome === 'running'))
    .sort((a, b) => Number(b.importance) - Number(a.importance) || cost(a) - cost(b));
  if (!hypotheses.length) return null;
  const details = (x: Item<'hypotheses'>) =>
    [
      x.cost === null ? 'costo da indicare' : `costo ${euro(x.cost)}`,
      x.dueDate ? `entro il ${formatDate(x.dueDate)}` : 'scadenza da indicare',
      unlockedSpending(x) && `sblocca: ${unlockedSpending(x)}`,
    ]
      .filter(Boolean)
      .join(', ');
  return (
    <>
      <h3>Da provare per prime</h3>
      <ol className="test-order">
        {hypotheses.map((x) => (
          <li key={keyOf(x)}>
            <b>{x.name}</b>
            {details(x)}
          </li>
        ))}
      </ol>
    </>
  );
};

const UnconfirmedProposals = () => {
  const app = useApp();
  const { plan } = app.store;
  const proposals = unconfirmed(plan);
  if (!proposals.length) return null;
  const describe = (x: Unconfirmed) =>
    x.type === 'field'
      ? {
          key: x.path,
          title: proposableField(x.path)?.label,
          text: String(readPath(plan, x.path) ?? ''),
          confirm: () => confirmField(app, x.path),
        }
      : {
          key: keyOf(x.item),
          title: x.item.name || 'Senza nome',
          text: SECTIONS[x.section].name,
          confirm: () => confirmItem(app, x.item),
        };
  return (
    <>
      <h3>Proposte dell’IA da verificare</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        Sono nel piano, ma restano ipotesi. Controlla la fonte o il calcolo, poi confermale.
      </p>
      <ul className="to-confirm">
        {proposals.map(describe).map(({ key, title, text, confirm }) => (
          <li key={key}>
            <span>
              <b>{title}</b>
              {text}
            </span>
            <button type="button" className="btn" onClick={confirm}>
              Ho verificato
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};

const AllIssues = () => {
  const { store } = useApp();
  const groups = STEPS.map((step) => ({ ...step, issues: store.openIssues(step.key) })).filter(
    (g) => g.issues.length,
  );
  if (!groups.length)
    return <p>Nessun punto aperto. Fai rileggere il piano a qualcuno che non conosce l’idea.</p>;
  return groups.map((g) => (
    <Fragment key={g.key}>
      <p style={{ marginTop: 20 }}>
        <StepLink step={g.key} style={{ color: 'inherit', fontWeight: 600 }}>
          {g.name}
        </StepLink>
      </p>
      <ul className="find">
        <IssueList issues={g.issues} />
      </ul>
    </Fragment>
  ));
};

export const ValidationView = () => (
  <>
    <StepHeader title="Cosa devi ancora dimostrare?">
      Il registro raccoglie le affermazioni da cui dipende il piano. È un fatto se hai una prova, una stima se
      hai un calcolo, un’ipotesi se è solo un’idea tua o dell’IA. Verifica per prime quelle decisive e poco
      costose da provare.
    </StepHeader>
    <Register />
    <TestFirst />
    <ItemList section="hypotheses" />
    <UnconfirmedProposals />
    <h3>Critiche ricevute</h3>
    <p className="lead" style={{ marginTop: 0 }}>
      Fai leggere il <StepLink step="summary">riepilogo</StepLink> ad almeno tre persone: un esperto del
      settore, un commercialista e uno scettico. Le critiche simulate dall’IA aiutano a prepararti, ma non
      contano come lettori.
    </p>
    <ItemList section="objections" />
    <GatePanel gate="objections">
      <NumberField
        path="gates.objections.readers"
        label="Persone che hanno criticato il piano"
        className="full"
      />
      <TextAreaField
        path="idea.request"
        label="La richiesta in una frase"
        help="Che cosa chiedi, per farne che cosa e che cosa offri in cambio."
      />
    </GatePanel>
    <h3>Tutti i punti da rivedere</h3>
    <AllIssues />
  </>
);
