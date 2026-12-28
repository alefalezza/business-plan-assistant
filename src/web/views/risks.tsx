import { Fragment } from 'react';
import { HIGH_PRIORITY, MEDIUM_PRIORITY } from '../../shared/domain/thresholds.ts';
import { priority } from '../../shared/schema/plan.ts';
import { StepHeader } from '../components/common.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { Suggestions } from '../components/suggestions.tsx';
import { useApp } from '../useApp.tsx';

const LEVELS = [1, 2, 3, 4, 5];
const color = (weight: number) => (weight >= HIGH_PRIORITY ? 'h' : weight >= MEDIUM_PRIORITY ? 'm' : '');

const Matrix = () => {
  const { risks } = useApp().store.plan;
  const numbered = risks.map((risk, i) => ({ risk, position: i + 1 }));
  const inCell = (impact: number, probability: number) =>
    numbered.filter(
      ({ risk: r }) => Number(r.impact) === impact && Number(r.probability) === probability && r.name.trim(),
    );
  return (
    <>
      <p className="note" style={{ margin: '0 0 6px' }}>
        In verticale l’impatto, in orizzontale la probabilità. I numeri seguono l’ordine dell’elenco.
      </p>
      <div className="mx">
        {LEVELS.toReversed().map((impact) => (
          <Fragment key={impact}>
            <div className="ax">{impact}</div>
            {LEVELS.map((probability) => (
              <div key={probability} className={color(impact * probability)}>
                {inCell(impact, probability).map(({ risk, position }) => (
                  <b key={position} title={risk.name}>
                    {position}
                  </b>
                ))}
              </div>
            ))}
          </Fragment>
        ))}
        <div className="ax" />
        {LEVELS.map((probability) => (
          <div key={probability} className="ax">
            {probability}
          </div>
        ))}
      </div>
      <ol style={{ paddingLeft: 22, fontSize: 15 }}>
        {risks.map((x) => (
          <li key={keyOf(x)}>
            {x.name || 'Senza nome'}: {priority(x)} su 25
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
