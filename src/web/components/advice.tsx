/* Consigli con la fonte accanto, e il giudizio su ogni fonte in fondo al riquadro. */
import { Fragment } from 'react';
import type { Advice as AdviceContent } from '../../shared/content/bootstrap.ts';
import { SOURCES, type Source, type SourceKey } from '../../shared/content/sources.ts';

const SourceLink = ({ source: { url, label } }: { source: Source }) => (
  <a href={url} target="_blank" rel="noopener noreferrer">
    {label}
  </a>
);

export const SourceLine = ({ keys }: { keys: readonly SourceKey[] }) => (
  <small className="source">
    {keys.length > 1 ? 'Fonti' : 'Fonte'}:{' '}
    {keys.map((key, i) => (
      <Fragment key={key}>
        {i ? ', ' : ''}
        <SourceLink source={SOURCES[key]} /> (autorevolezza {SOURCES[key].authority})
      </Fragment>
    ))}
  </small>
);

export const Advice = ({ advice: { text, sources } }: { advice: AdviceContent }) => (
  <p className="advice">
    {text}
    <SourceLine keys={sources} />
  </p>
);

/** Limiti delle fonti citate in un riquadro, ognuna una volta sola. */
export const SourceLimits = ({ list }: { list: readonly AdviceContent[] }) => {
  const keys = [...new Set(list.flatMap((a) => a.sources))];
  return (
    <details className="limits">
      <summary>Quanto sono solide queste fonti</summary>
      <ul>
        {keys.map((key) => {
          const source: Source = SOURCES[key];
          return (
            <li key={key}>
              <SourceLink source={source} />: autorevolezza {source.authority}, valore pratico{' '}
              {source.practicalValue}. {source.limit}
              {source.abstractOnly ? ' Ne è stato letto solo il riassunto.' : ''}
            </li>
          );
        })}
      </ul>
      <p className="note">I giudizi sono di Claude, non punteggi ufficiali.</p>
    </details>
  );
};
