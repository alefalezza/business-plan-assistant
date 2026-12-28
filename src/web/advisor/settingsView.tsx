/* Impostazioni del consulente: fornitore, chiave e modello. */
import type { FormEvent } from 'react';
import { useApp } from '../useApp.tsx';
import { CLAUDE_MODELS } from './providers/claude.ts';
import type { ProviderKind } from './settings.ts';

const KEYS_PAGE = 'https://platform.claude.com/settings/keys';

const CHOICES: { kind: ProviderKind; name: string; description: string }[] = [
  { kind: 'off', name: 'Spento', description: 'Nessun dato esce dall’app. Tutto il resto funziona.' },
  {
    kind: 'claude',
    name: 'Claude, con la tua chiave',
    description:
      'Le risposte migliori, anche con ricerca web. Il piano va ad Anthropic a ogni domanda. Si paga a consumo.',
  },
  {
    kind: 'local',
    name: 'Un programma su questo computer',
    description:
      'Per esempio Ollama o LM Studio. Gratis, e con un modello locale i dati non escono dal computer. Serve un computer potente e le risposte sono meno affidabili.',
  },
];

/** Alla conferma del modulo passa i valori scritti, senza ricaricare la pagina. */
const submitWith = (action: (values: FormData) => unknown) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  void action(new FormData(e.currentTarget));
};

const ClaudeForm = () => {
  const { advisorSettings: settings } = useApp();
  const activate = (values: FormData) =>
    settings.activateClaude(String(values.get('key')), String(values.get('model')), values.has('remember'));
  return (
    <form onSubmit={submitWith(activate)}>
      <label htmlFor="claude-key">
        Chiave API
        <small>
          Creala su{' '}
          <a href={KEYS_PAGE} target="_blank" rel="noopener noreferrer">
            platform.claude.com
          </a>
          : usane una solo per questa app, con un limite di spesa.
        </small>
        <input
          type="password"
          id="claude-key"
          name="key"
          autoComplete="off"
          spellCheck={false}
          placeholder={settings.hasKey ? 'Chiave già inserita' : ''}
        />
      </label>
      <label htmlFor="claude-model">
        Modello
        <small>Con Opus 5.6 Anthropic conserva i dati per 30 giorni.</small>
        <select id="claude-model" name="model" defaultValue={settings.saved.claudeModel}>
          {CLAUDE_MODELS.map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="check" htmlFor="claude-remember">
        <input type="checkbox" id="claude-remember" name="remember" defaultChecked={settings.keyRemembered} />
        Ricorda la chiave su questo dispositivo
      </label>
      <p className="note">
        Se non la ricordi, va reinserita quando riapri l’app. Se la ricordi, può leggerla chi usa questo
        profilo del browser.
      </p>
      <div className="chips">
        <button type="submit" className="btn pri" disabled={settings.checking}>
          {settings.checking ? 'Verifica in corso.' : 'Verifica e attiva'}
        </button>
        {settings.hasKey && (
          <button type="button" className="btn" onClick={settings.forgetKey}>
            Cancella la chiave
          </button>
        )}
      </div>
    </form>
  );
};

const LocalForms = () => {
  const { advisorSettings: settings } = useApp();
  const { models, saved } = settings;
  return (
    <>
      <form onSubmit={submitWith((values) => settings.findModels(String(values.get('address'))))}>
        <label htmlFor="local-address">
          Indirizzo del programma
          <small>Ollama usa la porta 11434, LM Studio di solito la 1234.</small>
          <input
            id="local-address"
            name="address"
            autoComplete="off"
            spellCheck={false}
            defaultValue={saved.localAddress}
          />
        </label>
        <details>
          <summary>Come preparare il programma</summary>
          <ul>
            <li>
              Ollama: avvialo con <code>OLLAMA_ORIGINS={location.origin}</code> e{' '}
              <code>OLLAMA_CONTEXT_LENGTH=16384</code>.
            </li>
            <li>
              LM Studio: nelle impostazioni del server attiva CORS, e carica il modello con un contesto di
              16.384.
            </li>
            <li>
              Scegli un modello che sappia usare gli strumenti (tool), altrimenti non propone modifiche.
            </li>
          </ul>
        </details>
        <button type="submit" className={`btn ${models.length ? '' : 'pri'}`} disabled={settings.checking}>
          {settings.checking ? 'Cerco i modelli.' : 'Cerca i modelli'}
        </button>
      </form>
      {models.length > 0 && (
        <form onSubmit={submitWith((values) => settings.activateLocal(String(values.get('model'))))}>
          <label htmlFor="local-model">
            Modello
            <select id="local-model" name="model" defaultValue={saved.localModel}>
              {models.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="btn pri">
            Attiva
          </button>
        </form>
      )}
    </>
  );
};

export const SettingsView = () => {
  const { advisorSettings: settings } = useApp();
  const { choice, provider } = settings;
  return (
    <div className="advisor-settings">
      <fieldset>
        <legend>Chi risponde alle tue domande?</legend>
        {CHOICES.map(({ kind, name, description }) => (
          <label key={kind} htmlFor={`advisor-${kind}`}>
            <input
              type="radio"
              name="advisor-kind"
              id={`advisor-${kind}`}
              checked={choice === kind}
              onChange={() => settings.choose(kind)}
            />
            <span>
              {name}
              <small>{description}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {choice === 'claude' && <ClaudeForm />}
      {choice === 'local' && <LocalForms />}
      {settings.error && (
        <p className="advisor-notice" role="alert">
          {settings.error}
        </p>
      )}
      <div className="chips">
        {choice === 'off' && provider && (
          <button type="button" className="btn pri" onClick={settings.turnOff}>
            Spegni il consulente
          </button>
        )}
        {provider && (
          <button type="button" className="btn" onClick={() => settings.show(false)}>
            Torna alla conversazione
          </button>
        )}
      </div>
    </div>
  );
};
