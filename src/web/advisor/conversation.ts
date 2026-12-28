/* Conversazione con il consulente: domande, risposta in arrivo e proposte da accettare o scartare. */

import { type ChatMessage, MAX_MESSAGES, type Plan } from '../../shared/schema/plan.ts';
import { type Proposal, parseModelProposal } from '../../shared/schema/proposals.ts';
import { type GeneralSection, SECTIONS } from '../../shared/schema/sections.ts';
import type { Store } from '../state/store.ts';
import type { Toasts } from '../state/toasts.ts';
import { DEEP_DIVES, type PromptAction } from './actions.ts';
import { applyProposal } from './applyProposal.ts';
import type { AdvisorEvent, AdvisorProvider, AdvisorRequest } from './protocol.ts';
import { summarizeResults } from './resultsSummary.ts';
import type { AdvisorSettings } from './settings.ts';

/** Messaggi precedenti inviati al modello. */
const HISTORY_LENGTH = 20;
const NO_REPLY = 'Il consulente non ha risposto. Controlla la connessione e riprova.';

interface Reply {
  plan: Plan;
  abortController: AbortController;
  text: string;
  phase: string;
}
interface Dependencies {
  store: Store;
  toasts: Toasts;
  redraw: () => void;
  settings: Pick<AdvisorSettings, 'provider' | 'hasConsent' | 'giveConsent'>;
}
interface Question {
  text: string;
  web: boolean;
}

const STATUS_LABELS = { accepted: 'accettata', rejected: 'scartata' };
const summarizeProposal = (p: Proposal) => {
  const name = ('name' in p.item && p.item.name) || p.reference;
  return `${p.action} ${p.section} ${name} (${p.status ? STATUS_LABELS[p.status] : 'in attesa'})`;
};
const forModel = ({ role, text, proposals }: ChatMessage): AdvisorRequest['messages'][number] => ({
  role,
  text: proposals.length ? `${text}\n[Proposte: ${proposals.map(summarizeProposal).join('; ')}]` : text,
});

export const createConversation = ({ store, toasts, redraw, settings }: Dependencies) => {
  let isOpen = false;
  let draft = '';
  let searchWeb = false;
  let incoming: Reply | null = null;
  /** Domanda che aspetta il consenso all'invio. */
  let waiting: Question | null = null;
  /** Avviso sull'ultima risposta, con il piano a cui si riferisce. */
  let notice: { plan: Plan; text: string } | null = null;

  const buildRequest = (plan: Plan, web: boolean): AdvisorRequest => {
    const { chat, ...rest } = plan;
    return {
      web,
      step: store.step,
      plan: rest,
      results: summarizeResults(store.results),
      openIssues: store.openIssues().map((e) => e.title),
      messages: chat.slice(-HISTORY_LENGTH).map(forModel),
    };
  };

  /** Aggiorna la risposta con un evento; ritorna il messaggio d'errore, se c'è. */
  const receive = (event: AdvisorEvent, reply: Reply, message: ChatMessage): string | undefined => {
    switch (event.type) {
      case 'text':
        reply.text += event.data;
        reply.phase = '';
        break;
      case 'phase':
        reply.phase = event.data;
        break;
      case 'proposals':
        message.proposals.push(...event.data.map(parseModelProposal).filter((p) => p !== null));
        break;
      case 'source':
        if (!message.sources.some((f) => f.url === event.data.url)) message.sources.push(event.data);
        break;
      case 'notice':
        notice = { plan: reply.plan, text: event.data };
        break;
      case 'error':
        return event.data;
    }
    return undefined;
  };

  const contact = async (provider: AdvisorProvider, { text, web }: Question) => {
    const { plan } = store;
    const userMessage: ChatMessage = { role: 'user', text, proposals: [], sources: [] };
    const message: ChatMessage = { role: 'assistant', text: '', proposals: [], sources: [] };
    const reply: Reply = {
      plan,
      abortController: new AbortController(),
      text: '',
      phase: 'Sto leggendo il piano.',
    };
    const { signal } = reply.abortController;
    incoming = reply;
    notice = null;
    store.update(plan, () => plan.chat.push(userMessage));

    let error: string | undefined;
    try {
      for await (const event of provider.ask(buildRequest(plan, web), signal)) {
        error = receive(event, reply, message) ?? error;
        redraw();
      }
    } catch {
      if (!signal.aborted) error = NO_REPLY;
    }

    message.text = reply.text.trim();
    incoming = null;
    // Si salva il piano della domanda, anche se nel frattempo ne è stato aperto un altro.
    store.update(plan, () => {
      if (message.text || message.proposals.length) plan.chat.push(message);
      else {
        // Domanda senza risposta: torna nel campo di testo.
        plan.chat = plan.chat.filter((m) => m !== userMessage);
        draft ||= text;
      }
      plan.chat = plan.chat.slice(-MAX_MESSAGES);
    });
    if (error) toasts.show(error);
  };

  /** Alla prima domanda per un destinatario si chiede il consenso: fino ad allora non parte nulla. */
  const ask = async (question: string, web = searchWeb) => {
    const text = question.trim();
    if (incoming || !text) return;
    isOpen = true;
    const { provider } = settings;
    if (provider && settings.hasConsent()) {
      waiting = null;
      return contact(provider, { text, web });
    }
    waiting = provider && { text, web };
    if (!provider) draft ||= text;
    redraw();
  };

  /** Inserisce una proposta nel piano aperto e ritorna la funzione per annullare. */
  const insert = (plan: Plan, proposal: Proposal) => {
    const undo = applyProposal(plan, proposal);
    if (!undo) return null;
    proposal.status = 'accepted';
    return () => {
      delete proposal.status;
      undo();
    };
  };

  return {
    get active() {
      return settings.provider !== null;
    },
    get isOpen() {
      return isOpen;
    },
    get busy() {
      return incoming !== null;
    },
    /** Risposta in arrivo per il piano aperto. */
    get incoming() {
      return incoming?.plan === store.plan ? incoming : null;
    },
    get draft() {
      return draft;
    },
    get searchWeb() {
      return searchWeb;
    },

    get waiting() {
      return waiting;
    },
    get notice() {
      return notice?.plan === store.plan ? notice.text : '';
    },

    /** Risposta alla richiesta di consenso; senza consenso la domanda torna nel campo di testo. */
    answerConsent(granted: boolean) {
      const question = waiting;
      waiting = null;
      if (!question) return;
      if (granted) {
        settings.giveConsent();
        void ask(question.text, question.web);
      } else {
        draft ||= question.text;
        redraw();
      }
    },
    show(visible: boolean) {
      isOpen = visible;
      redraw();
    },
    write(text: string) {
      draft = text;
      redraw();
    },
    setSearchWeb(value: boolean) {
      searchWeb = value;
      redraw();
    },
    send() {
      if (incoming || !draft.trim()) return;
      const question = draft;
      draft = '';
      void ask(question);
    },
    ask,
    run: ({ request, web }: PromptAction) => ask(request, web || searchWeb),
    deepDive: (section: GeneralSection, name: string) =>
      ask(
        `Approfondiamo “${name || 'senza nome'}” (${SECTIONS[section].name}). ${DEEP_DIVES[section]} Alla fine proponi come aggiornare la voce.`,
      ),
    stop: () => incoming?.abortController.abort(),

    clear() {
      const { plan } = store;
      const before = plan.chat;
      if (incoming || !before.length) return;
      notice = null;
      store.update(plan, () => {
        plan.chat = [];
      });
      toasts.show('Conversazione cancellata.', () =>
        store.update(plan, () => {
          plan.chat = [...before, ...plan.chat];
        }),
      );
    },

    accept(proposals: Proposal[]) {
      const { plan } = store;
      let undos: (() => void)[] = [];
      store.update(plan, () => {
        undos = proposals.map((p) => insert(plan, p)).filter((f) => f !== null);
      });
      if (!undos.length) {
        toasts.show('La voce da aggiornare non esiste più nel piano.');
        return;
      }
      toasts.show(
        proposals.length === 1 ? 'Inserita nel piano.' : `${undos.length} proposte inserite nel piano.`,
        () =>
          store.update(plan, () => {
            for (const undo of undos.reverse()) undo();
          }),
      );
    },
    reject: (proposal: Proposal) =>
      store.update(store.plan, () => {
        proposal.status = 'rejected';
      }),
  };
};
export type Conversation = ReturnType<typeof createConversation>;
