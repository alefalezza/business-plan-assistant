/* Accesso con l'account OpenRouter, senza copiare chiavi: OAuth con PKCE, tutto nel browser. */
import { AssistantError } from './providers.ts';

const PENDING = 'openrouter-login';
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

/** Indirizzo a cui mandare la persona. Limite e scadenza sono proposte che può cambiare. */
export const startLogin = async (callback: string, session: Storage = sessionStorage) => {
  const verifier = random();
  const state = random();
  session.setItem(PENDING, JSON.stringify({ verifier, state }));
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return `https://openrouter.ai/auth?${new URLSearchParams({
    callback_url: callback,
    code_challenge: base64url(new Uint8Array(digest)),
    code_challenge_method: 'S256',
    state,
    limit: '5',
    expiration: '1-day',
  })}`;
};

/** Al ritorno scambia il codice con una chiave. Null se la pagina non arriva da un accesso. */
export const finishLogin = async (
  params: URLSearchParams,
  session: Storage = sessionStorage,
  send: typeof fetch = fetch,
): Promise<string | null> => {
  const pending = session.getItem(PENDING);
  session.removeItem(PENDING);
  const code = params.get('code');
  if (!code) return null;
  const { verifier, state } = JSON.parse(pending ?? '{}');
  if (!verifier || state !== params.get('state'))
    throw new AssistantError("L'accesso a OpenRouter non è partito da questa pagina. Riprova.");
  const response = await send('https://openrouter.ai/api/v1/auth/keys', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'omit',
    body: JSON.stringify({ code, code_verifier: verifier, code_challenge_method: 'S256' }),
  }).catch(() => null);
  const key = response?.ok ? (await response.json().catch(() => null))?.key : null;
  if (typeof key !== 'string') throw new AssistantError('OpenRouter non ha completato l’accesso. Riprova.');
  return key;
};
