import { z } from 'zod';
import { type Confirmation, createAssistant } from '../lib/assistant.ts';
import { finishLogin, startLogin } from '../lib/openrouterLogin.ts';
import {
  type Access,
  AssistantError,
  type Connection,
  listModels,
  localBaseURL,
  PROVIDERS,
} from '../lib/providers.ts';
import { createTasks } from './app.ts';
import './style.css';

z.config({ jitless: true }); // la CSP vieta di generare codice

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const show = (id: string, visible: boolean) => {
  get(id).hidden = !visible;
};
/** Sempre testo, mai HTML: una risposta non può caricare immagini o aprire link. */
const append = (parent: HTMLElement, tag: string, text: string, className = '') => {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  parent.append(element);
  return element;
};

const app = createTasks(() => render());
const assistant = createAssistant({
  instructions:
    "Aiuti la persona a gestire la sua lista di attività. Rispondi in italiano, in breve e senza markdown. Se serve una nota, leggila con l'apposita funzione.",
  context: app.context,
  tools: app.tools,
  confirm: askConfirmation,
});

function render() {
  const list = get('tasks');
  list.replaceChildren();
  for (const { title, status, due, note } of app.tasks) {
    const item = append(list, 'li', '', status === 'fatta' ? 'done' : '');
    append(item, 'strong', title);
    append(item, 'span', `${status}, entro ${due}`);
    if (note) append(item, 'small', note);
  }
  get('sent').textContent = assistant.preview();
}

function askConfirmation({ tool, input, signal }: Confirmation) {
  const { id, ...changes } = input as { id: number; status?: string; due?: string };
  const title = app.tasks.find((t) => t.id === id)?.title ?? `attività ${id}`;
  const dialog = get<HTMLDialogElement>('confirm');
  get('confirm-tool').textContent = tool.name;
  get('confirm-text').textContent = `${title}: ${
    Object.entries(changes)
      .map(([key, value]) => `${key === 'due' ? 'scadenza' : 'stato'} → ${value}`)
      .join(', ') || 'nessun cambiamento'
  }`;
  return new Promise<boolean>((resolve) => {
    const stop = () => dialog.close('no');
    signal.addEventListener('abort', stop, { once: true });
    dialog.addEventListener(
      'close',
      () => {
        signal.removeEventListener('abort', stop);
        resolve(dialog.returnValue === 'yes');
      },
      { once: true },
    );
    dialog.returnValue = 'no'; // vale anche per Esc
    dialog.showModal();
  });
}

let access: Access | null = null;
let running: AbortController | null = null;

const selected = () =>
  PROVIDERS.find((p) => p.id === get<HTMLSelectElement>('provider').value) ?? PROVIDERS[0]!;
const fail = (error: unknown) => {
  get('status').textContent = error instanceof AssistantError ? error.message : 'Qualcosa non ha funzionato.';
};

const chooseProvider = () => {
  running?.abort();
  access = null;
  const provider = selected();
  show('key-row', !provider.local);
  show('address-row', !!provider.local);
  show('login', provider.id === 'openrouter');
  show('model-row', false);
  get<HTMLInputElement>('key').value = '';
  get('status').textContent = '';
  get('recipient').textContent = `A ogni domanda i dati vanno a: ${provider.recipient}.`;
  if (provider.keysPage) get<HTMLAnchorElement>('keys-page').href = provider.keysPage;
  update();
};

const update = () => {
  get<HTMLButtonElement>('send').disabled = !access || !!running;
  show('stop', !!running);
};

const connect = async (key: string) => {
  const provider = selected();
  get('status').textContent = 'Verifica in corso.';
  try {
    const baseURL = provider.local ? localBaseURL(get<HTMLInputElement>('address').value) : provider.baseURL;
    const candidate = { provider, baseURL, apiKey: key.trim() };
    const models = await listModels(candidate);
    if (selected() !== provider) return; // nel frattempo la persona ha cambiato fornitore
    access = candidate;
    get('models').replaceChildren(
      ...models.map((id) => Object.assign(document.createElement('option'), { value: id })),
    );
    get<HTMLInputElement>('model').value = provider.local ? (models[0] ?? '') : '';
    get<HTMLInputElement>('key').value = '';
    show('model-row', true);
    get('status').textContent =
      `Collegato: ${models.length} modelli. Scegline uno che sappia usare funzioni.`;
  } catch (error) {
    fail(error);
  }
  update();
};

const OUTCOMES = { done: 'eseguita', refused: 'rifiutata', failed: 'non riuscita' };

const ask = async (question: string) => {
  const model = get<HTMLInputElement>('model').value.trim();
  if (!access || running) return;
  if (!model) {
    get('status').textContent = 'Scegli un modello.';
    return;
  }
  const connection: Connection = { ...access, model };
  running = new AbortController();
  update();
  const log = get('log');
  append(log, 'p', question, 'question');
  const answer = append(log, 'div', '', 'answer');
  let paragraph: HTMLElement | null = null;
  for await (const event of assistant.ask(connection, question, running.signal)) {
    if (event.type === 'text') {
      paragraph ??= append(answer, 'p', '');
      paragraph.textContent += event.text;
    } else {
      paragraph = null;
      if (event.type === 'tool') append(answer, 'p', `${event.name}: ${OUTCOMES[event.outcome]}`, 'tool');
      else append(answer, 'p', event.message, 'error');
    }
  }
  if (running.signal.aborted) append(answer, 'p', 'Interrotta.', 'tool');
  running = null;
  update();
};

get<HTMLSelectElement>('provider').append(
  ...PROVIDERS.map(({ id, name }) =>
    Object.assign(document.createElement('option'), { value: id, textContent: name }),
  ),
);
get('provider').addEventListener('change', chooseProvider);
get('connect').addEventListener('submit', (e) => {
  e.preventDefault();
  void connect(get<HTMLInputElement>('key').value);
});
get('login').addEventListener('click', async () => {
  location.href = await startLogin(`${location.origin}${location.pathname}`);
});
get('stop').addEventListener('click', () => running?.abort());
get('clear').addEventListener('click', () => {
  running?.abort();
  assistant.clear();
  get('log').replaceChildren();
});
get('ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = get<HTMLInputElement>('question');
  const question = input.value.trim();
  if (!question || !access || running) return;
  if (get<HTMLInputElement>('model').value.trim()) input.value = '';
  void ask(question);
});

chooseProvider();
render();

const params = new URLSearchParams(location.search);
if (location.search) history.replaceState(null, '', location.pathname);
try {
  const key = await finishLogin(params);
  if (key) await connect(key);
} catch (error) {
  fail(error);
}
