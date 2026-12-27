/* Impostazioni del consulente: fornitore, chiave e modello. */
import { html, nothing } from 'lit-html';
import { CLAUDE_MODELS } from './providers/claude.ts';
import type { AdvisorSettings, ProviderKind } from './settings.ts';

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

const fieldValue = (id: string) =>
  (document.getElementById(id) as HTMLInputElement | HTMLSelectElement).value;
const submitWith = (action: () => unknown) => (e: Event) => {
  e.preventDefault();
  void action();
};

const claudeForm = (settings: AdvisorSettings) => {
  const activate = () =>
    settings.useClaude(
      fieldValue('claude-key'),
      fieldValue('claude-model'),
      (document.getElementById('claude-remember') as HTMLInputElement).checked,
    );
  return html`<form @submit=${submitWith(activate)}>
    <label for="claude-key"
      >Chiave API<small
        >Creala su
        <a href=${KEYS_PAGE} target="_blank" rel="noopener noreferrer">platform.claude.com</a>: usane una solo per
        questa app, con un limite di spesa.</small
      ><input
        type="password"
        id="claude-key"
        autocomplete="off"
        spellcheck="false"
        placeholder=${settings.hasKey ? 'Chiave già inserita' : ''}
    /></label>
    <label for="claude-model"
      >Modello<small>Con Opus 5.6 Anthropic conserva i dati per 30 giorni.</small
      ><select id="claude-model">
        ${CLAUDE_MODELS.map(
          ({ id, label }) =>
            html`<option value=${id} ?selected=${id === settings.saved.claudeModel}>${label}</option>`,
        )}
      </select></label
    >
    <label class="check" for="claude-remember"
      ><input type="checkbox" id="claude-remember" ?checked=${settings.keyRemembered} />Ricorda la chiave su
      questo dispositivo</label
    >
    <p class="note">
      Se non la ricordi, va reinserita quando riapri l’app. Se la ricordi, può leggerla chi usa questo profilo
      del browser.
    </p>
    <div class="chips">
      <button class="btn pri" ?disabled=${settings.checking}>
        ${settings.checking ? 'Verifica in corso.' : 'Verifica e attiva'}
      </button>
      ${
        settings.hasKey
          ? html`<button type="button" class="btn" @click=${settings.forgetKey}>Cancella la chiave</button>`
          : nothing
      }
    </div>
  </form>`;
};

const localForm = (settings: AdvisorSettings) => {
  const { models, saved } = settings;
  return html`<form @submit=${submitWith(() => settings.findModels(fieldValue('local-address')))}>
      <label for="local-address"
        >Indirizzo del programma<small>Ollama usa la porta 11434, LM Studio di solito la 1234.</small
        ><input id="local-address" autocomplete="off" spellcheck="false" value=${saved.localAddress}
      /></label>
      <details>
        <summary>Come preparare il programma</summary>
        <ul>
          <li>
            Ollama: avvialo con <code>OLLAMA_ORIGINS=${location.origin}</code> e
            <code>OLLAMA_CONTEXT_LENGTH=16384</code>.
          </li>
          <li>LM Studio: nelle impostazioni del server attiva CORS, e carica il modello con un contesto di 16.384.</li>
          <li>Scegli un modello che sappia usare gli strumenti (tool), altrimenti non propone modifiche.</li>
        </ul>
      </details>
      <button class="btn ${models.length ? '' : 'pri'}" ?disabled=${settings.checking}>
        ${settings.checking ? 'Cerco i modelli.' : 'Cerca i modelli'}
      </button>
    </form>
    ${
      models.length
        ? html`<form @submit=${submitWith(() => settings.useLocal(fieldValue('local-model')))}>
            <label for="local-model"
              >Modello<select id="local-model">
                ${models.map((id) => html`<option value=${id} ?selected=${id === saved.localModel}>${id}</option>`)}
              </select></label
            >
            <button class="btn pri">Attiva</button>
          </form>`
        : nothing
    }`;
};

export const settingsView = (settings: AdvisorSettings) => {
  const { choice, provider } = settings;
  return html`<div class="advisor-settings">
    <fieldset>
      <legend>Chi risponde alle tue domande?</legend>
      ${CHOICES.map(
        ({ kind, name, description }) =>
          html`<label for="advisor-${kind}"
            ><input
              type="radio"
              name="advisor-kind"
              id="advisor-${kind}"
              .checked=${choice === kind}
              @change=${() => settings.choose(kind)}
            /><span>${name}<small>${description}</small></span></label
          >`,
      )}
    </fieldset>
    ${choice === 'claude' ? claudeForm(settings) : nothing} ${choice === 'local' ? localForm(settings) : nothing}
    ${settings.error ? html`<p class="advisor-notice" role="alert">${settings.error}</p>` : nothing}
    <div class="chips">
      ${
        choice === 'off' && provider
          ? html`<button class="btn pri" @click=${settings.turnOff}>Spegni il consulente</button>`
          : nothing
      }
      ${
        provider
          ? html`<button class="btn" @click=${() => settings.show(false)}>Torna alla conversazione</button>`
          : nothing
      }
    </div>
  </div>`;
};
