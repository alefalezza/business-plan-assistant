/* Riquadro di una verifica per proseguire: criteri aggiornati dal vivo, scelta e motivo. */
import { html, nothing } from 'lit-html';
import type { GateKey } from '../../shared/domain/gates.ts';
import { GATE_DECISIONS } from '../../shared/schema/plan.ts';
import type { App } from '../app.ts';
import { criteria } from './common.ts';
import { planFields } from './fields.ts';

export const gatePanel = (app: App, key: GateKey, leadingFields: unknown = nothing) => {
  const gate = app.store.gates.find((v) => v.key === key);
  if (!gate) return nothing;
  const fields = planFields(app);
  const { ifFails } = gate;
  return html`<section class="gate">
    <div class="box">
      <h3>${gate.title}</h3>
      ${criteria(gate.criteria)}
      <p>
        ${
          gate.passed
            ? 'Criteri superati: puoi proseguire.'
            : html`Non ancora superata. Completa ciò che manca, oppure
                <a href="#${ifFails.step}">${ifFails.text}</a>.`
        }
      </p>
    </div>
    <div class="g2">
      ${leadingFields}
      ${fields.select(`gates.${key}.decision`, 'La tua scelta', GATE_DECISIONS, 'full')}
      ${fields.textArea(`gates.${key}.reason`, 'Perché', 'Il motivo della scelta, soprattutto se vai avanti senza aver superato la verifica.')}
    </div>
  </section>`;
};
