import { named } from '../../shared/schema/plan.ts';
import { ASSET_CATEGORIES } from '../../shared/schema/sections.ts';
import { StepHeader } from '../components/common.tsx';
import { ItemList } from '../components/itemList.tsx';
import { keyOf } from '../components/keyOf.ts';
import { Suggestions } from '../components/suggestions.tsx';
import { useApp } from '../useApp.tsx';

const Coverage = () => {
  const { assets } = useApp().store.plan;
  return (
    <div className="cover">
      {ASSET_CATEGORIES.map((category) => {
        const items = named(assets).filter((x) => x.category === category.value);
        return (
          <div key={category.value} className={items.length ? '' : 'no'}>
            <b>{category.label}</b>
            {items.length
              ? items.map((x) => (
                  <span key={keyOf(x)}>
                    {x.name}
                    {x.status === 'available' ? '' : ' (da ottenere)'}
                  </span>
                ))
              : 'Nessun asset'}
          </div>
        );
      })}
    </div>
  );
};

export const AssetsView = () => (
  <>
    <StepHeader title="Su cosa puoi contare?">
      Elenca ciò che hai già e ciò che devi procurarti. Le aree bordate in arancione sono scoperte.
    </StepHeader>
    <Coverage />
    <ItemList section="assets" />
    <Suggestions section="assets" />
  </>
);
