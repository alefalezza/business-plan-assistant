import { type ReactNode, useState } from 'react';
import {
  FIELD_HELP,
  FIGURES_HELP,
  OPTIONAL_FIELDS,
  SETTINGS_HELP,
  STATEMENT_HELP,
} from '../../shared/content/economicsHelp.ts';
import { breakEvenQuantity } from '../../shared/domain/makeOrBuy.ts';
import { euro, formatInteger, toNumber } from '../../shared/formatting.ts';
import { named, TAX_REGIMES, VAT_REGIMES } from '../../shared/schema/plan.ts';
import type { EconomicSection } from '../../shared/schema/sections.ts';
import { BootstrapCosts } from '../components/bootstrapPanels.tsx';
import { Amount, Figures, NoNumbers, StepHeader } from '../components/common.tsx';
import { MonthField, NumberField, SelectField } from '../components/fields.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { Starters } from '../components/starters.tsx';
import { CHEAPER_NAMES, makeOrBuyComparison, YearlyTable } from '../components/tables.tsx';
import { useApp } from '../useApp.tsx';

const MONTH_NAMES = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

const EconomicList = ({ section }: { section: EconomicSection }) => (
  <ItemList section={section} help={FIELD_HELP[section]} optional={OPTIONAL_FIELDS[section]} />
);

/** Porta a una parte della pagina. Non è un link: l'indirizzo dopo # indica già il passo aperto. */
const jumpTo = (id: string) => {
  const heading = document.getElementById(id);
  heading?.focus({ preventScroll: true });
  heading?.scrollIntoView();
};
const SectionTitle = ({ id, children }: { id: string; children: ReactNode }) => (
  <h3 id={id} tabIndex={-1}>
    {children}
  </h3>
);

/** Le cinque risposte che bastano per avere un primo risultato. */
const QuickStart = () => {
  const { plan, results } = useApp().store;
  const { staff, fixedCosts, investments, equity, loan } = plan.economics;
  const steps = [
    { id: 'eco-sales', text: 'Che cosa vendi, a quanto e quante volte', done: results.computable },
    {
      id: 'eco-staff',
      text: 'Chi ci lavora, te compreso',
      done: staff.some((x) => toNumber(x.grossSalary) > 0),
    },
    {
      id: 'eco-fixed',
      text: 'Che cosa paghi ogni mese',
      done: fixedCosts.some((x) => toNumber(x.amount) > 0),
    },
    {
      id: 'eco-investments',
      text: 'Che cosa compri per partire, se serve',
      done: investments.some((x) => toNumber(x.amount) > 0),
    },
    { id: 'eco-money', text: 'Quanti soldi hai per iniziare', done: equity !== null || toNumber(loan) > 0 },
  ];
  // Si può partire anche senza comprare nulla.
  const missing = steps.some((s) => !s.done && s.id !== 'eco-investments');
  return (
    <section className="box quick-start" aria-label="Da dove partire">
      <p>
        {missing
          ? 'Bastano cinque risposte, anche approssimative. Tutto il resto ha già un valore da cui partire: cambialo solo se sai che per te è diverso.'
          : 'Hai dato le cinque risposte di base. Ora sostituisci le stime con preventivi e prezzi veri, partendo dalle cifre più grandi.'}
      </p>
      <ol>
        {steps.map(({ id, text, done }) => (
          <li key={id} className={done ? 'yes' : ''}>
            <button type="button" onClick={() => jumpTo(id)}>
              {text}
            </button>{' '}
            <span>{done ? 'fatto' : 'da compilare'}</span>
          </li>
        ))}
      </ol>
    </section>
  );
};

/** I risultati detti a parole. */
const PlainReading = () => {
  const { base } = useApp().store.results;
  const third = base.years[2];
  const cash =
    base.minimumCash < 0
      ? `I soldi finiscono al mese ${base.firstNegativeMonth}. Per arrivare in fondo te ne servono altri ${euro(base.missingCapital)}, oppure devi spendere meno o più tardi.`
      : `Nel momento più difficile, al mese ${base.minimumCashMonth}, sul conto ti restano ${euro(base.minimumCash)}.`;
  const sales =
    !third || third.breakEvenRevenue === null
      ? 'Ogni vendita costa più di quanto rende: vendere di più non basta, vanno rivisti prezzo o costi.'
      : `Nel terzo anno devi vendere almeno ${euro(third.breakEvenRevenue / 12)} al mese per non perdere, e ne prevedi in media ${euro(third.revenue / 12)}: ${third.revenue >= third.breakEvenRevenue ? 'bastano' : 'non bastano'}.`;
  return (
    <p className="reading">
      <b>In parole semplici.</b> {cash} {sales}
    </p>
  );
};

const KeyFigures = () => {
  const { computable, base } = useApp().store.results;
  if (!computable) return null; // lo dice già il riquadro «Da dove partire»
  return (
    <>
      <Figures
        items={[
          {
            label: 'Ricavi di pareggio, anno 3',
            value: euro(base.years[2]?.breakEvenRevenue),
            info: FIGURES_HELP.breakEven,
          },
          {
            label: 'Primo anno in utile',
            value: base.firstProfitableYear ? `anno ${base.firstProfitableYear}` : 'nessuno',
            info: FIGURES_HELP.firstProfit,
          },
          {
            label: `Cassa minima, mese ${base.minimumCashMonth}`,
            value: <Amount value={base.minimumCash} />,
            info: FIGURES_HELP.minimumCash,
          },
        ]}
      />
      <PlainReading />
    </>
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

/** Riquadri aperti dalla persona: restano aperti anche passando a un altro passo. */
const opened: Record<string, boolean> = {};

const Foldable = ({
  id,
  title,
  summary,
  openAtFirst = false,
  children,
}: {
  id: string;
  title: string;
  summary: string;
  openAtFirst?: boolean;
  children: ReactNode;
}) => {
  const [open, setOpen] = useState(() => opened[id] ?? openAtFirst);
  return (
    <details
      className="entry extra"
      id={id}
      open={open}
      onToggle={(e) => {
        opened[id] = e.currentTarget.open;
        setOpen(e.currentTarget.open);
      }}
    >
      <summary>
        <b>{title}</b>
        <span>{summary}</span>
      </summary>
      {children}
    </details>
  );
};

const MakeOrBuy = () => {
  const { plan } = useApp().store;
  return (
    <Foldable
      key={plan.id}
      id={`make-or-buy-${plan.id}`}
      title="Fare o comprare"
      summary="facoltativo"
      openAtFirst={plan.economics.makeOrBuy.length > 0}
    >
      <p className="lead">
        Usalo se per un’attività, come consegne o contabilità, sei indeciso tra farla in casa e affidarla a un
        fornitore: l’app confronta i costi. Nei conti entra solo l’opzione scelta. Se hai già deciso, scrivi
        il costo tra le spese e salta questa parte.
      </p>
      <SupplierComparison />
      <EconomicList section="makeOrBuy" />
    </Foldable>
  );
};

const AdvancedSettings = () => {
  const { loan, taxRegime } = useApp().store.plan.economics;
  return (
    <Foldable id="extra" title="Impostazioni avanzate" summary="incassi, aliquote, stagionalità">
      <p className="lead">
        Hanno già valori utilizzabili. Puoi lasciarle così per una prima versione del piano.
      </p>
      <div className="g2" style={{ padding: '0 0 18px' }}>
        <NumberField
          path="economics.collectionDays"
          label="Giorni per incassare"
          info={SETTINGS_HELP.collectionDays}
        />
        <NumberField
          path="economics.paymentDays"
          label="Giorni per pagare i fornitori"
          info={SETTINGS_HELP.paymentDays}
        />
        <NumberField
          path="economics.salesCommission"
          label="Commissioni sulle vendite (%)"
          info={SETTINGS_HELP.salesCommission}
        />
        <NumberField
          path="economics.initialStock"
          label="Scorta iniziale (€)"
          info={SETTINGS_HELP.initialStock}
        />
        <NumberField path="economics.stockVat" label="IVA sulla scorta (%)" info={SETTINGS_HELP.stockVat} />
        <NumberField
          path="economics.priceInflation"
          label="Aumento annuo dei prezzi (%)"
          info={SETTINGS_HELP.priceInflation}
        />
        <NumberField
          path="economics.costInflation"
          label="Aumento annuo dei costi (%)"
          info={SETTINGS_HELP.costInflation}
        />
        {toNumber(loan) > 0 && (
          <NumberField
            path="economics.interestOnlyMonths"
            label="Mesi iniziali di soli interessi"
            info={SETTINGS_HELP.interestOnlyMonths}
          />
        )}
        <SelectField
          path="economics.taxRegime"
          label="Imposte"
          options={TAX_REGIMES}
          info={SETTINGS_HELP.taxRegime}
        />
        {taxRegime === 'flat' ? (
          <NumberField
            path="economics.flatTaxRate"
            label="Aliquota unica (%)"
            info={SETTINGS_HELP.flatTaxRate}
          />
        ) : (
          <>
            <NumberField path="economics.ires" label="IRES (%)" info={SETTINGS_HELP.ires} />
            <NumberField path="economics.irap" label="IRAP (%)" info={SETTINGS_HELP.irap} />
          </>
        )}
        <NumberField
          path="economics.taxAdvance"
          label="Acconti delle imposte (%)"
          info={SETTINGS_HELP.taxAdvance}
        />
      </div>
      <p>
        Stagionalità: quanto vendi in ogni mese dell’anno. 100 è un mese normale, 150 la metà in più, 0 se
        chiudi. Se vendi in modo regolare lascia tutto a 100.
      </p>
      <div className="months">
        {MONTH_NAMES.map((month, i) => (
          <NumberField key={month} path={`economics.seasonality.${i}`} label={month} />
        ))}
      </div>
    </Foldable>
  );
};

const StartingMoney = () => {
  const { loan } = useApp().store.plan.economics;
  return (
    <div className="g2">
      <NumberField path="economics.equity" label="Capitale proprio (€)" info={SETTINGS_HELP.equity} />
      <NumberField path="economics.loan" label="Finanziamento (€)" info={SETTINGS_HELP.loan} />
      {toNumber(loan) > 0 && (
        <>
          <NumberField
            path="economics.interestRate"
            label="Tasso annuo (%)"
            info={SETTINGS_HELP.interestRate}
          />
          <NumberField
            path="economics.loanMonths"
            label="Durata del prestito (mesi)"
            info={SETTINGS_HELP.loanMonths}
          />
        </>
      )}
      <MonthField path="economics.startMonth" label="Primo mese del piano" info={SETTINGS_HELP.startMonth} />
      <NumberField
        path="economics.salesStartMonth"
        label="Mese in cui inizi a vendere"
        info={SETTINGS_HELP.salesStartMonth}
      />
    </div>
  );
};

export const EconomicsView = () => {
  const { results } = useApp().store;
  return (
    <>
      <StepHeader title="I conti tornano?">
        Scrivi che cosa pensi succederà davvero, senza ottimismo né pessimismo: è il caso base. L’app calcola
        36 mesi di entrate e uscite e ti dice se i soldi bastano. Gli importi vanno senza IVA: la aggiunge
        l’app.
      </StepHeader>
      <QuickStart />
      <KeyFigures />
      <SectionTitle id="eco-sales">1. Cosa vendi</SectionTitle>
      <p className="lead section-lead">
        Una voce per ogni prodotto o servizio con un prezzo diverso. All’inizio bastano i due o tre
        principali.
      </p>
      <EconomicList section="revenueLines" />
      <SectionTitle id="eco-staff">2. Personale</SectionTitle>
      <p className="lead section-lead">
        Chi lavora nell’attività, a partire da te. Un collaboratore con partita IVA va invece tra le spese
        fisse.
      </p>
      <EconomicList section="staff" />
      <Starters section="staff" />
      <SectionTitle id="eco-fixed">3. Spese fisse</SectionTitle>
      <p className="lead section-lead">Ciò che paghi ogni mese, anche se non vendi nulla.</p>
      <EconomicList section="fixedCosts" />
      <Starters section="fixedCosts" />
      <SectionTitle id="eco-investments">4. Investimenti e avvio</SectionTitle>
      <p className="lead section-lead">Ciò che compri una volta sola per poter iniziare.</p>
      <EconomicList section="investments" />
      <Starters section="investments" />
      <SectionTitle id="eco-money">5. Soldi e tempi per partire</SectionTitle>
      <StartingMoney />
      <h3>IVA e imposte</h3>
      <div className="g2">
        <SelectField
          path="economics.vatRegime"
          label="IVA"
          options={VAT_REGIMES}
          className="full"
          info={SETTINGS_HELP.vatRegime}
        />
      </div>
      <p className="note">
        Le aliquote di ogni voce partono dal 22%: sono una stima da confermare con il commercialista. Se non
        applichi l’IVA, scrivi i costi IVA inclusa.
      </p>
      <VatSummary />
      <MakeOrBuy />
      <AdvancedSettings />
      <BootstrapCosts />
      <h3>Conto economico e cassa</h3>
      <p className="lead section-lead">
        Dall’alto in basso: quanto vendi, che cosa spendi, che cosa resta. Guarda soprattutto due righe:
        l’utile netto dice se l’attività guadagna, la cassa a fine anno dice se hai i soldi per continuare.
      </p>
      {results.computable ? <YearlyTable results={results} help={STATEMENT_HELP} /> : <NoNumbers />}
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
