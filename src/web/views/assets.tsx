import { MAX_ITEMS, named } from '../../shared/schema/plan.ts';
import { ASSET_CATEGORIES, type Item, labelOf } from '../../shared/schema/sections.ts';
import { useAssetDialog } from '../components/assetDialog.tsx';
import { StepHeader } from '../components/common.tsx';
import { AiMark } from '../components/fields.tsx';
import { Icon } from '../components/icons.tsx';
import { keyOf } from '../components/keyOf.ts';
import { Suggestions } from '../components/suggestions.tsx';
import { useApp } from '../useApp.tsx';

type Asset = Item<'assets'>;

const Coverage = ({ full, onAdd }: { full: boolean; onAdd: (category: Asset['category']) => void }) => {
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
            <button
              type="button"
              className="round"
              aria-label={`Aggiungi asset in ${category.label}`}
              disabled={full}
              onClick={() => onAdd(category.value)}
            >
              <Icon name="plus" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

const AssetRow = ({ asset, onEdit }: { asset: Asset; onEdit: () => void }) => (
  <li>
    <div>
      <h3>
        {asset.name || 'Senza nome'} {asset.ai && <AiMark />}
      </h3>
      <p className="asset-info">
        {(['category', 'status', 'importance'] as const)
          .map((key) => labelOf('assets', key, asset[key]))
          .join(' · ')}
      </p>
      {asset.usage.trim() && <p>{asset.usage}</p>}
      {asset.notes.trim() && <p className="asset-notes">{asset.notes}</p>}
    </div>
    <button
      type="button"
      className="round"
      aria-label={`Modifica ${asset.name || 'asset senza nome'}`}
      onClick={onEdit}
    >
      <Icon name="edit" />
    </button>
  </li>
);

export const AssetsView = () => {
  const { assets } = useApp().store.plan;
  const dialog = useAssetDialog();
  const full = assets.length >= MAX_ITEMS;
  return (
    <>
      <StepHeader title="Su cosa puoi contare?">
        Elenca ciò che hai già e ciò che devi procurarti. Le aree bordate in arancione sono scoperte.
      </StepHeader>
      <Coverage full={full} onAdd={dialog.add} />
      {assets.length ? (
        <ul className="assets">
          {assets.map((x) => (
            <AssetRow key={keyOf(x)} asset={x} onEdit={() => dialog.edit(x)} />
          ))}
        </ul>
      ) : (
        <p className="lead">Ancora vuoto.</p>
      )}
      <button
        type="button"
        className="btn pri"
        id={dialog.addButtonId}
        disabled={full}
        onClick={() => dialog.add()}
      >
        Aggiungi asset
      </button>
      <Suggestions section="assets" />
      {dialog.element}
    </>
  );
};
