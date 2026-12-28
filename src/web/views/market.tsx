import { marketShare } from '../../shared/domain/marketShare.ts';
import { formatDecimal, formatInteger } from '../../shared/formatting.ts';
import { StepHeader } from '../components/common.tsx';
import { DateField, NumberField, TextAreaField, TextField } from '../components/fields.tsx';
import { GatePanel } from '../components/gatePanel.tsx';
import { ItemList } from '../components/itemList.tsx';
import { useApp } from '../useApp.tsx';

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
      />
      <NumberField
        path="market.stopThreshold"
        label="Risultato per fermarsi"
        help="Da qui in giù non spendi altro su questa idea."
      />
      <NumberField path="market.testCost" label="Costo della prova (€)" />
      <DateField path="market.testDueDate" label="Scadenza" />
      <TextField
        path="market.testUnlocks"
        label="Spesa che sblocca"
        help="Che cosa compri solo se la prova riesce?"
      />
      <NumberField
        path="market.testResult"
        label="Risultato ottenuto"
        help="Nella stessa unità delle soglie."
      />
      <NumberField path="market.interviews" label="Potenziali clienti ascoltati" />
      <NumberField path="market.payingCustomers" label="Clienti che hanno già pagato o prenotato" />
      <TextAreaField path="market.findings" label="Cosa hai imparato" help="Fatti e numeri, con la fonte." />
    </div>
    <Share />
    <GatePanel gate="demand" />
  </>
);
