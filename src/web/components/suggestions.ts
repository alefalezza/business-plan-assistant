/* Voci pronte da aggiungere, scelte in base al tipo di attività. */
import { html, nothing } from 'lit-html';
import { SUGGESTIONS, type SuggestedSection } from '../../shared/content/suggestions.ts';
import { BUSINESS_TYPES, itemsOf } from '../../shared/schema/plan.ts';
import { parseItem } from '../../shared/schema/sections.ts';
import type { App } from '../app.ts';

export const suggestions = ({ store, toasts }: App, section: SuggestedSection) => {
  const { plan } = store;
  const present = new Set(itemsOf(plan, section).map((v) => v.name));
  const suggested = [...SUGGESTIONS[section][plan.businessType], ...SUGGESTIONS[section].common].filter(
    (s) => !present.has(s.name),
  );
  if (!suggested.length) return nothing;
  const add = (suggestion: { name: string }) => {
    store.update(plan, () => itemsOf(plan, section).push(parseItem(section, suggestion)));
    toasts.show('Aggiunto. Apri la voce per completare i dettagli.');
  };
  return html`<h3>Suggerimenti per ${BUSINESS_TYPES[plan.businessType].toLowerCase()}</h3>
    <p class="lead" style="margin:0">Aggiungi solo ciò che vale per te, poi completa i dettagli.</p>
    <div class="chips">
      ${suggested.map((s) => html`<button class="btn" @click=${() => add(s)}>+ ${s.name}</button>`)}
    </div>`;
};
