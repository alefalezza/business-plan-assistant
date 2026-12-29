/* Finestra per aggiungere o modificare un asset. Si scrive su una bozza: il piano cambia solo con «Salva». */
import { type FormEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { itemsOf } from '../../shared/schema/plan.ts';
import { fieldsOf, type Item, newItem } from '../../shared/schema/sections.ts';
import { confirmItem } from '../planActions.ts';
import { useApp } from '../useApp.tsx';
import { AiMark, type Binding, fieldId, SchemaField } from './fields.tsx';
import { FIELD_WIDTHS } from './fieldWidths.ts';

type Asset = Item<'assets'>;
interface Editing {
  /** Asset del piano da modificare; assente se è nuovo. */
  original?: Asset;
  draft: Asset;
}
const WIDTHS: Record<string, string> = FIELD_WIDTHS.assets;
const ADD_BUTTON = 'add-asset';

export const useAssetDialog = () => {
  const app = useApp();
  const { store, toasts, conversation } = app;
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [editing, setEditing] = useState<Editing | null>(null);
  const original = editing?.original;

  const open = (next: Editing) => {
    // I campi devono essere nella finestra prima che si apra: il fuoco va sul primo.
    flushSync(() => setEditing(next));
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const write = (key: string, value: unknown) =>
    setEditing((now) => now && { ...now, draft: { ...now.draft, [key]: value } });
  const bind = (key: string): Binding => ({
    id: fieldId(`asset.${key}`),
    value: (editing?.draft as Record<string, unknown> | undefined)?.[key],
    required: key === 'name',
    write: (value) => write(key, value),
  });

  /** Porta la bozza nel piano e chiude. Ritorna la voce salvata, o niente se manca il nome. */
  const save = () => {
    if (!editing) return;
    const { draft } = editing;
    if (!draft.name.trim()) {
      flushSync(() => write('name', '')); // solo spazi: il browser lo segnala come campo vuoto
      form.current?.reportValidity();
      return;
    }
    const { plan } = store;
    const assets = itemsOf(plan, 'assets');
    // Se intanto il piano è stato ricaricato da un'altra scheda la voce non c'è più: si aggiunge, senza perdere il testo.
    const existing = original && assets.includes(original) ? original : null;
    store.update(plan, () => {
      if (existing) Object.assign(existing, draft);
      else assets.push(draft);
    });
    close();
    return existing ?? draft;
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save();
  };
  const confirm = () => {
    const saved = save();
    if (saved) confirmItem(app, saved);
  };
  const deepDive = () => {
    const saved = save();
    if (saved) conversation.deepDive('assets', saved.name);
  };
  const remove = () => {
    const { plan } = store;
    const index = original ? itemsOf(plan, 'assets').indexOf(original) : -1;
    close();
    if (!original || index < 0) return;
    store.update(plan, () => itemsOf(plan, 'assets').splice(index, 1));
    toasts.show('Voce eliminata.', () =>
      store.update(plan, () => itemsOf(plan, 'assets').splice(index, 0, original)),
    );
    document.getElementById(ADD_BUTTON)?.focus(); // il pulsante da cui si era partiti non c'è più
  };

  return {
    addButtonId: ADD_BUTTON,
    add: (category?: Asset['category']) => {
      const draft = newItem('assets');
      open({ draft: category ? { ...draft, category } : draft });
    },
    edit: (asset: Asset) => open({ original: asset, draft: { ...asset } }),
    element: (
      <dialog
        className="asset-dialog"
        ref={dialog}
        aria-labelledby="asset-title"
        onClose={() => setEditing(null)}
      >
        <h2 id="asset-title">{original ? 'Modifica asset' : 'Nuovo asset'}</h2>
        {editing && (
          <form ref={form} onSubmit={submit}>
            {original?.ai && <AiMark />}
            <div className="item">
              {fieldsOf('assets').map(([key, field]) => (
                <SchemaField key={key} field={field} binding={bind(key)} className={WIDTHS[key] ?? 's6'} />
              ))}
            </div>
            {original && (
              <div className="actions">
                {original.ai && (
                  <button type="button" className="btn" onClick={confirm}>
                    Ho verificato
                  </button>
                )}
                {conversation.active && (
                  <button type="button" className="btn" onClick={deepDive}>
                    Approfondisci con l’IA
                  </button>
                )}
                <button type="button" className="btn del" onClick={remove}>
                  Elimina
                </button>
              </div>
            )}
            <div className="foot">
              <button type="button" className="btn" onClick={close}>
                Annulla
              </button>
              <button type="submit" className="btn pri">
                Salva
              </button>
            </div>
          </form>
        )}
      </dialog>
    ),
  };
};
