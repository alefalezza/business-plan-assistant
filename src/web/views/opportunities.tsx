import { named, priority } from '../../shared/schema/plan.ts';
import { StepHeader } from '../components/common.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { Suggestions } from '../components/suggestions.tsx';
import { useApp } from '../useApp.tsx';

const MAX_PRIORITY = 25;

const Bars = () => {
  const { opportunities } = useApp().store.plan;
  const items = named(opportunities).toSorted((a, b) => priority(b) - priority(a));
  if (!items.length) return null;
  return (
    <div className="bars">
      {items.map((x) => (
        <div key={keyOf(x)}>
          <span>{x.name}</span>
          <span>
            <u style={{ width: `${(priority(x) / MAX_PRIORITY) * 100}%` }} />
          </span>
          <span>{priority(x)}</span>
        </div>
      ))}
    </div>
  );
};

export const OpportunitiesView = () => (
  <>
    <StepHeader title="Dove puoi crescere?">La priorità è impatto per probabilità, da 1 a 25.</StepHeader>
    <Bars />
    <ItemList section="opportunities" />
    <Suggestions section="opportunities" />
  </>
);
