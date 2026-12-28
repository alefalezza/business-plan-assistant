import { useState } from 'react';
import { breakEvenQuantity } from '../../shared/domain/makeOrBuy.ts';
import { euro, formatInteger, toNumber } from '../../shared/formatting.ts';
import { named, TAX_REGIMES, VAT_REGIMES } from '../../shared/schema/plan.ts';
import { BootstrapCosts } from '../components/bootstrapPanels.tsx';
import { Amount, Figures, NoNumbers, StepHeader } from '../components/common.tsx';
import { MonthField, NumberField, SelectField } from '../components/fields.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { CHEAPER_NAMES, makeOrBuyComparison, YearlyTable } from '../components/tables.tsx';
import { useApp } from '../useApp.tsx';

const MONTH_NAMES = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

const KeyFigures = () => {
  const { computable, base } = useApp().store.results;
  if (!computable) return <NoNumbers />;
  return (
    <Figures
      items={[
        { label: 'Ricavi di pareggio, anno 3', value: euro(base.years[2]?.breakEvenRevenue) },
        {
          label: 'Primo anno in utile',
          value: base.firstProfitableYear ? `anno ${base.firstProfitableYear}` : 'nessuno',
        },
        {
          label: `Cassa minima, mese ${base.minimumCashMonth}`,
          value: <Amount value={base.minimumCash} />,
        },
      ]}
    />
  );
};

const SupplierComparison = () => {
  const { plan, results } = useApp().store;
  const items = named(plan.economics.makeOrBuy);
  if (!items.length || !results.computable) return null;
  return (
    <>
      <div className="scroll">
        <table className="make-or-buy">
          <thead>
            <tr>
              <th>Costo in 36 mesi</th>
              <th>Interno</th>
              <th>Esterno</th>
              <th>Conviene</th>
            </tr>
          </thead>
          {items.map((item) => {
            const breakEven = toNumber(item.quantityPerUnit) ? breakEvenQuantity(item) : null;
            return (
              <tbody key={keyOf(item)}>
                <tr className="t">
                  <td colSpan={4}>
                    {item.name}
                    {breakEven ? <small>Pari costo a {formatInteger(breakEven)} unità al mese</small> : null}
                  </td>
                </tr>
                {makeOrBuyComparison(plan, item).map((x) => (
                  <tr key={x.name}>
                    <td>{x.name}</td>
                    <td>{euro(x.make)}</td>
                    <td>{euro(x.buy)}</td>
                    <td>{CHEAPER_NAMES[x.cheaper]}</td>
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
      <p className="note" style={{ marginBottom: 16 }}>
        Costo di gestione più ammortamento, senza imposte e interessi. Valuta anche qualità, controllo e
        dipendenza dal fornitore.
      </p>
    </>
  );
};

const VatSummary = () => {
  const { plan, results } = useApp().store;
  const { vatRegime } = plan.economics;
  if (!results.computable || vatRegime === '' || vatRegime === 'none') return null;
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
  return (
    <p>
      {prepaid}Dopo 36 mesi {balance}.
    </p>
  );
};

/** Restano aperte anche passando a un altro passo. */
let advancedOpen = false;

const AdvancedSettings = () => {
  const [open, setOpen] = useState(advancedOpen);
  return (
    <details
      className="entry extra"
      id="extra"
      open={open}
      onToggle={(e) => {
        advancedOpen = e.currentTarget.open;
        setOpen(advancedOpen);
      }}
    >
      <summary>
        <b>Impostazioni avanzate</b>
        <span>incassi, aliquote, stagionalità</span>
      </summary>
      <div className="g2" style={{ padding: '18px 0' }}>
        <NumberField path="economics.interestOnlyMonths" label="Mesi iniziali di soli interessi" />
        <NumberField
          path="economics.collectionDays"
          label="Giorni per incassare"
          help="Quanto aspetti i clienti, da 0 a 90."
        />
        <NumberField path="economics.paymentDays" label="Giorni per pagare i fornitori" help="Da 0 a 90." />
        <NumberField path="economics.salesCommission" label="Commissioni sulle vendite (%)" />
        <NumberField path="economics.initialStock" label="Scorta iniziale (€)" />
        <NumberField path="economics.stockVat" label="IVA sulla scorta (%)" />
        <NumberField path="economics.priceInflation" label="Aumento annuo dei prezzi (%)" />
        <NumberField path="economics.costInflation" label="Aumento annuo dei costi (%)" />
        <SelectField path="economics.taxRegime" label="Imposte" options={TAX_REGIMES} />
        <NumberField path="economics.ires" label="IRES (%)" />
        <NumberField path="economics.irap" label="IRAP (%)" help="Varia per regione e settore." />
        <NumberField
          path="economics.flatTaxRate"
          label="Aliquota unica (%)"
          help="Ditta individuale o forfettario: chiedi al commercialista."
        />
        <NumberField
          path="economics.taxAdvance"
          label="Acconti delle imposte (%)"
          help="Di solito 100: anticipi le imposte dell’anno in corso."
        />
      </div>
      <p>Peso delle vendite per mese dell’anno. 100 è un mese normale.</p>
      <div className="months">
        {MONTH_NAMES.map((month, i) => (
          <NumberField key={month} path={`economics.seasonality.${i}`} label={month} />
        ))}
      </div>
    </details>
  );
};

export const EconomicsView = () => {
  const { results } = useApp().store;
  return (
    <>
      <StepHeader title="I conti tornano?">
        Questo è il caso base, mese per mese per 36 mesi. Scrivi gli importi senza IVA: la calcola l’app e la
        conta nella cassa.
      </StepHeader>
      <KeyFigures />
      <h3>Cosa vendi</h3>
      <ItemList section="revenueLines" />
      <h3>Personale</h3>
      <ItemList section="staff" />
      <h3>Spese fisse</h3>
      <ItemList section="fixedCosts" />
      <h3>Investimenti e avvio</h3>
      <ItemList section="investments" />
      <h3>Fare o comprare</h3>
      <p className="lead" style={{ marginTop: 0 }}>
        Per le attività che non sono il cuore del business, confronta farle in casa o affidarle a un
        fornitore. Nei conti entra solo l’opzione scelta.
      </p>
      <SupplierComparison />
      <ItemList section="makeOrBuy" />
      <h3>IVA e imposte</h3>
      <div className="g2">
        <SelectField path="economics.vatRegime" label="IVA" options={VAT_REGIMES} className="full" />
      </div>
      <p className="note">
        Le aliquote di ogni voce partono dal 22%: sono una stima da confermare con il commercialista. Se non
        applichi l’IVA, scrivi i costi IVA inclusa.
      </p>
      <VatSummary />
      <h3>Tempi e capitale</h3>
      <div className="g2">
        <MonthField path="economics.startMonth" label="Primo mese del piano" />
        <NumberField
          path="economics.salesStartMonth"
          label="Mese in cui inizi a vendere"
          help="1 = subito."
        />
        <NumberField path="economics.equity" label="Capitale proprio (€)" />
        <NumberField path="economics.loan" label="Finanziamento (€)" />
        <NumberField path="economics.interestRate" label="Tasso annuo (%)" />
        <NumberField path="economics.loanMonths" label="Durata del prestito (mesi)" />
      </div>
      <AdvancedSettings />
      <BootstrapCosts />
      <h3>Conto economico e cassa</h3>
      {results.computable ? <YearlyTable results={results} /> : <NoNumbers />}
      <details style={{ marginTop: 24 }}>
        <summary>Come vengono fatti i conti</summary>
        <p className="lead">
          I volumi crescono ogni mese fino al massimo indicato. Le imposte di un anno si pagano al mese 6 di
          quello dopo. Dal secondo anno si aggiungono due acconti, ai mesi 6 e 11, calcolati sull’imposta più
          bassa tra l’anno prima e quello in corso. Le perdite riducono gli utili successivi. La prima rata
          del prestito è nel mese 2. L’IVA si versa il mese dopo, oppure a maggio, agosto, novembre e marzo
          con l’1% di interessi. A dicembre si versa un acconto dell’88%. Un credito IVA si porta avanti senza
          chiederlo a rimborso.
        </p>
      </details>
    </>
  );
};
