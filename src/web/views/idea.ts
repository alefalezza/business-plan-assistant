import { html } from 'lit-html';
import { BUSINESS_TYPES, OFFERING_OPTIONS } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { bootstrapStart } from '../components/bootstrapPanels.ts';
import { stepHeader } from '../components/common.ts';
import { planFields } from '../components/fields.ts';

const BUSINESS_TYPE_OPTIONS = Object.entries(BUSINESS_TYPES).map(([value, label]) => ({ value, label }));

export const ideaView = (app: App) => {
  const { textInput, textArea, numberField, select } = planFields(app);
  return html`${stepHeader(app, 'Qual è l’idea?', 'Scrivi come lo spiegheresti a un cliente. Le frasi vaghe finiscono tra i punti da rivedere.')}
    <div class="g2">
      ${textInput('idea.name', 'Nome del progetto')}
      ${select('businessType', 'Tipo di attività', BUSINESS_TYPE_OPTIONS)}
      ${select('idea.offering', 'Che cosa vendi', OFFERING_OPTIONS, 'full')}
      ${textArea('idea.summary', 'L’idea in una frase', 'Cosa offri, a chi e dove.')}
      ${textArea('idea.problem', 'Problema', 'Quale difficoltà concreta ha oggi il cliente?')}
      ${textArea('idea.solution', 'Soluzione', 'Cosa riceve e perché risolve il problema?')}
      ${textArea('idea.differentiation', 'Perché te', 'Cosa fai meglio delle alternative e perché è difficile da copiare?')}
      ${textArea('idea.revenueModel', 'Come guadagni', 'Chi paga, per cosa e con quale frequenza?')}
    </div>
    <h3>I tuoi obiettivi e limiti</h3>
    <div class="g2">
      ${numberField('goals.monthlyIncome', 'Reddito mensile che vuoi (€)', 'Netto, quando l’attività è a regime.')}
      ${numberField('goals.weeklyHours', 'Ore a settimana che puoi dedicare')}
      ${numberField('goals.maxLoss', 'Perdita massima che accetti (€)', 'La somma che puoi perdere senza metterti in difficoltà. L’app la confronta con il worst case.', 'full')}
    </div>
    ${bootstrapStart(app)}`;
};
