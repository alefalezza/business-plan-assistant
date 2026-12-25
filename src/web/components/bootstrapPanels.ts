/* Riquadri del percorso per chi parte con poco, uno per ciascuno dei passi Idea, Piano economico e Decisioni. */
import { html, nothing } from 'lit-html';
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
import type { App } from '../app.ts';
import { advice, sourceLimits, sourceLine } from './advice.ts';
import { planFields } from './fields.ts';

export const formalityAdvice = (bootstrap: Bootstrap, formality: Formality) =>
  formality === 'employer' && bootstrap.currentWork === 'publicEmployee'
    ? PUBLIC_EMPLOYEE_ADVICE
    : FORMALITY_ADVICE[formality];

const fullTimeText = ({ store }: App) => {
  const { plan, results } = store;
  const { bootstrap } = plan;
  if (!hasJob(bootstrap) || bootstrap.transition === 'quit' || !bootstrap.fullTimeRevenue) return nothing;
  if (!results.computable)
    return html`<p>Compila il piano economico per sapere in quale mese arrivi a quei ricavi.</p>`;
  const month = fullTimeMonth(plan, results);
  return html`<p>
    ${
      month
        ? `Nel caso base arrivi a ${euro(bootstrap.fullTimeRevenue)} di ricavi al mese ${month}: fino ad allora conta sul tuo lavoro attuale.`
        : `Nel caso base non arrivi a ${euro(bootstrap.fullTimeRevenue)} di ricavi al mese entro 36 mesi.`
    }
  </p>`;
};

const householdText = ({ store }: App) => {
  const months = personalMonths(store.plan.bootstrap);
  if (months === null) return nothing;
  return html`<p>
    ${
      Number.isFinite(months)
        ? `I risparmi di casa coprono ${formatDecimal(months)} mesi di vita, senza contare i ricavi dell’impresa.`
        : 'Le altre entrate coprono le spese di casa.'
    }
  </p>`;
};

const startPanel = (app: App) => {
  const { select, numberField } = planFields(app);
  const { bootstrap } = app.store.plan;
  const list = [AFFORDABLE_LOSS_ADVICE, GRADUAL_START_ADVICE, TEST_FIRST_ADVICE];
  return html`<section class="gate bootstrap" id="bootstrap-start" aria-label="Avvio graduale">
    <p>
      Il percorso continua nel <a href="#economics">Piano economico</a>, con la riserva di cassa e i modi per
      spendere meno, e nelle <a href="#decisions">Decisioni</a>, con forma giuridica e adempimenti.
    </p>
    <h3>Inizia per gradi</h3>
    ${list.map(advice)}
    <div class="g2">
      ${select('bootstrap.currentWork', 'Il tuo lavoro oggi', CURRENT_WORK_OPTIONS)}
      ${
        hasJob(bootstrap)
          ? html`${select('bootstrap.transition', 'Che cosa ne fai', TRANSITION_OPTIONS)}
            ${
              bootstrap.transition === 'quit'
                ? nothing
                : numberField(
                    'bootstrap.fullTimeRevenue',
                    'Ricavi al mese per passare al tempo pieno (€)',
                    'Senza IVA. Fissali ora: è la soglia per lasciare il lavoro.',
                    'full',
                  )
            }`
          : nothing
      }
    </div>
    ${fullTimeText(app)}
    <h3>Tieni separati i soldi di casa</h3>
    <div class="g2">
      ${numberField('bootstrap.livingCosts', 'Spese di casa al mese (€)')}
      ${numberField('bootstrap.otherIncome', 'Altre entrate al mese (€)', 'Stipendio che tieni, partner, affitti.')}
      ${numberField('bootstrap.personalSavings', 'Risparmi che non metti nell’impresa (€)', undefined, 'full')}
    </div>
    ${householdText(app)} ${sourceLimits(list)}
  </section>`;
};

/** Domanda iniziale e, se la risposta è sì, avvio graduale. */
export const bootstrapStart = (app: App) =>
  html`<h3>Vuoi partire con poco?</h3>
    <div class="g2">
      ${planFields(app).select('bootstrap.enabled', 'Aggiungi il percorso per chi parte con poco capitale', BOOTSTRAP_CHOICES, 'full')}
    </div>
    ${isBootstrapping(app.store.plan) ? startPanel(app) : nothing}`;

const adviceWithChoice = (app: App, path: string, item: NamedAdvice, options: readonly Option[]) =>
  html`<li>
    ${planFields(app).select(path, item.name, options)}
    <p>${item.text}${sourceLine(item.sources)}</p>
  </li>`;

export const bootstrapCosts = (app: App) => {
  const { plan, results } = app.store;
  if (!isBootstrapping(plan)) return nothing;
  const techniques = SAVING_TECHNIQUES.map((key) => ({ key, item: SAVING_ADVICE[key] }));
  const suggestion = results.computable
    ? `${RESERVE_MONTHS} mesi di spese fisse e personale sono ${euro(suggestedReserve(results))}.`
    : 'Un minimo prudente è due mesi di spese fisse e personale.';
  return html`<section class="gate bootstrap" id="bootstrap-costs" aria-label="Partire con poco: costi e riserva">
    <h3>Partire con poco: la riserva da non tagliare</h3>
    ${advice(CASH_RESERVE_ADVICE)}
    <div class="g2">
      ${planFields(app).numberField('bootstrap.cashReserve', 'Riserva di cassa dell’impresa (€)', `${suggestion} Non è la soglia per fermarti: è più alta, o uguale.`, 'full')}
    </div>
    <h3>Partire con poco: come spendere meno</h3>
    <p>Segna che cosa usi. L’effetto entra nei conti solo quando aggiorni le voci del piano.</p>
    <ul class="choices">
      ${techniques.map(({ key, item }) => adviceWithChoice(app, `bootstrap.savings.${key}`, item, SAVING_OPTIONS))}
    </ul>
    ${sourceLimits([CASH_RESERVE_ADVICE, ...techniques.map((t) => t.item)])}
  </section>`;
};

export const bootstrapFormalities = (app: App) => {
  const { plan } = app.store;
  if (!isBootstrapping(plan)) return nothing;
  const formalities = relevantFormalities(plan.bootstrap).map((key) => ({
    key,
    item: formalityAdvice(plan.bootstrap, key),
  }));
  return html`<section class="gate bootstrap" id="bootstrap-formalities" aria-label="Partire con poco: adempimenti">
    <h3>Partire con poco: forma giuridica e adempimenti</h3>
    ${advice(LEGAL_FORM_ADVICE)}
    <div class="g2">
      ${planFields(app).select('bootstrap.legalForm', 'Forma giuridica', LEGAL_FORM_OPTIONS, 'full')}
    </div>
    <p>
      Se firmi una garanzia personale, per esempio alla banca, rispondi tu anche con una società.
    </p>
    <p>Segui quest’ordine. Regole e importi cambiano: fai confermare tutto al commercialista.</p>
    <ul class="choices">
      ${formalities.map(({ key, item }) => adviceWithChoice(app, `bootstrap.formalities.${key}`, item, FORMALITY_OPTIONS))}
    </ul>
    ${sourceLimits([LEGAL_FORM_ADVICE, ...formalities.map((f) => f.item)])}
  </section>`;
};
