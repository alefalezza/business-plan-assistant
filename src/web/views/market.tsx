import { marketShare } from '../../shared/domain/marketShare.ts';
import { MIN_INTERVIEWS, MIN_PAYING_CUSTOMERS } from '../../shared/domain/thresholds.ts';
import { formatDecimal, formatInteger } from '../../shared/formatting.ts';
import { StepHeader } from '../components/common.tsx';
import { DateField, NumberField, TextAreaField, TextField } from '../components/fields.tsx';
import { GatePanel } from '../components/gatePanel.tsx';
import { ItemList } from '../components/itemList.tsx';
import { useApp } from '../useApp.tsx';

/** Spiegazioni dei campi della prova. L'esempio è lo stesso in tutte, così si leggono come una storia. */
const INFO = {
  proceedThreshold:
    'Il numero minimo di risultati positivi che ti convince ad andare avanti. Esempio: proponi una cassetta a pagamento a 20 famiglie e decidi che, se almeno 5 la comprano, l’idea merita altri soldi. Scrivilo prima della prova: dopo, è facile accontentarsi di qualunque risultato.',
  stopThreshold:
    'Il risultato così basso da farti smettere di spendere su questa versione dell’idea. Esempio: se comprano in 2 o meno, ti fermi. Deve essere più basso del risultato per proseguire. Se finisci in mezzo, con 3 o 4, cambia cliente, offerta o prezzo e riprova.',
  testCost:
    'Quanto spendi in tutto per fare la prova: materiali, campioni, pubblicità, trasporti. Deve essere poco rispetto alla spesa che la prova ti aiuta a decidere. Esempio: 250 € per capire se conviene spenderne 9.000. È un promemoria: non entra nei conti del piano economico.',
  testDueDate:
    'Il giorno in cui chiudi la prova e guardi il risultato, qualunque sia. Evita di trascinarla in attesa di un sì in più. Se la data passa e il risultato manca, l’app te lo segnala.',
  testUnlocks:
    'La spesa importante che tieni ferma finché non conosci l’esito. Se raggiungi il risultato per proseguire, la fai; altrimenti hai risparmiato quei soldi. Esempio: la cella frigorifera da 9.000 €. È un promemoria: per contarla nel piano, inseriscila anche nel piano economico.',
  testResult:
    'Com’è andata davvero, contando la stessa cosa delle due soglie: se lì hai contato famiglie che comprano, conta famiglie anche qui. Esempio: hanno comprato in 6 e ne servivano 5, quindi la prova è riuscita. Lascia vuoto finché la prova non è finita: zero vuol dire che nessuno ha detto sì.',
  interviews: `Con quante persone che potrebbero comprare hai parlato di persona o al telefono, per capire che problema hanno e come lo risolvono oggi. Conta anche chi non è interessato, ma non amici e parenti che vogliono solo incoraggiarti. Per superare la verifica ne servono almeno ${MIN_INTERVIEWS}.`,
  payingCustomers: `Quanti clienti ti hanno già dato soldi o hanno prenotato, in totale: durante la prova o in altro modo. Un “lo comprerei” non conta. Può coincidere con il risultato della prova, se lì contavi proprio gli acquisti. Per superare la verifica ne serve almeno ${MIN_PAYING_CUSTOMERS}.`,
};

const Share = () => {
  const { store } = useApp();
  const request = marketShare(store.plan, store.results);
  if (!request) return null;
  return (
    <>
      <h3>Quanto mercato ti serve</h3>
      <p>
        Nel mese migliore il piano richiede circa {formatInteger(request.customers)} clienti attivi, il{' '}
        {formatDecimal(request.percentage)}% di quelli potenziali.
      </p>
    </>
  );
};

export const MarketView = () => (
  <>
    <StepHeader title="Chi compra, e come lo sai?">
      Qui contano le prove: conversazioni, preordini e vendite valgono più delle stime.
    </StepHeader>
    <div className="g2">
      <TextAreaField
        path="idea.targetCustomer"
        label="Cliente tipo"
        help="Chi è, dove si trova, cosa usa oggi al posto della tua offerta."
      />
      <NumberField
        path="market.potentialCustomers"
        label="Clienti potenziali"
        help="Quanti ce ne sono nella tua area."
      />
      <NumberField
        path="market.purchasesPerMonth"
        label="Acquisti al mese per cliente"
        help="Per esempio 4 se compra ogni settimana, 0,1 se compra circa una volta l’anno."
      />
      <NumberField
        path="market.competitorPrice"
        label="Prezzo tipico dei concorrenti (€)"
        help="Per un acquisto simile al tuo."
      />
    </div>
    <h3>Concorrenti e alternative</h3>
    <ItemList section="competitors" />
    <h3>Prove raccolte</h3>
    <div className="g2">
      <TextAreaField
        path="market.demandTest"
        label="Prova economica della domanda"
        help="Per esempio un campione, un servizio pilota, una pagina di prenotazione o un preventivo reale."
      />
      <NumberField
        path="market.proceedThreshold"
        label="Risultato per proseguire"
        help="Fissalo prima di iniziare: quanti sì ti servono?"
        info={INFO.proceedThreshold}
      />
      <NumberField
        path="market.stopThreshold"
        label="Risultato per fermarsi"
        help="Da qui in giù non spendi altro su questa idea."
        info={INFO.stopThreshold}
      />
      <NumberField path="market.testCost" label="Costo della prova (€)" info={INFO.testCost} />
      <DateField path="market.testDueDate" label="Scadenza" info={INFO.testDueDate} />
      <TextField
        path="market.testUnlocks"
        label="Spesa che sblocca"
        help="Che cosa compri solo se la prova riesce?"
        info={INFO.testUnlocks}
      />
      <NumberField
        path="market.testResult"
        label="Risultato ottenuto"
        help="Nella stessa unità delle soglie."
        info={INFO.testResult}
      />
      <NumberField path="market.interviews" label="Potenziali clienti ascoltati" info={INFO.interviews} />
      <NumberField
        path="market.payingCustomers"
        label="Clienti che hanno già pagato o prenotato"
        info={INFO.payingCustomers}
      />
      <TextAreaField path="market.findings" label="Cosa hai imparato" help="Fatti e numeri, con la fonte." />
    </div>
    <Share />
    <GatePanel gate="demand" />
  </>
);
