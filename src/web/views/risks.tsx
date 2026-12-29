import { priority } from '../../shared/schema/plan.ts';
import { StepHeader } from '../components/common.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { MAX_PRIORITY, RiskMatrix } from '../components/matrix.tsx';
import { Suggestions } from '../components/suggestions.tsx';
import { useApp } from '../useApp.tsx';

const Matrix = () => {
  const { risks } = useApp().store.plan;
  return (
    <>
      <p className="note" style={{ margin: '0 0 6px' }}>
        In verticale l’impatto, in orizzontale la probabilità. I numeri seguono l’ordine dell’elenco: passaci
        sopra o toccali per i dettagli. Cerchio vuoto: manca la contromisura.
      </p>
      <RiskMatrix risks={risks} />
      <ol style={{ paddingLeft: 22, fontSize: 15 }}>
        {risks.map((x) => (
          <li key={keyOf(x)}>
            {x.name || 'Senza nome'}: {priority(x)} su {MAX_PRIORITY}
          </li>
        ))}
      </ol>
    </>
  );
};

export const RisksView = () => (
  <>
    <StepHeader title="Cosa può andare storto?">
      I rischi in alto a destra pesano di più e vogliono una contromisura e un segnale d’allarme.
    </StepHeader>
    <Matrix />
    <div style={{ height: 24 }} />
    <ItemList section="risks" />
    <Suggestions section="risks" />
  </>
);
