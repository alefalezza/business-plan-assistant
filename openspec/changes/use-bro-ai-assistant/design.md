# Design

## Context

Vedi proposal.md per la motivazione. Il codice di `bro-ai-assistant` è stato letto il 31 dicembre 2026, mentre era in scrittura: nomi e comportamenti vanno ricontrollati sulla beta. Il suo design descrive già come questa app la userà; questo documento lo completa.

- AI SDK, su cui si basa la libreria, copre ciò che il consulente usa di Claude. Fa eccezione `pause_turn`, che diventa una fine normale.
- `build/offline.ts` conserva ogni file della build: gli SDK si scaricano dopo l'avvio anche per chi non usa il consulente. Circa 265 kB compressi contro i 104 del modulo di Claude di oggi.
- OpenRouter [sconsiglia](https://openrouter.ai/docs/guides/overview/auth/oauth) di conservare la chiave in qualunque archivio del browser. Ammette il ritorno su `localhost` con qualsiasi porta; l'app gira su `127.0.0.1:8080`, da provare.

## Goals / Non-Goals

**Goals:** nessun codice sui fornitori in questa app; stesso comportamento di oggi per proposte, consenso, conversazione e avvisi.

**Non-Goals:** usare il pannello della libreria. Quello dell'app ha schede, azioni guidate e annullamento che la libreria non prevede.

## Da ottenere nella libreria prima di iniziare

Differenze trovate leggendo il codice. Si risolvono nel suo repository, non qui con un aggiramento.

| Punto | Effetto sul consulente | Serve |
|---|---|---|
| `pause_turn` di Claude non è gestito: la risposta risulta completa | Con la ricerca web una risposta può finire a metà senza avviso. Oggi l'app riprende da sola | Obbligatorio |
| I modelli senza funzioni non sono esclusi dall'elenco, anche se OpenRouter e Mistral lo dichiarano | La persona può scegliere un modello che non farà mai proposte | Utile |
| La chiave di OpenRouter va in `sessionStorage`, o in `localStorage` se ricordata | Contrasta con l'indicazione di OpenRouter; qui non offriamo di ricordarla | Da decidere là |

## Decisions

**Dipendenza a versione esatta da npm.** Durante lo sviluppo si usa `pnpm link ../bro-ai-assistant`, che non va mai nel commit: la verifica su GitHub non ha quella cartella. Alternativa scartata: un pacchetto dentro questo repository, che duplicherebbe la libreria comune.

**Le proposte sono una funzione di lettura** (`defineRead`). Non cambia il piano: raccoglie schede che la persona accetta una a una, controllate da `parseModelProposal`. Non serve la conferma della libreria.

**La conversazione la salva l'app.** `history().read` restituisce i messaggi del piano con l'esito delle proposte come testo; `write` non fa nulla. La libreria non salva una risposta fatta solo di letture, mentre qui una risposta di sole proposte va conservata. `conversation.ts` continua quindi a scrivere domanda, testo, fonti e proposte come oggi, sul piano della domanda.

**Corrispondenze.**

| Oggi | Con la libreria |
|---|---|
| `INSTRUCTIONS`, `localInstructions(step)` | `instructions({ size })` |
| Piano intero o `reducePlan` | `data({ size })` |
| 20 messaggi, 4 in locale | `limits.messages`, valori predefiniti |
| `max_tokens` 32.000 | `limits.outputTokens`: 32.000 |
| Ragionamento adattivo, `effort: medium`, `fallbacks` | `providerOptions.anthropic` |
| Consenso in `settings` | `ConsentRequiredError` e `acceptConsent` |
| Fasi in italiano | testi dell'app per `reasoning`, `searching`, `calling` |
| `bpa-advisor`, `bpa-claude-key` | prefisso `bpa_` |

Le vecchie voci si cancellano all'avvio: una chiave dimenticata resterebbe leggibile in chiaro.

**Una chiave alla volta**, come fa la libreria: cambiando fornitore la precedente si cancella. Meno comodo per chi alterna due fornitori, ma con meno segreti nel browser.

**Ritorno da OpenRouter.** Prima di partire si salva in `sessionStorage` il percorso del piano (`#/piani/<id>/<passo>`) e si aspetta `queue.flush()`. Al ritorno si chiama `finishOpenRouterLogin()` prima di disegnare l'app, poi si riapre il piano con il consulente aperto sulla scelta del modello.

**CSP con elenco chiuso**, da `connectSources(providers)`. `bro-ai-assistant/providers` non importa altro, quindi `build/page.ts` lo può usare.

**Copia senza rete completa.** Escludere i moduli dei fornitori romperebbe una pagina rimasta aperta mentre si pubblica una nuova versione.

## Risks / Trade-offs

- [Più destinazioni ammesse, più vie d'uscita per codice estraneo] → elenco chiuso e nessuno script esterno; resta un indebolimento reale rispetto a oggi.
- [Cambiano le richieste a Claude, che oggi funziona] → `@anthropic-ai/sdk` si toglie solo quando i casi di `claude.test.ts` passano sul nuovo percorso.
- [Istruzioni pensate per Claude possono rendere meno con altri modelli] → prova con domande reali prima di pubblicare.
- [Interfaccia della libreria ancora in movimento] → si inizia dalla beta, non prima.

## Migration Plan

La libreria prevede di entrare prima in Bro CMS, che non ha un consulente da sostituire, poi qui. Il formato dei piani non cambia: per tornare indietro basta annullare il ramo. `prototype/` resta finché le due app non funzionano, come previsto dal design della libreria.
