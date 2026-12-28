/* Voci pronte da aggiungere, scelte in base al tipo di attività. */
import { SUGGESTIONS, type SuggestedSection } from '../../shared/content/suggestions.ts';
import { BUSINESS_TYPES, itemsOf } from '../../shared/schema/plan.ts';
import { parseItem } from '../../shared/schema/sections.ts';
import { useApp } from '../useApp.tsx';

export const Suggestions = ({ section }: { section: SuggestedSection }) => {
  const { store, toasts } = useApp();
  const { plan } = store;
  const present = new Set(itemsOf(plan, section).map((v) => v.name));
  const suggested = [...SUGGESTIONS[section][plan.businessType], ...SUGGESTIONS[section].common].filter(
    (s) => !present.has(s.name),
  );
  if (!suggested.length) return null;
  const add = (suggestion: { name: string }) => {
    store.update(plan, () => itemsOf(plan, section).push(parseItem(section, suggestion)));
    toasts.show('Aggiunto. Apri la voce per completare i dettagli.');
  };
  return (
    <>
      <h3>Suggerimenti per {BUSINESS_TYPES[plan.businessType].toLowerCase()}</h3>
      <p className="lead" style={{ margin: 0 }}>
        Aggiungi solo ciò che vale per te, poi completa i dettagli.
      </p>
      <div className="chips">
        {suggested.map((s) => (
          <button key={s.name} type="button" className="btn" onClick={() => add(s)}>
            + {s.name}
          </button>
        ))}
      </div>
    </>
  );
};
