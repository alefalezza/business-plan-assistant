/* Riquadri del percorso per chi parte con poco, uno per ciascuno dei passi Idea, Piano economico e Decisioni. */
import {
  AFFORDABLE_LOSS_ADVICE,
  CASH_RESERVE_ADVICE,
  FORMALITY_ADVICE,
  GRADUAL_START_ADVICE,
  LEGAL_FORM_ADVICE,
  type NamedAdvice,
  PUBLIC_EMPLOYEE_ADVICE,
  SAVING_ADVICE,
  TEST_FIRST_ADVICE,
} from '../../shared/content/bootstrap.ts';
import {
  fullTimeMonth,
  hasJob,
  isBootstrapping,
  personalMonths,
  relevantFormalities,
  suggestedReserve,
} from '../../shared/domain/bootstrap.ts';
import { RESERVE_MONTHS } from '../../shared/domain/thresholds.ts';
import { euro, formatDecimal } from '../../shared/formatting.ts';
import {
  BOOTSTRAP_CHOICES,
  type Bootstrap,
  CURRENT_WORK_OPTIONS,
  FORMALITY_OPTIONS,
  type Formality,
  LEGAL_FORM_OPTIONS,
  SAVING_OPTIONS,
  SAVING_TECHNIQUES,
  TRANSITION_OPTIONS,
} from '../../shared/schema/bootstrap.ts';
import type { Option } from '../../shared/schema/sections.ts';
import { StepLink } from '../routes.tsx';
import { useApp } from '../useApp.tsx';
import { Advice, SourceLimits, SourceLine } from './advice.tsx';
import { NumberField, SelectField } from './fields.tsx';

export const formalityAdvice = (bootstrap: Bootstrap, formality: Formality) =>
  formality === 'employer' && bootstrap.currentWork === 'publicEmployee'
    ? PUBLIC_EMPLOYEE_ADVICE
    : FORMALITY_ADVICE[formality];

const FullTimeText = () => {
  const { plan, results } = useApp().store;
  const { bootstrap } = plan;
  if (!hasJob(bootstrap) || bootstrap.transition === 'quit' || !bootstrap.fullTimeRevenue) return null;
  if (!results.computable)
    return <p>Compila il piano economico per sapere in quale mese arrivi a quei ricavi.</p>;
  const month = fullTimeMonth(plan, results);
  return (
    <p>
      {month
        ? `Nel caso base arrivi a ${euro(bootstrap.fullTimeRevenue)} di ricavi al mese ${month}: fino ad allora conta sul tuo lavoro attuale.`
        : `Nel caso base non arrivi a ${euro(bootstrap.fullTimeRevenue)} di ricavi al mese entro 36 mesi.`}
    </p>
  );
};

const HouseholdText = () => {
  const months = personalMonths(useApp().store.plan.bootstrap);
  if (months === null) return null;
  return (
    <p>
      {Number.isFinite(months)
        ? `I risparmi di casa coprono ${formatDecimal(months)} mesi di vita, senza contare i ricavi dell’impresa.`
        : 'Le altre entrate coprono le spese di casa.'}
    </p>
  );
};

const START_ADVICE = [AFFORDABLE_LOSS_ADVICE, GRADUAL_START_ADVICE, TEST_FIRST_ADVICE];

const StartPanel = () => {
  const { bootstrap } = useApp().store.plan;
  return (
    <section className="gate bootstrap" id="bootstrap-start" aria-label="Avvio graduale">
      <p>
        Il percorso continua nel <StepLink step="economics">Piano economico</StepLink>, con la riserva di
        cassa e i modi per spendere meno, e nelle <StepLink step="decisions">Decisioni</StepLink>, con forma
        giuridica e adempimenti.
      </p>
      <h3>Inizia per gradi</h3>
      {START_ADVICE.map((advice) => (
        <Advice key={advice.text} advice={advice} />
      ))}
      <div className="g2">
        <SelectField path="bootstrap.currentWork" label="Il tuo lavoro oggi" options={CURRENT_WORK_OPTIONS} />
        {hasJob(bootstrap) && (
          <SelectField path="bootstrap.transition" label="Che cosa ne fai" options={TRANSITION_OPTIONS} />
        )}
        {hasJob(bootstrap) && bootstrap.transition !== 'quit' && (
          <NumberField
            path="bootstrap.fullTimeRevenue"
            label="Ricavi al mese per passare al tempo pieno (€)"
            help="Senza IVA. Fissali ora: è la soglia per lasciare il lavoro."
            className="full"
          />
        )}
      </div>
      <FullTimeText />
      <h3>Tieni separati i soldi di casa</h3>
      <div className="g2">
        <NumberField path="bootstrap.livingCosts" label="Spese di casa al mese (€)" />
        <NumberField
          path="bootstrap.otherIncome"
          label="Altre entrate al mese (€)"
          help="Stipendio che tieni, partner, affitti."
        />
        <NumberField
          path="bootstrap.personalSavings"
          label="Risparmi che non metti nell’impresa (€)"
          className="full"
        />
      </div>
      <HouseholdText />
      <SourceLimits list={START_ADVICE} />
    </section>
  );
};

/** Domanda iniziale e, se la risposta è sì, avvio graduale. */
export const BootstrapStart = () => (
  <>
    <h3>Vuoi partire con poco?</h3>
    <div className="g2">
      <SelectField
        path="bootstrap.enabled"
        label="Aggiungi il percorso per chi parte con poco capitale"
        options={BOOTSTRAP_CHOICES}
        className="full"
      />
    </div>
    {isBootstrapping(useApp().store.plan) && <StartPanel />}
  </>
);

const AdviceWithChoice = ({
  path,
  item,
  options,
}: {
  path: string;
  item: NamedAdvice;
  options: readonly Option[];
}) => (
  <li>
    <SelectField path={path} label={item.name} options={options} />
    <p>
      {item.text}
      <SourceLine keys={item.sources} />
    </p>
  </li>
);

export const BootstrapCosts = () => {
  const { plan, results } = useApp().store;
  if (!isBootstrapping(plan)) return null;
  const techniques = SAVING_TECHNIQUES.map((key) => ({ key, item: SAVING_ADVICE[key] }));
  const suggestion = results.computable
    ? `${RESERVE_MONTHS} mesi di spese fisse e personale sono ${euro(suggestedReserve(results))}.`
    : 'Un minimo prudente è due mesi di spese fisse e personale.';
  return (
    <section className="gate bootstrap" id="bootstrap-costs" aria-label="Partire con poco: costi e riserva">
      <h3>Partire con poco: la riserva da non tagliare</h3>
      <Advice advice={CASH_RESERVE_ADVICE} />
      <div className="g2">
        <NumberField
          path="bootstrap.cashReserve"
          label="Riserva di cassa dell’impresa (€)"
          help={`${suggestion} Non è la soglia per fermarti: è più alta, o uguale.`}
          className="full"
        />
      </div>
      <h3>Partire con poco: come spendere meno</h3>
      <p>Segna che cosa usi. L’effetto entra nei conti solo quando aggiorni le voci del piano.</p>
      <ul className="choices">
        {techniques.map(({ key, item }) => (
          <AdviceWithChoice
            key={key}
            path={`bootstrap.savings.${key}`}
            item={item}
            options={SAVING_OPTIONS}
          />
        ))}
      </ul>
      <SourceLimits list={[CASH_RESERVE_ADVICE, ...techniques.map((t) => t.item)]} />
    </section>
  );
};

export const BootstrapFormalities = () => {
  const { plan } = useApp().store;
  if (!isBootstrapping(plan)) return null;
  const formalities = relevantFormalities(plan.bootstrap).map((key) => ({
    key,
    item: formalityAdvice(plan.bootstrap, key),
  }));
  return (
    <section className="gate bootstrap" id="bootstrap-formalities" aria-label="Partire con poco: adempimenti">
      <h3>Partire con poco: forma giuridica e adempimenti</h3>
      <Advice advice={LEGAL_FORM_ADVICE} />
      <div className="g2">
        <SelectField
          path="bootstrap.legalForm"
          label="Forma giuridica"
          options={LEGAL_FORM_OPTIONS}
          className="full"
        />
      </div>
      <p>Se firmi una garanzia personale, per esempio alla banca, rispondi tu anche con una società.</p>
      <p>Segui quest’ordine. Regole e importi cambiano: fai confermare tutto al commercialista.</p>
      <ul className="choices">
        {formalities.map(({ key, item }) => (
          <AdviceWithChoice
            key={key}
            path={`bootstrap.formalities.${key}`}
            item={item}
            options={FORMALITY_OPTIONS}
          />
        ))}
      </ul>
      <SourceLimits list={[LEGAL_FORM_ADVICE, ...formalities.map((f) => f.item)]} />
    </section>
  );
};
