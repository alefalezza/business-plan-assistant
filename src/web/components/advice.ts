/* Consigli con la fonte accanto, e il giudizio su ogni fonte in fondo al riquadro. */
import { html } from 'lit-html';
import type { Advice } from '../../shared/content/bootstrap.ts';
import { SOURCES, type Source, type SourceKey } from '../../shared/content/sources.ts';

const link = ({ url, label }: Source) =>
  html`<a href=${url} target="_blank" rel="noopener noreferrer">${label}</a>`;

export const sourceLine = (keys: readonly SourceKey[]) =>
  html`<small class="source"
    >${keys.length > 1 ? 'Fonti' : 'Fonte'}:
    ${keys.map(
      (key, i) => html`${i ? ', ' : ''}${link(SOURCES[key])} (autorevolezza ${SOURCES[key].authority})`,
    )}</small
  >`;

export const advice = ({ text, sources }: Advice) =>
  html`<p class="advice">${text}${sourceLine(sources)}</p>`;

/** Limiti delle fonti citate in un riquadro, ognuna una volta sola. */
export const sourceLimits = (list: readonly Advice[]) => {
  const keys = [...new Set(list.flatMap((a) => a.sources))];
  return html`<details class="limits">
    <summary>Quanto sono solide queste fonti</summary>
    <ul>
      ${keys.map((key) => {
        const source: Source = SOURCES[key];
        return html`<li>
          ${link(source)}: autorevolezza ${source.authority}, valore pratico ${source.practicalValue}.
          ${source.limit}${source.abstractOnly ? ' Ne è stato letto solo il riassunto.' : ''}
        </li>`;
      })}
    </ul>
    <p class="note">I giudizi sono di Claude, non punteggi ufficiali.</p>
  </details>`;
};
