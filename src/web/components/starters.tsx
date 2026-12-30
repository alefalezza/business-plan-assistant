/* Voci di costo tipiche da aggiungere al piano economico. */
import { STARTERS, type StarterSection } from '../../shared/content/economicStarters.ts';
import { euro } from '../../shared/formatting.ts';
import { itemsOf } from '../../shared/schema/plan.ts';
import { parseItem } from '../../shared/schema/sections.ts';
import { useApp } from '../useApp.tsx';

/** Importo mostrato sul pulsante: chi aggiunge la voce deve sapere quale cifra entra nei conti. */
const starterAmount = (
  section: StarterSection,
  item: { amount?: number | null; grossSalary?: number | null },
) => {
  if (section === 'staff') return `${euro(item.grossSalary)} l’anno a tempo pieno`;
  return section === 'fixedCosts' ? `${euro(item.amount)} al mese` : euro(item.amount);
};

/** Voci di costo tipiche del tipo di attività, con un importo da correggere. */
export const Starters = ({ section }: { section: StarterSection }) => {
  const { store, toasts } = useApp();
  const { plan } = store;
  const present = new Set(itemsOf(plan, section).map((v) => v.name));
  const starters = [...(STARTERS[section][plan.businessType] ?? []), ...STARTERS[section].common].filter(
    (s) => !present.has(s.name),
  );
  if (!starters.length) return null;
  const add = (starter: { name: string }) => {
    store.update(plan, () => itemsOf(plan, section).push(parseItem(section, starter)));
    toasts.show('Aggiunta con un importo indicativo: apri la voce e metti il tuo.');
  };
  return (
    <>
      <p className="note">
        Te ne manca qualcuna? Gli importi sono solo indicativi: sostituiscili con i tuoi.
      </p>
      <div className="chips starters">
        {starters.map((s) => (
          <button key={s.name} type="button" className="btn" onClick={() => add(s)}>
            + {s.name}, {starterAmount(section, s)}
          </button>
        ))}
      </div>
    </>
  );
};
