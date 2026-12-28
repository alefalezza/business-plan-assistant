# Proposal

## Why

L'interfaccia tiene lo stato di menu, elenchi e grafico in variabili sparse nei moduli, e collega da sé indirizzi, fuoco e finestre. Con React ogni parte ha il proprio stato, e chi arriva sul progetto trova strumenti diffusi. Il momento è adatto: l'app non è ancora in uso e 38 test nel browser ne descrivono il comportamento.

Parte da `browser-advisor` e `static-pwa`, archiviati il 27 dicembre 2026.

## What Changes

- L'interfaccia passa da lit-html a React. Aspetto, testi e funzioni restano uguali.
- Ogni progetto e ogni passo ha un indirizzo proprio, gestito da React Router con `HashRouter`. Due schede possono tenere aperti progetti diversi anche dopo una ricarica: oggi si riaprono entrambe sull'ultimo progetto usato.
- Se una parte dell'interfaccia si rompe, la persona vede un messaggio e può scaricare i propri progetti. Senza questa protezione React mostrerebbe una pagina bianca.
- La gestione dello stato resta quella attuale: React la ascolta, senza librerie aggiuntive.
- **BREAKING**: cambiano gli indirizzi interni, per esempio da `#risks` a `#/piani/<id>/risks`. Quelli vecchi portano alla dashboard.

Fuori da questo change: nuova grafica, nuove funzioni, traduzioni, rendering lato server.

## Capabilities

### New Capabilities

- `app-navigation`: indirizzi di progetti e passi, cronologia e ricarica.
- `error-recovery`: comportamento quando l'interfaccia incontra un errore imprevisto.

### Modified Capabilities

Nessuna: `plan-storage` e `plan-files` restano valide così come sono.

## Impact

- Riscritti i 27 file che usano lit-html, circa 2.700 righe: `src/web/views/`, `src/web/components/`, i pannelli del consulente e `main.ts`
- Ritocchi a `state/store.ts` e `planImport.ts`, per i nuovi indirizzi
- Invariati `src/shared/`, conversazione e fornitori di IA, salvataggio, archivio, foglio di stile, service worker e CSP
- Nuove dipendenze: `react`, `react-dom`, `react-router`; di sviluppo `@vitejs/plugin-react`, `@types/react`, `@types/react-dom`. Esce `lit-html`
- Il codice iniziale passa da circa 89 a circa 165 kB compressi, scaricati una volta e poi conservati per l'uso senza rete
