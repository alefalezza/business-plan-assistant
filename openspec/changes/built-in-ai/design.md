# Design

## Context

Vedi proposal.md per la motivazione. Fatti verificati il 27 dicembre 2026:

| Tema | Stato |
|---|---|
| Disponibilità | Siti web da Chrome 148; i parametri di campionamento sono ancora in prova |
| Lingue | Inglese, giapponese, spagnolo, tedesco, francese. L'italiano manca |
| Requisiti | 22 GB liberi e una GPU con più di 4 GB di memoria, oppure 16 GB di RAM e 4 core. Niente telefoni |
| Risposte JSON | Supportate con `responseConstraint` |
| Strumenti | Descritti nella proposta dell'API, assenti dalla guida di Chrome |
| Modello scelto dalla persona o remoto | Non previsto: decide il browser |
| Altri browser | Mozilla e WebKit sono contrari; Edge ha una versione sperimentale |

Fonti: [Prompt API](https://developer.chrome.com/docs/ai/prompt-api), [requisiti](https://developer.chrome.com/docs/ai/get-started), [proposta dell'API](https://github.com/webmachinelearning/prompt-api), [posizioni di Mozilla e WebKit](https://dev.to/itxshakil/built-in-ai-in-chrome-edge-firefox-and-safari-2027-guide-49lp).

Prova sul computer di sviluppo, con Chrome 159 senza finestra e profilo vuoto: `LanguageModel` esiste, ma `availability()` risponde `unavailable` per tutte le lingue provate, inglese compreso. Il computer ha 6 GB di RAM e una GPU integrata, sotto i requisiti: la prova non dice quindi nulla sull'italiano.

## Goals / Non-Goals

**Goals:**

- Riusare contratto, consenso e validazione di `browser-advisor`.

**Non-Goals:**

- Sostituire Claude: il modello è piccolo e adatto a domande circoscritte.

## Decisions

**Condizione di partenza.** Non si realizza finché `availability()` con `languages: ['it']` non risponde diversamente da `unavailable` su un computer che rispetta i requisiti. È la prima attività: se fallisce, ci si ferma.

**Nessuna traduzione intermedia.** Chrome sa tradurre sul dispositivo e potrebbe fare da ponte con l'inglese. Raddoppierebbe però i passaggi e gli errori proprio su termini fiscali e nomi delle voci, che le proposte devono ripetere esatti.

**Nessun aggiramento della lingua.** Omettere la lingua potrebbe far rispondere il modello comunque in italiano, ma con qualità non garantita e possibili errori: non lo offriamo.

**Due richieste per risposta.** Prima il testo, mostrato man mano; poi, nella stessa sessione, le proposte vincolate allo schema oggi in `tool.ts`. Evita di mostrare JSON a metà e non dipende dagli strumenti. Le proposte passano da `parseModelProposal`.

**Spazio misurato, non supposto.** `contextWindow` e `measureContextUsage()` guidano la riduzione, a partire dal contesto ridotto di `browser-advisor`. Una sessione nuova per domanda, chiusa alla fine, evita che il browser tolga in silenzio le parti più vecchie.

## Risks / Trade-offs

- [L'API può cambiare o restare solo su Chrome] → un solo file la usa, e la funzione è facoltativa.
- [Qualità insufficiente per un business plan] → prova con domande reali prima di pubblicare, con il criterio nelle attività.
- [Il browser può rimuovere il modello se manca spazio o non si usa] → la disponibilità si controlla a ogni apertura del consulente.
