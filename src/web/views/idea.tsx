import { BUSINESS_TYPES, OFFERING_OPTIONS } from '../../shared/schema/plan.ts';
import { BootstrapStart } from '../components/bootstrapPanels.tsx';
import { StepHeader } from '../components/common.tsx';
import { NumberField, SelectField, TextAreaField, TextField } from '../components/fields.tsx';

const BUSINESS_TYPE_OPTIONS = Object.entries(BUSINESS_TYPES).map(([value, label]) => ({ value, label }));

export const IdeaView = () => (
  <>
    <StepHeader title="Qual è l’idea?">
      Scrivi come lo spiegheresti a un cliente. Le frasi vaghe finiscono tra i punti da rivedere.
    </StepHeader>
    <div className="g2">
      <TextField path="idea.name" label="Nome del progetto" />
      <SelectField path="businessType" label="Tipo di attività" options={BUSINESS_TYPE_OPTIONS} />
      <SelectField path="idea.offering" label="Che cosa vendi" options={OFFERING_OPTIONS} className="full" />
      <TextAreaField path="idea.summary" label="L’idea in una frase" help="Cosa offri, a chi e dove." />
      <TextAreaField
        path="idea.problem"
        label="Problema"
        help="Quale difficoltà concreta ha oggi il cliente?"
      />
      <TextAreaField
        path="idea.solution"
        label="Soluzione"
        help="Cosa riceve e perché risolve il problema?"
      />
      <TextAreaField
        path="idea.differentiation"
        label="Perché te"
        help="Cosa fai meglio delle alternative e perché è difficile da copiare?"
      />
      <TextAreaField
        path="idea.revenueModel"
        label="Come guadagni"
        help="Chi paga, per cosa e con quale frequenza?"
      />
    </div>
    <h3>I tuoi obiettivi e limiti</h3>
    <div className="g2">
      <NumberField
        path="goals.monthlyIncome"
        label="Reddito mensile che vuoi (€)"
        help="Netto, quando l’attività è a regime."
      />
      <NumberField path="goals.weeklyHours" label="Ore a settimana che puoi dedicare" />
      <NumberField
        path="goals.maxLoss"
        label="Perdita massima che accetti (€)"
        help="La somma che puoi perdere senza metterti in difficoltà. L’app la confronta con il worst case."
        className="full"
      />
    </div>
    <BootstrapStart />
  </>
);
