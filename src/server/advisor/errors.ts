/* Errori dell'API spiegati alla persona. */
import Anthropic from '@anthropic-ai/sdk';

export const explainError = (e: unknown) => {
  if (e instanceof Anthropic.AuthenticationError)
    return 'La chiave API non è valida. Controlla ANTHROPIC_API_KEY nel file .env e riavvia l’app.';
  if (e instanceof Anthropic.PermissionDeniedError)
    return 'La chiave API non ha i permessi per questo modello.';
  if (e instanceof Anthropic.NotFoundError) return 'Il modello indicato nel file .env non esiste.';
  if (e instanceof Anthropic.RateLimitError) return 'Troppe richieste ravvicinate. Riprova tra un minuto.';
  if (e instanceof Anthropic.APIConnectionError)
    return 'Non riesco a raggiungere Anthropic. Controlla la connessione.';
  if (e instanceof Anthropic.APIError && e.status >= 500)
    return 'Il servizio di Anthropic è momentaneamente sovraccarico. Riprova tra poco.';
  if (e instanceof Anthropic.APIError && /credit balance/i.test(e.message))
    return 'Il credito della chiave API è esaurito. Ricaricalo nella console di Anthropic.';
  return 'Il consulente non è riuscito a rispondere. Riprova.';
};
