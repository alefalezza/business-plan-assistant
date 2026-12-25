/* Avvio dell'app nel browser. */
import './style.css';
import { render } from 'lit-html';
import { examplePlan } from '../shared/content/example.ts';
import type { ServerStatus } from '../shared/protocol.ts';
import { type Plan, parsePlan } from '../shared/schema/plan.ts';
import { isStep } from '../shared/steps.ts';
import { createConversation } from './advisor/conversation.ts';
import { followConversation } from './advisor/panel.ts';
import type { App } from './app.ts';
import { createChart } from './components/chart.ts';
import { loadPlans, plansApi } from './saving/api.ts';
import { createSaveQueue } from './saving/saveQueue.ts';
import { createStore } from './state/store.ts';
import { createToasts } from './state/toasts.ts';
import { page } from './views/page.ts';

const LAST_OPENED = 'bpa-last-plan';

/** La memoria del browser può essere bloccata: in quel caso si apre il piano più recente. */
const lastOpened = () => {
  try {
    return localStorage.getItem(LAST_OPENED);
  } catch {
    return null;
  }
};
const remember = (id: string) => {
  try {
    localStorage.setItem(LAST_OPENED, id);
  } catch {}
};

const stepFromHash = () => {
  const anchor = location.hash.slice(1);
  return isStep(anchor) ? anchor : 'idea';
};

const enableAdvisor = async ({ conversation }: App) => {
  const response = await fetch('/api/status');
  const status: ServerStatus = await response.json();
  if (status.ai) conversation.configure(status.model);
};

const start = async () => {
  const root = document.getElementById('app') as HTMLElement;
  let app: App | null = null;
  const redraw = () => {
    const current = app;
    if (!current) return;
    document.body.classList.toggle('chat', current.conversation.isOpen);
    followConversation(() => render(page(current), root));
  };

  const queue = createSaveQueue({ transport: plansApi, onChange: redraw });
  let saved: Plan[] = [];
  let loaded = true;
  try {
    saved = (await loadPlans()).map(({ plan, version }) => {
      const parsed = parsePlan(plan);
      queue.register(parsed.id, version);
      return parsed;
    });
  } catch (error) {
    console.error(error);
    loaded = false;
  }

  const last = lastOpened();
  const initial = saved.find((p) => p.id === last) ?? saved[0] ?? examplePlan();
  const store = createStore({ queue, initial, plans: saved, remember });
  const toasts = createToasts(redraw);
  const conversation = createConversation({ store, toasts, redraw });
  app = { store, toasts, conversation, chart: createChart(redraw), redraw };

  const changeStep = () => {
    store.goTo(stepFromHash());
    const navigation = document.getElementById('nav');
    const current = navigation?.querySelector<HTMLElement>('[aria-current]');
    if (navigation && current) navigation.scrollLeft = current.offsetLeft - 60;
    const layoutTop = document.querySelector<HTMLElement>('.lay')?.offsetTop ?? 0;
    if (scrollY > layoutTop) scrollTo(0, layoutTop);
  };
  store.subscribe(redraw);
  addEventListener('hashchange', changeStep);
  addEventListener('beforeunload', (e) => {
    if (queue.onClose()) e.preventDefault();
  });
  changeStep();
  if (!loaded)
    toasts.show(
      'Non riesco a leggere i piani salvati: controlla che l’app sia avviata e ricarica la pagina.',
    );
  // Se il consulente non risponde, il resto dell'app funziona lo stesso.
  await enableAdvisor(app).catch(console.error);
};

void start();
