/*
 * Scelta del fornitore di IA. La chiave di Claude sta fuori dai piani: nella sessione della scheda oppure,
 * solo se la persona lo chiede, nella memoria del browser.
 */
import { type AdvisorProvider, ProviderError } from './protocol.ts';
import { CLAUDE_MODELS, checkClaude, createClaude } from './providers/claude.ts';
import { createLocal, DEFAULT_ADDRESS, listLocalModels, parseAddress } from './providers/local.ts';

export type ProviderKind = 'off' | 'claude' | 'local';
interface Saved {
  kind: ProviderKind;
  claudeModel: string;
  localAddress: string;
  localModel: string;
  /** Destinatari a cui la persona ha già acconsentito a inviare i dati. */
  consents: string[];
}
type Memory = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
interface Options {
  /** Memoria che resta, e memoria che finisce con la scheda. */
  lasting: Memory;
  session: Memory;
  onChange: () => void;
}

const SETTINGS = 'bpa-advisor';
const KEY = 'bpa-claude-key';
const INITIAL: Saved = {
  kind: 'off',
  claudeModel: CLAUDE_MODELS[0].id,
  localAddress: DEFAULT_ADDRESS,
  localModel: '',
  consents: [],
};

/** La memoria del browser può essere bloccata o piena: allora vale solo finché la pagina è aperta. */
export const createMemory = (open: () => Storage): Memory => {
  const fallback = new Map<string, string>();
  const attempt = <T>(action: (storage: Storage) => T, otherwise: () => T) => {
    try {
      return action(open());
    } catch {
      return otherwise();
    }
  };
  return {
    getItem: (key) =>
      fallback.get(key) ??
      attempt(
        (s) => s.getItem(key),
        () => null,
      ),
    setItem(key, value) {
      fallback.delete(key);
      attempt(
        (s) => s.setItem(key, value),
        () => void fallback.set(key, value),
      );
    },
    removeItem(key) {
      fallback.delete(key);
      attempt(
        (s) => s.removeItem(key),
        () => {},
      );
    },
  };
};

const readSaved = (memory: Memory): Saved => {
  try {
    return { ...INITIAL, ...JSON.parse(memory.getItem(SETTINGS) ?? '{}') };
  } catch {
    return { ...INITIAL };
  }
};

export const createAdvisorSettings = ({ lasting, session, onChange }: Options) => {
  let saved = readSaved(lasting);
  let isOpen = false;
  let choice: ProviderKind = saved.kind;
  let checking = false;
  let error = '';
  let models: string[] = [];
  let foundAt = '';

  const apiKey = () => session.getItem(KEY) ?? lasting.getItem(KEY) ?? '';
  const build = (): AdvisorProvider | null => {
    const key = apiKey();
    if (saved.kind === 'claude' && key) return createClaude({ apiKey: key, model: saved.claudeModel });
    if (saved.kind === 'local' && saved.localModel)
      return createLocal({ address: saved.localAddress, model: saved.localModel });
    return null;
  };
  let provider = build();

  const save = (changes: Partial<Saved>) => {
    saved = { ...saved, ...changes };
    lasting.setItem(SETTINGS, JSON.stringify(saved));
    provider = build();
  };
  const forgetKey = () => {
    session.removeItem(KEY);
    lasting.removeItem(KEY);
    provider = build();
  };
  /** Esegue una verifica e mostra l'eventuale errore; chiude le impostazioni se il fornitore è pronto. */
  const verify = async (action: () => Promise<boolean>) => {
    if (checking) return;
    checking = true;
    error = '';
    onChange();
    try {
      if (await action()) isOpen = false;
    } catch (e) {
      error = e instanceof ProviderError ? e.message : 'La verifica non è riuscita. Riprova.';
    }
    checking = false;
    onChange();
  };

  return {
    /** Null se il consulente è spento o non ancora configurato. */
    get provider() {
      return provider;
    },
    get saved(): Readonly<Saved> {
      return saved;
    },
    get isOpen() {
      return isOpen;
    },
    get choice() {
      return choice;
    },
    get checking() {
      return checking;
    },
    get error() {
      return error;
    },
    /** Modelli trovati nel programma locale. */
    get models(): readonly string[] {
      return models;
    },
    get hasKey() {
      return !!apiKey();
    },
    get keyRemembered() {
      return !!lasting.getItem(KEY);
    },

    show(visible: boolean) {
      isOpen = visible;
      choice = saved.kind;
      error = '';
      models = [];
      onChange();
    },
    choose(kind: ProviderKind) {
      choice = kind;
      error = '';
      onChange();
    },
    /** Spegne il consulente e dimentica i consensi; la chiave si cancella a parte. */
    turnOff() {
      save({ kind: 'off', consents: [] });
      isOpen = false;
      onChange();
    },
    activateClaude: (typedKey: string, model: string, rememberKey: boolean) =>
      verify(async () => {
        const key = typedKey.trim() || apiKey();
        if (!key) throw new ProviderError('Inserisci la chiave API.');
        await checkClaude({ apiKey: key, model });
        forgetKey();
        (rememberKey ? lasting : session).setItem(KEY, key);
        save({ kind: 'claude', claudeModel: model });
        return true;
      }),
    findModels: (address: string) =>
      verify(async () => {
        const origin = parseAddress(address);
        models = [];
        models = await listLocalModels(origin);
        foundAt = origin;
        return false;
      }),
    activateLocal(model: string) {
      save({ kind: 'local', localAddress: foundAt || saved.localAddress, localModel: model });
      isOpen = false;
      onChange();
    },
    forgetKey() {
      forgetKey();
      onChange();
    },

    hasConsent: () => !!provider && saved.consents.includes(provider.recipient),
    giveConsent() {
      if (provider) save({ consents: [...new Set([...saved.consents, provider.recipient])] });
    },
  };
};
export type AdvisorSettings = ReturnType<typeof createAdvisorSettings>;
