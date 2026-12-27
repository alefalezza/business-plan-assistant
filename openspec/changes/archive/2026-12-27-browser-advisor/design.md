# Design

## Context

Vedi proposal.md per la motivazione. Fatti verificati il 27 dicembre 2026:

- `respond.ts` usa solo l'SDK di Anthropic e il contratto `AdvisorEvent`: nulla lo lega a Node.js. `createConversation` accetta già una funzione `ask` sostituibile.
- L'API di Claude accetta chiamate dal browser: da Chrome 159 una richiesta con una chiave finta ha ricevuto un 401 leggibile. L'SDK invia la chiave in `authorization`, che l'API riconosce e il CORS ammette, e richiede `dangerouslyAllowBrowser`, perché una chiave nel browser è esposta a chi controlla la pagina.
- Istruzioni e piano d'esempio occupano circa 22.000 caratteri, senza conversazione: a occhio 6.000-8.000 token.
- Ollama usa per impostazione iniziale un contesto di 4.096 token ([FAQ](https://docs.ollama.com/faq)): il piano non ci sta e il testo in eccesso si perde. Accetta richieste solo da origini locali o elencate in `OLLAMA_ORIGINS`. In LM Studio il CORS è spento finché non lo si attiva.
- Da Chrome 142 un sito pubblico deve ottenere un permesso per collegarsi a questo computer; serve HTTPS. Una pagina servita da `localhost` è esente ([guida](https://developer.chrome.com/docs/modern-web-guidance/guides/security/local-network-access)).

## Goals / Non-Goals

**Goals:**

- Un solo contratto per tutti i fornitori, pronto per `built-in-ai`.
- Nessun intermediario tra browser e fornitore.

**Non-Goals:**

- Pari qualità tra modelli locali e Claude.
- Proteggere la chiave da chi controlla il dispositivo o da estensioni ostili.

## Decisions

**Interfaccia `AdvisorProvider`**: `ask(request, signal)`, che restituisce eventi `AdvisorEvent`, e una descrizione con destinatario, modello e capacità (`canSearchWeb`). La verifica della configurazione è a parte, perché precede la creazione del fornitore. `conversation.ts` riceve il fornitore attivo e non sa quale sia. `errors.ts` diventa parte del fornitore Claude.

**Claude con l'SDK attuale**, importato in modo dinamico quando serve. Restano istruzioni, strumento, ricerca web e giro dello strumento. Alternativa scartata: `fetch` a mano, che costringerebbe a riscrivere streaming ed errori.

**Programma locale con l'API compatibile con OpenAI** (`/v1/models`, `/v1/chat/completions`), che copre più programmi con un solo codice, con lo stesso strumento `propose_changes`. L'API nativa di Ollama permetterebbe di fissare il contesto a ogni richiesta, ma varrebbe per un solo programma. Basta un piccolo client `fetch`, senza un altro SDK.

**Contesto ridotto per i modelli locali.** Una funzione pura prepara il piano: sezione del passo aperto completa, le altre con soli nomi delle voci, risultati in sintesi, istruzioni con i soli campi del passo e ultimi quattro messaggi. Obiettivo: il piano d'esempio sta in 12.000 caratteri. A risposta conclusa si confrontano i `prompt_tokens` dichiarati con i caratteri inviati: sotto un token ogni sei caratteri il testo è stato quasi certamente tagliato e si mostra l'avviso. Se il programma non dichiara il dato, l'avviso non compare: è un limite noto.

**Indirizzo locale limitato** a `localhost` e `127.0.0.1`, con porta a scelta. La CSP diventa `connect-src 'self' https://api.anthropic.com http://localhost:* http://127.0.0.1:*`. Un altro computer della rete richiederebbe di aprire la CSP a qualunque indirizzo: resta fuori finché non serve.

**Modelli remoti attraverso il programma locale.** Ollama può usare modelli nel cloud con l'accesso fatto sul computer, senza chiavi nell'app ([documentazione](https://docs.ollama.com/cloud)). Funziona senza codice in più, ma i dati escono dal computer e l'app non può saperlo con certezza: per questo il testo sul destinatario lo dice sempre.

**Chiave** in `sessionStorage`; con «Ricorda la chiave su questo dispositivo» in `localStorage`, separato dall'archivio dei piani. Alternativa scartata: IndexedDB, che protegge allo stesso modo ma richiede letture asincrone e un'altra versione dell'archivio. Non si cifra con una chiave tenuta accanto: darebbe solo un'impressione di sicurezza. Il testo consiglia una chiave dedicata con un limite di spesa.

**Consenso** ricordato per coppia fornitore e indirizzo. Si cancella spegnendo il consulente.

## Risks / Trade-offs

- [Un codice estraneo nella pagina leggerebbe la chiave] → CSP senza script esterni, nessuna dipendenza caricata da altri siti, chiave non ricordata per impostazione iniziale.
- [I modelli locali piccoli danno consigli deboli o proposte errate] → stessa validazione, etichetta «da verificare», avviso nella scelta del fornitore.
- [Safari potrebbe bloccare il collegamento a `http://localhost` da una pagina HTTPS; non verificato] → prova nelle attività; se fallisce, il messaggio indica un browser adatto.
- [Alcune organizzazioni Anthropic potrebbero non permettere chiamate dal browser; non verificato] → la verifica della configurazione mostra il motivo ricevuto.
- [Autorizzare l'origine dell'app in Ollama la lascia usare tutti i modelli del computer] → le istruzioni indicano l'origine esatta, mai `*`.

## Migration Plan

Nessuna: l'app non è ancora in uso. Questo change e `static-pwa` si realizzano insieme, perché senza consulente il server non serve più.

## Prove non eseguite

Change archiviato il 27 dicembre 2026 su richiesta della persona, con l'attività 4.6 aperta. Non risultano prove con Ollama e LM Studio veri, con Safari e Firefox, né una conversazione con una chiave di Claude vera: i test usano risposte simulate. Con una chiave finta l'API vera risponde e l'app spiega l'errore.
