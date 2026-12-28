# Design

## Context

Vedi proposal.md per la motivazione. Situazione di partenza:

- `src/shared/` (circa 4.000 righe) e metà di `src/web/` non sanno nulla dell'interfaccia. Usano lit-html 27 file, circa 2.700 righe.
- Lo stato sta in fabbriche senza interfaccia (`createStore`, `createConversation`, `createAdvisorSettings`, `createToasts`…), che avvisano a ogni cambiamento con `subscribe` o `onChange`. Oggi l'avviso ridisegna tutto.
- `store.update(plan, change)` modifica il piano sul posto. Conversazione, annullamenti ed elenchi riconoscono piani e voci dall'identità dell'oggetto. React invece confronta gli oggetti per decidere che cosa aggiornare: un piano modificato sul posto gli sembra invariato, e serve un segnale esplicito.

Verificato il 27 dicembre 2026 con un prototipo nel Chrome del computer:

| Prova | Esito |
|---|---|
| `HashRouter` in `react-router` 8.5.5 | Presente; `react-router-dom` è fermo alla versione 7 |
| CSP attuale (`default-src 'self'`) | Nessuna violazione con la build di React |
| Configurazione TypeScript del progetto, con `jsx: react-jsx` | Nessun errore |
| Campo `type="number"` controllato, tasti `1,5` `-3` `10.0` `0.50` `1e3` | Testo digitato conservato, valore finale giusto |
| Lo `store.ts` attuale, non modificato, ascoltato da React: 288 campi in una pagina, conti e regole ricalcolati a ogni tasto | Mediana 12 ms a tasto, 95º percentile 17; con CPU rallentata di 4 volte, 46 e 64 ms |
| Eliminazione di una voce sopra una chiusa | La voce giusta resta chiusa |

Peso compresso: React e React DOM 67 kB, con React Router 81.

## Goals / Non-Goals

**Goals:**

- Stesse classi, `id`, etichette e testi: foglio di stile e test nel browser restano il contratto.
- App funzionante e test verdi alla fine della conversione.
- Codice iniziale entro 175 kB compressi.

**Non-Goals:**

- Riprogettare i componenti o la grafica mentre si convertono.
- Riscrivere salvataggio, archivio, calcoli o fornitori di IA.

## Decisions

### Librerie

| Libreria | Serve a | Perché |
|---|---|---|
| `react`, `react-dom` 19 | Interfaccia | Richiesta |
| `react-router` 8 | Indirizzi, con `HashRouter` | Richiesta. L'ancora non arriva al server, quindi funziona su qualunque spazio web e in sottocartella. Si importa da `react-router` |
| `@vitejs/plugin-react` 6 | Sviluppo | Aggiornamento immediato; nessun effetto sull'app pubblicata |

Biome controlla già le regole degli hook, attivando il suo dominio `react`: ESLint non serve.

**Librerie valutate e scartate:**

| Libreria | Perché no |
|---|---|
| `react-hook-form` | Terrebbe una seconda copia dei valori. Qui ogni tasto aggiorna il piano e i conti, e non c'è un invio finale |
| TanStack Query | Non c'è un server da cui leggere dati |
| Recharts | Porta con sé Redux e altre dipendenze per sostituire un solo grafico di 113 righe, già accessibile da tastiera |
| Tailwind, librerie di componenti | La grafica non cambia; finestre e menu usano `<dialog>` e `popover` del browser |
| Zustand e Immer | Era la prima proposta. Richiedevano piani immutabili, id per ogni voce e la riscrittura di store, proposte e annullamenti, già provati. Il vantaggio, aggiornare solo i componenti interessati, non serve alle velocità misurate |
| Redux Toolkit | Come sopra, con più struttura |
| Testing Library | I test nel browser provano già l'interfaccia vera; lo stato si prova senza componenti |
| React Compiler | Incompatibile con piani modificati sul posto: salterebbe aggiornamenti necessari |
| Design system aziendale | Cambierebbe la grafica e legherebbe un repository personale a un pacchetto interno. Se l'app diventasse un prodotto Intesys, meriterebbe un change a parte |

### Stato

**Si riusano le fabbriche attuali, con un contesto.** Vivono fuori da React, create una volta in `main.tsx`: salvataggi e risposte in arrivo non dipendono da ciò che è a schermo, e i test unitari restano come sono.

**Un contatore di versione segnala i cambiamenti.** La funzione `redraw`, che oggi ridisegna la pagina, aumenta il contatore. Un solo componente in cima, `AppProvider`, lo ascolta con `useSyncExternalStore` e a ogni versione mette nel contesto un nuovo oggetto che contiene le stesse fabbriche. Chi usa `useApp()` si aggiorna. Il comportamento è quello di oggi: ogni cambiamento aggiorna la pagina intera.

Alternativa scartata: tenere i piani in `useState` o `useReducer`. Lo stato vivrebbe dentro i componenti, mentre salvataggio e conversazione devono leggerlo e cambiarlo da fuori, e servirebbero comunque piani immutabili.

**Regola che ne segue**: piani e voci si modificano sul posto, quindi non si usano `React.memo`, `useMemo` o `useEffect` che dipendono da un piano o da una voce. Per React sarebbero sempre uguali. La regola va nel README e in un commento accanto a `useApp`.

**Chiave delle voci negli elenchi**: una `WeakMap` assegna un numero a ogni oggetto voce, come oggi fa `repeat` con l'identità. Nulla si aggiunge ai dati salvati. Resta anche la `WeakMap` delle voci aperte, così Annulla ripristina una voce com'era.

**Stato locale ai componenti** per ciò che riguarda solo loro: mese scelto nel grafico, impostazioni avanzate aperte, progetto da eliminare.

**Se un giorno non bastasse**, per esempio con piani molto più grandi, si potrà passare a piani immutabili dietro lo stesso `useApp()`.

### Indirizzi

| Indirizzo | Pagina |
|---|---|
| `#/` | Dashboard |
| `#/piani/:planId` | Rimanda al primo passo |
| `#/piani/:planId/:step` | Passo del progetto |
| altro | Rimanda alla dashboard |

L'indirizzo decide piano aperto e passo. Un componente legge l'indirizzo e chiama `open` e `goTo` dello store prima che la pagina si disegni, al posto di `changePage`; mai il contrario. Esce il ricordo dell'ultimo piano aperto, che non serve più. Si usa il componente `<HashRouter>`; `createHashRouter` offre caricamento dati e blocco della navigazione, che non servono.

### Errori

Un componente di protezione attorno al passo, uno attorno al consulente e uno attorno all'app. L'ultimo usa solo lo store e `downloadPlans`, non componenti che potrebbero essere la causa dell'errore. Nessuna segnalazione esce dal browser.

### Punti da convertire con attenzione

- **Campi**: controllati dal piano. La direttiva `fieldValue`, che oggi evita di cancellare un numero a metà, non serve più in Chrome, purché a React arrivi un numero e non un testo: altrimenti `3.50` diventa `3.5` mentre si scrive. Se Safari o Firefox si comportano diversamente, il campo tiene il testo digitato finché ha il fuoco.
- **Scorrimento della conversazione**: `followConversation` diventa un `useLayoutEffect`, con la stessa soglia.
- **Fuoco** dopo aver aggiunto una voce o eliminato un progetto: la modifica passa da `flushSync`, che aggiorna la pagina subito, e poi si sposta il fuoco.
- **`StrictMode`** in sviluppo esegue gli effetti due volte: service worker, archivio e ascoltatori globali si avviano una sola volta in `main.tsx`, fuori dai componenti.

## Risks / Trade-offs

- [Il codice iniziale quasi raddoppia] → resta il caricamento separato dell'SDK di Claude; un controllo sulla build ferma il superamento di 175 kB.
- [Qualcuno aggiunge `memo` o `useMemo` su un piano e una parte di pagina non si aggiorna più] → regola scritta accanto a `useApp` e nel README; i test nel browser controllano che conti e punti aperti seguano le modifiche.
- [Ogni tasto aggiorna tutta la pagina] → misurato: ampio margine anche su un computer lento. Si rimisura alla fine sull'app vera.
- [Conversione di molte viste insieme] → il componente provvisorio per le viste lit-html, previsto all'inizio, non è servito: le viste sono state convertite in una volta sola e confrontate con la versione precedente, vedi «Esito».
- [Differenze sottili non viste dai test] → confronto di schermate prima e dopo per ogni passo, su schermo largo e da telefono.
- [Nessuna nuova funzione evidente per chi usa l'app] → è un investimento sulla manutenzione. Se l'app non dovesse crescere, il beneficio non ripagherebbe il lavoro.

## Migration Plan

Su un branch nuovo a partire da `feat/local-first`. I dati salvati e i file scaricati non cambiano, quindi per tornare indietro basta il branch precedente.

## Esito

Misurato il 27 dicembre 2026 con il Chrome del computer, sull'app vera e con l'esempio.

| Che cosa | Prima, lit-html | Dopo, React |
|---|---|---|
| Da un tasto alla pagina aggiornata, piano economico: mediana e 95º percentile | 19,0 e 27,7 ms | 16,0 e 23,3 ms |
| Lo stesso con CPU rallentata di 4 volte | 75,4 e 95,7 ms | 56,9 e 60,5 ms |
| Codice iniziale compresso | 88 kB | 165 kB |

- **Grafica**: dashboard, dieci passi, una voce aperta e il consulente in ogni suo stato, a 1300 e 390 pixel. I testi sono identici carattere per carattere e le 36 schermate pixel per pixel. In alcune ripetizioni, a parità di build, due schermate da telefono del consulente variano in poche decine di pixel di 1 livello su 255: è un'oscillazione del browser. Lo è anche il PDF di stampa.
- **Avvisi di React** in sviluppo, con `StrictMode`: nessuno.
- **Non provato**: Safari e Firefox.
