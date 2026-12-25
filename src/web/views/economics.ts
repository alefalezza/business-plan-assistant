import { html, nothing } from 'lit-html';
import { breakEvenQuantity } from '../../shared/domain/makeOrBuy.ts';
import { euro, formatInteger, toNumber as value } from '../../shared/formatting.ts';
import { named, TAX_REGIMES, VAT_REGIMES } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { bootstrapCosts } from '../components/bootstrapPanels.ts';
import { amount, figures, noNumbers, stepHeader } from '../components/common.ts';
import { planFields } from '../components/fields.ts';
import { list } from '../components/itemList.ts';
import { CHEAPER_NAMES, makeOrBuyComparison, yearlyTable } from '../components/tables.ts';

const MONTH_NAMES = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

const keyFigures = ({ store }: App) => {
  const { computable, base } = store.results;
  if (!computable) return noNumbers;
  return figures([
    { label: 'Ricavi di pareggio, anno 3', value: euro(base.years[2]?.breakEvenRevenue) },
    {
      label: 'Primo anno in utile',
      value: base.firstProfitableYear ? `anno ${base.firstProfitableYear}` : 'nessuno',
    },
    { label: `Cassa minima, mese ${base.minimumCashMonth}`, value: amount(base.minimumCash) },
  ]);
};

const supplierComparison = ({ store }: App) => {
  const { plan, results } = store;
  const items = named(plan.economics.makeOrBuy);
  if (!items.length || !results.computable) return nothing;
  return html`<div class="scroll">
      <table class="make-or-buy">
        <thead>
          <tr>
            <th>Costo in 36 mesi</th>
            <th>Interno</th>
            <th>Esterno</th>
            <th>Conviene</th>
          </tr>
        </thead>
        ${items.map((item) => {
          const breakEven = value(item.quantityPerUnit) ? breakEvenQuantity(item) : null;
          return html`<tbody>
            <tr class="t">
              <td colspan="4">
                ${item.name}${
                  breakEven
                    ? html`<small>Pari costo a ${formatInteger(breakEven)} unità al mese</small>`
                    : nothing
                }
              </td>
            </tr>
            ${makeOrBuyComparison(plan, item).map(
              (x) =>
                html`<tr>
                  <td>${x.name}</td>
                  <td>${euro(x.make)}</td>
                  <td>${euro(x.buy)}</td>
                  <td>${CHEAPER_NAMES[x.cheaper]}</td>
                </tr>`,
            )}
          </tbody>`;
        })}
      </table>
    </div>
    <p class="note" style="margin-bottom:16px">
      Costo di gestione più ammortamento, senza imposte e interessi. Valuta anche qualità, controllo e
      dipendenza dal fornitore.
    </p>`;
};

const vatSummary = ({ store }: App) => {
  const { plan, results } = store;
  if (!results.computable || plan.economics.vatRegime === '' || plan.economics.vatRegime === 'none')
    return nothing;
  const { months, maxVatCredit } = results.base;
  const peakMonth = months.find((m) => -m.vatPosition >= maxVatCredit - 0.5)?.month;
  const final = months.at(-1)?.vatPosition ?? 0;
  const prepaid =
    maxVatCredit >= 1
      ? `Nel caso base anticipi fino a ${euro(maxVatCredit)} di IVA, al mese ${peakMonth}. `
      : '';
  const balance =
    final < -0.5
      ? `hai un credito IVA di ${euro(-final)}: è denaro tuo, ma non è in cassa`
      : final > 0.5
        ? `devi ancora versare ${euro(final)} di IVA`
        : 'l’IVA è in pari';
  return html`<p>${prepaid}Dopo 36 mesi ${balance}.</p>`;
};

export const createEconomicsView = () => {
  let advancedOpen = false;

  const advancedSettings = (app: App) => {
    const { numberField, select } = planFields(app);
    return html`<details
      class="entry extra"
      id="extra"
      ?open=${advancedOpen}
      @toggle=${(e: Event) => {
        advancedOpen = (e.currentTarget as HTMLDetailsElement).open;
      }}
    >
      <summary><b>Impostazioni avanzate</b><span>incassi, aliquote, stagionalità</span></summary>
      <div class="g2" style="padding:18px 0">
        ${numberField('economics.interestOnlyMonths', 'Mesi iniziali di soli interessi')}
        ${numberField('economics.collectionDays', 'Giorni per incassare', 'Quanto aspetti i clienti, da 0 a 90.')}
        ${numberField('economics.paymentDays', 'Giorni per pagare i fornitori', 'Da 0 a 90.')}
        ${numberField('economics.salesCommission', 'Commissioni sulle vendite (%)')} ${numberField('economics.initialStock', 'Scorta iniziale (€)')}
        ${numberField('economics.stockVat', 'IVA sulla scorta (%)')} ${numberField('economics.priceInflation', 'Aumento annuo dei prezzi (%)')}
        ${numberField('economics.costInflation', 'Aumento annuo dei costi (%)')}
        ${select('economics.taxRegime', 'Imposte', TAX_REGIMES)} ${numberField('economics.ires', 'IRES (%)')}
        ${numberField('economics.irap', 'IRAP (%)', 'Varia per regione e settore.')}
        ${numberField('economics.flatTaxRate', 'Aliquota unica (%)', 'Ditta individuale o forfettario: chiedi al commercialista.')}
        ${numberField('economics.taxAdvance', 'Acconti delle imposte (%)', 'Di solito 100: anticipi le imposte dell’anno in corso.')}
      </div>
      <p>Peso delle vendite per mese dell’anno. 100 è un mese normale.</p>
      <div class="months">${MONTH_NAMES.map((month, i) => numberField(`economics.seasonality.${i}`, month))}</div>
    </details>`;
  };

  return (app: App) => {
    const { numberField, select, monthField } = planFields(app);
    const { results } = app.store;
    return html`${stepHeader(app, 'I conti tornano?', 'Questo è il caso base, mese per mese per 36 mesi. Scrivi gli importi senza IVA: la calcola l’app e la conta nella cassa.')}
      ${keyFigures(app)}
      <h3>Cosa vendi</h3>
      ${list(app, 'revenueLines')}
      <h3>Personale</h3>
      ${list(app, 'staff')}
      <h3>Spese fisse</h3>
      ${list(app, 'fixedCosts')}
      <h3>Investimenti e avvio</h3>
      ${list(app, 'investments')}
      <h3>Fare o comprare</h3>
      <p class="lead" style="margin-top:0">
        Per le attività che non sono il cuore del business, confronta farle in casa o affidarle a un
        fornitore. Nei conti entra solo l’opzione scelta.
      </p>
      ${supplierComparison(app)} ${list(app, 'makeOrBuy')}
      <h3>IVA e imposte</h3>
      <div class="g2">${select('economics.vatRegime', 'IVA', VAT_REGIMES, 'full')}</div>
      <p class="note">
        Le aliquote di ogni voce partono dal 22%: sono una stima da confermare con il commercialista. Se non
        applichi l’IVA, scrivi i costi IVA inclusa.
      </p>
      ${vatSummary(app)}
      <h3>Tempi e capitale</h3>
      <div class="g2">
        ${monthField('economics.startMonth', 'Primo mese del piano')}
        ${numberField('economics.salesStartMonth', 'Mese in cui inizi a vendere', '1 = subito.')}
        ${numberField('economics.equity', 'Capitale proprio (€)')} ${numberField('economics.loan', 'Finanziamento (€)')}
        ${numberField('economics.interestRate', 'Tasso annuo (%)')} ${numberField('economics.loanMonths', 'Durata del prestito (mesi)')}
      </div>
      ${advancedSettings(app)} ${bootstrapCosts(app)}
      <h3>Conto economico e cassa</h3>
      ${results.computable ? yearlyTable(results) : noNumbers}
      <details style="margin-top:24px">
        <summary>Come vengono fatti i conti</summary>
        <p class="lead">
          I volumi crescono ogni mese fino al massimo indicato. Le imposte di un anno si pagano al mese 6 di
          quello dopo. Dal secondo anno si aggiungono due acconti, ai mesi 6 e 11, calcolati sull’imposta più
          bassa tra l’anno prima e quello in corso. Le perdite riducono gli utili successivi. La prima rata
          del prestito è nel mese 2. L’IVA si versa il mese dopo, oppure a maggio, agosto, novembre e marzo
          con l’1% di interessi. A dicembre si versa un acconto dell’88%. Un credito IVA si porta avanti senza
          chiederlo a rimborso.
        </p>
      </details>`;
  };
};
