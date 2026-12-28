/* Riquadro di una verifica per proseguire: criteri aggiornati dal vivo, scelta e motivo. */
import type { ReactNode } from 'react';
import type { GateKey } from '../../shared/domain/gates.ts';
import { GATE_DECISIONS } from '../../shared/schema/plan.ts';
import { StepLink } from '../routes.tsx';
import { useApp } from '../useApp.tsx';
import { Criteria } from './common.tsx';
import { SelectField, TextAreaField } from './fields.tsx';

/** I campi propri della verifica, se ci sono, precedono scelta e motivo. */
export const GatePanel = ({ gate: key, children }: { gate: GateKey; children?: ReactNode }) => {
  const gate = useApp().store.gates.find((v) => v.key === key);
  if (!gate) return null;
  const { ifFails } = gate;
  return (
    <section className="gate">
      <div className="box">
        <h3>{gate.title}</h3>
        <Criteria list={gate.criteria} />
        <p>
          {gate.passed ? (
            'Criteri superati: puoi proseguire.'
          ) : (
            <>
              Non ancora superata. Completa ciò che manca, oppure{' '}
              <StepLink step={ifFails.step}>{ifFails.text}</StepLink>.
            </>
          )}
        </p>
      </div>
      <div className="g2">
        {children}
        <SelectField
          path={`gates.${key}.decision`}
          label="La tua scelta"
          options={GATE_DECISIONS}
          className="full"
        />
        <TextAreaField
          path={`gates.${key}.reason`}
          label="Perché"
          help="Il motivo della scelta, soprattutto se vai avanti senza aver superato la verifica."
        />
      </div>
    </section>
  );
};
