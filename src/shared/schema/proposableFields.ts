/* Campi del piano, fuori dagli elenchi, che il consulente può proporre di cambiare. */
import { ADJUSTED_SCENARIOS, LEVERS, leverLabel } from '../domain/levers.ts';

export interface ProposableField {
  label: string;
  type: 'text' | 'number';
}
const text = (label: string): ProposableField => ({ label, type: 'text' });
const figure = (label: string): ProposableField => ({ label, type: 'number' });

export const PROPOSABLE_FIELDS: Readonly<Record<string, ProposableField>> = {
  'idea.summary': text('L’idea in una frase'),
  'idea.problem': text('Problema'),
  'idea.solution': text('Soluzione'),
  'idea.differentiation': text('Perché te'),
  'idea.revenueModel': text('Come guadagni'),
  'idea.targetCustomer': text('Cliente tipo'),
  'idea.request': text('La richiesta in una frase'),
  'market.demandTest': text('Prova economica della domanda'),
  'market.proceedThreshold': figure('Risultato per proseguire'),
  'market.stopThreshold': figure('Risultato per fermarsi'),
  'market.testCost': figure('Costo della prova (€)'),
  'market.testUnlocks': text('Spesa che la prova sblocca'),
  'market.findings': text('Cosa hai imparato'),
  'market.potentialCustomers': figure('Clienti potenziali'),
  'market.purchasesPerMonth': figure('Acquisti al mese per cliente'),
  'market.competitorPrice': figure('Prezzo tipico dei concorrenti (€)'),
  'economics.salesStartMonth': figure('Mese in cui inizi a vendere'),
  'economics.equity': figure('Capitale proprio (€)'),
  'economics.loan': figure('Finanziamento (€)'),
  'economics.collectionDays': figure('Giorni per incassare'),
  'economics.paymentDays': figure('Giorni per pagare i fornitori'),
  'economics.salesCommission': figure('Commissioni sulle vendite (%)'),
  'economics.initialStock': figure('Scorta iniziale (€)'),
  'economics.stockVat': figure('IVA sulla scorta (%)'),
  'scenarios.contingencyPlan': text('Cosa fai se si avvicina il worst case'),
  ...Object.fromEntries(
    ADJUSTED_SCENARIOS.flatMap((scenario) =>
      LEVERS.map((lever) => [
        `scenarios.${scenario}.${lever.key}`,
        figure(`${scenario === 'worst' ? 'Worst' : 'Best'} case, ${leverLabel(lever).toLowerCase()}`),
      ]),
    ),
  ),
};

export const proposableField = (path: string): ProposableField | undefined =>
  Object.hasOwn(PROPOSABLE_FIELDS, path) ? PROPOSABLE_FIELDS[path] : undefined;
