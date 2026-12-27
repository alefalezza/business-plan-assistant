# Proposal

## Why

Il consulente IA è l'unica altra ragione per avere un server: custodisce la chiave e inoltra le domande ad Anthropic. Il browser può parlare direttamente con l'API di Claude o con un modello che gira sul computer della persona. Così il piano arriva solo al destinatario che la persona ha scelto, oppure non esce dal computer.

Dipende da `local-first-storage`.

## What Changes

- Il consulente funziona nel browser, con una scelta tra: spento, Claude con la propria chiave, programma locale compatibile con l'API di OpenAI (per esempio Ollama o LM Studio).
- Il consulente parte spento. La persona lo configura dal pannello, non più da un file `.env`.
- Prima del primo invio l'app dice chi riceve i dati e chiede conferma.
- La chiave resta in memoria fino alla chiusura della scheda; si conserva sul dispositivo solo a richiesta. Non entra mai nei file dei piani.
- Con un programma locale l'app invia una versione ridotta del piano e avvisa se il modello non l'ha letto tutto.
- **BREAKING**: `ANTHROPIC_API_KEY`, `AI_MODEL` e la rotta `/api/advisor` non servono più.

Fuori da questo change: modelli integrati in Chrome (`built-in-ai`), programmi su altri computer della rete, altri servizi remoti, ricerca web con i modelli locali.

## Capabilities

### New Capabilities

- `advisor-providers`: scelta, configurazione e comportamento comune dei fornitori di IA.
- `advisor-privacy`: consenso, destinatario dei dati e custodia della chiave.

### Modified Capabilities

Nessuna: le due capability non si sovrappongono a `plan-storage` e `plan-files`.

## Impact

- `src/server/advisor/*` passa in `src/web/advisor/providers/`; `src/shared/protocol.ts` diventa `src/web/advisor/protocol.ts`, senza `ServerStatus`
- `src/web/advisor/{conversation,panel,stream}.ts`, `src/web/main.ts`
- La CSP deve permettere le connessioni ai fornitori (vedi `static-pwa`)
- `@anthropic-ai/sdk` entra nel codice del browser, caricato solo se serve
- `.env.example`, `compose.yaml`, README
