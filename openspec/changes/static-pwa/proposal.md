# Proposal

## Why

Con i piani e il consulente nel browser, il server serve soltanto a consegnare file. Toglierlo elimina Docker, manutenzione e superficie d'attacco. Rendere l'app installabile permette di usarla anche senza rete.

Dipende da `local-first-storage` e `browser-advisor`.

## What Changes

- L'app diventa un insieme di file statici, pubblicabile su qualunque spazio web HTTPS, anche in una sottocartella.
- L'app si installa come PWA e, dopo la prima visita, funziona senza rete.
- Gli aggiornamenti si applicano quando la persona li accetta, senza perdere modifiche.
- La protezione della pagina (CSP) passa dagli header del server alla pagina stessa.
- **BREAKING**: spariscono server Node.js, Docker, database SQLite. Non è previsto un passaggio dei dati: l'app non è ancora in uso.
- L'indirizzo di pubblicazione si imposta con la variabile d'ambiente `PUBLIC_URL`, letta dalla build. Se manca, i file funzionano a qualunque indirizzo.

Fuori da questo change: la pubblicazione effettiva, notifiche, sincronizzazione, apertura dei file `.json` con un doppio clic.

## Capabilities

### New Capabilities

- `static-delivery`: consegna dell'app come file statici e limiti di rete della pagina.
- `offline-app`: installazione, uso senza rete e aggiornamenti.

### Modified Capabilities

Nessuna.

## Impact

- Eliminati `src/server/`, `Dockerfile`, `compose.yaml`, `.dockerignore`, `test/unit/server.test.ts`
- `vite.config.ts`, `src/web/index.html`, `src/web/main.ts`, `test/e2e/app.ts`, `package.json`, README
- Nuovi `build/`, `src/web/serviceWorker.js`, `src/web/updates.ts`; `.env.example` contiene solo `PUBLIC_URL`
- Nessuna nuova dipendenza
