import { type ReactNode, useState } from 'react';
import { COMPARISON_HELP, LEVER_HELP } from '../../shared/content/scenariosHelp.ts';
import { ADJUSTED_SCENARIOS, LEVERS, type Lever, leverLabel, SCENARIOS } from '../../shared/domain/levers.ts';
import { margins, sharePercent, tightMargins } from '../../shared/domain/margins.ts';
import type { ScenarioResult } from '../../shared/domain/model/types.ts';
import {
  assessStopPlan,
  needsStopCash,
  stopCashWorks,
  suggestedStopCash,
} from '../../shared/domain/stopPlan.ts';
import {
  currentPreset,
  leverEffect,
  PRESETS,
  type Preset,
  wrongDirection,
} from '../../shared/domain/variations.ts';
import { euro } from '../../shared/formatting.ts';
import { Chart } from '../components/chart.tsx';
import { Figures, NoNumbers, StepHeader } from '../components/common.tsx';
import { NumberField, NumberInput, TextAreaField, usePath } from '../components/fields.tsx';
import { GatePanel } from '../components/gatePanel.tsx';
import { InlineInfo } from '../components/infoTip.tsx';
import {
  BREAKING_POINTS_HELP,
  BreakingPointsTable,
  ComparisonTable,
  MarginBar,
  withUnit,
} from '../components/tables.tsx';
import { StepLink } from '../routes.tsx';
import { useApp } from '../useApp.tsx';

/** Che cosa succede alla cassa in uno scenario, detto a parole. */
const cashStory = ({ firstNegativeMonth, minimumCash, minimumCashMonth }: ScenarioResult) =>
  firstNegativeMonth
    ? `i soldi finiscono al mese ${firstNegativeMonth}`
    : `i soldi bastano, e nel momento più difficile, al mese ${minimumCashMonth}, restano ${euro(minimumCash)}`;

const ChartReading = () => {
  const { base, worst, best } = useApp().store.results;
  return (
    <div className="reading">
      <p>
        <b>Come si legge.</b> Ogni linea sono i soldi sul conto, mese per mese. Se scende vuol dire che spendi
        più di quanto incassi: all’inizio è normale. Se tocca lo zero, non puoi più pagare.
      </p>
      <ul>
        <li>Se va come previsto, {cashStory(base)}.</li>
        <li>Se va male tutto insieme, {cashStory(worst)}.</li>
        <li>Se va meglio del previsto, {cashStory(best)}.</li>
      </ul>
    </div>
  );
};

/** Una sola domanda al posto di sedici numeri. */
const Presets = () => {
  const { store, toasts } = useApp();
  const { plan } = store;
  const current = currentPreset(plan);
  const apply = ({ name, values }: Preset) => {
    const { scenarios } = plan;
    const before = {
      worst: { ...scenarios.worst },
      best: { ...scenarios.best },
      aiFields: { ...plan.aiFields },
    };
    store.update(plan, () => {
      for (const scenario of ADJUSTED_SCENARIOS) {
        Object.assign(scenarios[scenario], values[scenario]);
        for (const { key } of LEVERS) delete plan.aiFields[`scenarios.${scenario}.${key}`];
      }
    });
    toasts.show(`Variazioni impostate: ${name.toLowerCase()}.`, () =>
      store.update(plan, () => {
        Object.assign(scenarios.worst, before.worst);
        Object.assign(scenarios.best, before.best);
        plan.aiFields = before.aiFields;
      }),
    );
  };
  return (
    <fieldset className="presets">
      <legend>Quanto sei sicuro dei tuoi numeri?</legend>
      {PRESETS.map((preset) => (
        <button
          key={preset.key}
          type="button"
          aria-pressed={preset === current}
          onClick={() => apply(preset)}
        >
          <b>{preset.name}</b>
          <span>{preset.description}</span>
        </button>
      ))}
      <p className="note">
        {current ? '' : 'Ora usi variazioni tue: scegliendo una risposta le sostituisci. '}
        Meno prove hai, più i numeri possono cambiare. Le ampiezze sono scelte dall’app, non statistiche.
      </p>
    </fieldset>
  );
};

const VARIATION_NAMES = { worst: 'se va male', best: 'se va bene' } as const;

const Effect = ({ lever }: { lever: Lever }) => {
  const { plan } = useApp().store;
  const { worst, best } = plan.scenarios;
  const effect = leverEffect(plan, lever.key);
  const wrong = ADJUSTED_SCENARIOS.filter((s) => wrongDirection(lever, s, plan.scenarios[s][lever.key]));
  return (
    <>
      <small>
        {effect
          ? `${effect.subject}: ${effect.after(0)}. Se va male ${effect.after(worst[lever.key])}, se va bene ${effect.after(best[lever.key])}.`
          : 'Nel tuo piano questa voce manca: cambiarla non ha effetto.'}
      </small>
      {wrong.map((s) => (
        <small key={s} className="wrong">
          Controlla il segno: così, {VARIATION_NAMES[s]}, questa voce{' '}
          {s === 'worst' ? 'migliora' : 'peggiora'}.
        </small>
      ))}
    </>
  );
};

const AdjustmentInput = ({ path, label }: { path: string; label: string }) => (
  <NumberInput binding={usePath(path)} hiddenLabel={label} />
);

const Adjustments = () => (
  <div className="scroll">
    <table className="adjustments">
      <thead>
        <tr>
          <th>Che cosa cambia</th>
          <th>Se va male (worst)</th>
          <th>Se va bene (best)</th>
        </tr>
      </thead>
      <tbody>
        {LEVERS.map((lever) => {
          const label = leverLabel(lever);
          return (
            <tr key={lever.key}>
              <td>
                {label}
                <InlineInfo label={lever.name} text={LEVER_HELP[lever.key].meaning} />
                <Effect lever={lever} />
              </td>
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

/** Aperto da subito solo se le variazioni sono già state cambiate a mano. */
const FineTuning = () => {
  const { plan } = useApp().store;
  const [open, setOpen] = useState(() => !currentPreset(plan));
  return (
    <details className="tune" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Regola le variazioni una per una</summary>
      <p className="lead">
        I numeri sono differenze rispetto al piano economico, non valori nuovi: -20 sui volumi vuol dire il
        20% in meno. Il segno meno abbassa, senza segno aumenta. Per i costi, quindi, è il numero positivo a
        peggiorare le cose. Scrivi 0 per lasciare la voce com’è. Sotto ogni nome vedi l’effetto sui tuoi
        numeri.
      </p>
      <Adjustments />
    </details>
  );
};

const LEGEND: readonly { share: number; holds: boolean; text: ReactNode }[] = [
  { share: 0.3, holds: true, text: 'Barra corta: anche se va male, hai ancora molto margine.' },
  { share: 0.9, holds: true, text: 'Barra vicina alla linea: reggi per poco. Basta che vada un po’ peggio.' },
  {
    share: 1.3,
    holds: false,
    text: 'Barra oltre la linea: i soldi finiscono anche se tutto il resto va come previsto.',
  },
];

/** Come leggere i punti di rottura: legenda, esempio con i numeri del piano e che cosa fare. */
const BreakingPoints = () => {
  const { plan, results } = useApp().store;
  if (!results.computable) return <NoNumbers />;
  if (results.base.minimumCash < 0) return <BreakingPointsTable plan={plan} results={results} />;
  const list = margins(plan, results);
  const example = list.find((m) => m.breaksAt !== null && m.worst && m.share);
  const weak = tightMargins(list).slice(0, 3);
  return (
    <>
      <ul className="bar-legend">
        {LEGEND.map(({ share, holds, text }) => (
          <li key={share}>
            <MarginBar share={share} holds={holds} />
            <span>{text}</span>
          </li>
        ))}
      </ul>
      {example && example.breaksAt !== null && (
        <p className="reading">
          <b>Leggiamo la prima riga.</b> «{example.lever.name}»: se cambia solo questo, i soldi finiscono con{' '}
          {withUnit(example.breaksAt, example.lever)}. Nel tuo worst case hai scritto{' '}
          {withUnit(example.worst, example.lever)}, cioè il {sharePercent(example)}% di quel limite:{' '}
          {example.holds ? 'il piano regge.' : 'il piano non regge.'} Ora chiediti: quanto è probabile che
          succeda davvero?
        </p>
      )}
      <BreakingPointsTable plan={plan} results={results} />
      <div className="reading">
        {weak.length ? (
          <>
            <p>
              <b>Da dove cominciare.</b> Queste voci hanno poco margine o nessuno:
            </p>
            <ul>
              {weak.map(({ lever }) => (
                <li key={lever.key}>
                  <b>{lever.name}</b>: {LEVER_HELP[lever.key].remedy}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>
            <b>Buon segno.</b> Presa da sola, nessuna voce si avvicina al punto di rottura. Più problemi
            insieme possono comunque finire la cassa: lo vedi nella linea «Worst case» del grafico in alto.
          </p>
        )}
      </div>
    </>
  );
};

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
        Quanto avresti perso chiudendo nel mese peggiore: i soldi che hai messo, più i debiti da restituire,
        meno ciò che resta sul conto.
        <InlineInfo
          label="Quanto puoi perdere"
          text="I debiti sono il prestito e l’IVA da versare. Non conta quanto ricaveresti dai beni usati, i crediti da incassare, l’IVA a credito e le fatture o imposte ancora da pagare."
        />
      </p>
      <Figures
        items={[
          ...SCENARIOS.map((s) => ({ label: s.name, value: euro(results[s.key].peakLoss) })),
          { label: 'La tua perdita massima', value: maxLoss === null ? 'da indicare' : euro(maxLoss) },
        ]}
      />
      {maxLoss === null && (
        <p>
          Scrivi quanto puoi permetterti di perdere nel passo <StepLink step="idea">Idea</StepLink>: serve a
          capire quando fermarti.
        </p>
      )}
      <p>{assessStopPlan(plan, results).text}</p>
    </div>
  );
};

const SuggestedStop = () => {
  const { store } = useApp();
  const { plan, results } = store;
  const suggestion = suggestedStopCash(plan, results);
  if (suggestion === null)
    return needsStopCash(plan, results) && results.base.minimumCash >= 0 ? (
      <p className="full">
        Con questi numeri nessuna soglia ti ferma in tempo: nel worst case superi la perdita massima mentre la
        cassa è ancora alta, perché i soldi sono già spesi. Riduci o rimanda gli investimenti e le spese
        iniziali, oppure rivedi la perdita massima.
      </p>
    ) : null;
  const { stopCash } = plan.scenarios;
  if (stopCash !== null && stopCashWorks(plan, results, stopCash)) return null; // va già bene quella scritta
  return (
    <p className="full">
      <button
        type="button"
        className="btn pri"
        onClick={() =>
          store.update(plan, () => {
            plan.scenarios.stopCash = suggestion;
            delete plan.aiFields['scenarios.stopCash'];
          })
        }
      >
        Usa la soglia suggerita: {euro(suggestion)}
      </button>
      <small className="hint">
        Non scatta se va tutto come previsto, e nel worst case ti ferma prima che i soldi finiscano
        {plan.goals.maxLoss === null ? '' : ' e che tu superi la perdita massima'}.
      </small>
    </p>
  );
};

export const ScenariosView = () => {
  const { plan, results } = useApp().store;
  const { computable } = results;
  return (
    <>
      <StepHeader title="E se va male? E se va bene?">
        Nessuna previsione è esatta. Qui provi il tuo piano in due versioni: una in cui va male quasi tutto
        (worst case) e una in cui va meglio del previsto (best case). Non devi indovinare il futuro: devi
        capire quali imprevisti ti metterebbero in crisi e decidere prima che cosa fare.
      </StepHeader>
      <h3>1. Quanto possono cambiare le cose</h3>
      <Presets />
      <FineTuning />
      <h3>2. Che cosa succede ai tuoi soldi</h3>
      <Chart results={results} stopCash={plan.scenarios.stopCash} />
      {computable && <ChartReading />}
      <p className="note">
        Il worst case peggiora tutto insieme, cosa rara: serve a decidere quando fermarti, non è la somma da
        avere in banca.
      </p>
      <h3>Confronto</h3>
      {computable ? <ComparisonTable results={results} help={COMPARISON_HELP} /> : <NoNumbers />}
      <h3>3. Dove si rompe il piano</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        {BREAKING_POINTS_HELP}
      </p>
      <BreakingPoints />
      <h3>Quale voce pesa di più</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        Quanti soldi in meno avresti nel momento più difficile se una sola voce peggiorasse del 10%. Le prime
        due o tre sono quelle da stimare con più cura; sulle ultime puoi accontentarti.
      </p>
      {computable ? <LeverWeights /> : <NoNumbers />}
      <h3>4. Quando ti fermi</h3>
      {computable ? <PossibleLoss /> : <NoNumbers />}
      <div className="g2">
        <NumberField
          path="scenarios.stopCash"
          label="Cassa sotto la quale ti fermi (€)"
          help="Decidila ora: a metà strada è molto più difficile."
          info="Se i soldi sul conto scendono sotto questa cifra, smetti di spendere e applichi il piano scritto qui sotto. Deve bastare a chiudere in ordine: ultimi stipendi, fornitori, imposte. Nel grafico è la linea tratteggiata."
          className="full"
        />
        <SuggestedStop />
        <TextAreaField
          path="scenarios.contingencyPlan"
          label="Cosa fai se si avvicina il worst case"
          help="Cosa tagli, cosa rinvii, a chi chiedi denaro e come chiudi se raggiungi la soglia."
          info="Scrivi azioni concrete, in ordine. Esempio: «Se a giugno ho meno di 15 clienti, rinvio l’assunzione e dimezzo la pubblicità. Se la cassa scende sotto la soglia, disdico il magazzino e chiudo con i fornitori»."
        />
      </div>
      <GatePanel gate="finances" />
    </>
  );
};
