import { html, nothing } from 'lit-html';
import { marketShare } from '../../shared/domain/marketShare.ts';
import { formatDecimal, formatInteger } from '../../shared/formatting.ts';
import type { App } from '../app.ts';
import { stepHeader } from '../components/common.ts';
import { planFields } from '../components/fields.ts';
import { gatePanel } from '../components/gatePanel.ts';
import { list } from '../components/itemList.ts';

const share = ({ store }: App) => {
  const request = marketShare(store.plan, store.results);
  return request
    ? html`<h3>Quanto mercato ti serve</h3>
        <p>
          Nel mese migliore il piano richiede circa ${formatInteger(request.customers)} clienti attivi, il
          ${formatDecimal(request.percentage)}% di quelli potenziali.
        </p>`
    : nothing;
};

export const marketView = (app: App) => {
  const { textInput, textArea, numberField, dateField } = planFields(app);
  return html`${stepHeader(app, 'Chi compra, e come lo sai?', 'Qui contano le prove: conversazioni, preordini e vendite valgono più delle stime.')}
    <div class="g2">
      ${textArea('idea.targetCustomer', 'Cliente tipo', 'Chi è, dove si trova, cosa usa oggi al posto della tua offerta.')}
      ${numberField('market.potentialCustomers', 'Clienti potenziali', 'Quanti ce ne sono nella tua area.')}
      ${numberField('market.purchasesPerMonth', 'Acquisti al mese per cliente', 'Per esempio 4 se compra ogni settimana, 0,1 se compra circa una volta l’anno.')}
      ${numberField('market.competitorPrice', 'Prezzo tipico dei concorrenti (€)', 'Per un acquisto simile al tuo.')}
    </div>
    <h3>Concorrenti e alternative</h3>
    ${list(app, 'competitors')}
    <h3>Prove raccolte</h3>
    <div class="g2">
      ${textArea('market.demandTest', 'Prova economica della domanda', 'Per esempio un campione, un servizio pilota, una pagina di prenotazione o un preventivo reale.')}
      ${numberField('market.proceedThreshold', 'Risultato per proseguire', 'Fissalo prima di iniziare: quanti sì ti servono?')}
      ${numberField('market.stopThreshold', 'Risultato per fermarsi', 'Da qui in giù non spendi altro su questa idea.')}
      ${numberField('market.testCost', 'Costo della prova (€)')}
      ${dateField('market.testDueDate', 'Scadenza')}
      ${textInput('market.testUnlocks', 'Spesa che sblocca', 'Che cosa compri solo se la prova riesce?')}
      ${numberField('market.testResult', 'Risultato ottenuto', 'Nella stessa unità delle soglie.')}
      ${numberField('market.interviews', 'Potenziali clienti ascoltati')}
      ${numberField('market.payingCustomers', 'Clienti che hanno già pagato o prenotato')}
      ${textArea('market.findings', 'Cosa hai imparato', 'Fatti e numeri, con la fonte.')}
    </div>
    ${share(app)} ${gatePanel(app, 'demand')}`;
};
