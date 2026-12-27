# Design

## Context

Vedi proposal.md per la motivazione. Vincoli trovati:

- Oggi la CSP arriva dagli header in `http.ts`. Uno spazio web può non permettere header propri.
- `index.html` usa `/icon.svg`, un percorso assoluto che si rompe in una sottocartella. L'unica icona è un SVG.
- I dati del browser appartengono all'origine: cambiare indirizzo dell'app significa ritrovarla vuota.
- Collegarsi a un programma locale da un sito pubblico richiede HTTPS e un permesso del browser (vedi `browser-advisor`).

## Goals / Non-Goals

**Goals:**

- Una cartella `dist` autosufficiente, uguale per qualunque spazio web.

**Non-Goals:**

- Scegliere o configurare lo spazio web.

## Decisions

**Service worker scritto a mano**, circa 40 righe, con elenco dei file e versione aggiunti dalla build (`build/offline.ts`). Conserva solo i file della build e non ha regole per altre richieste, così le risposte del consulente non finiscono in cache. La nuova versione aspetta il consenso della persona. Alternativa scartata dopo averla provata: `vite-plugin-pwa` 2.0.0, che aggiungeva circa 6.400 righe al file delle dipendenze e quattro segnalazioni di sicurezza, moderate e solo di sviluppo, per funzioni che non usiamo.

**`PUBLIC_URL`** contiene l'indirizzo completo di pubblicazione. La build ne ricava la base dei percorsi e il collegamento `canonical`, e si ferma se non è un indirizzo HTTPS (o locale). Senza variabile i percorsi sono relativi (`base: './'`). Manifest e service worker usano sempre percorsi relativi. La navigazione usa già l'ancora, quindi non servono regole di riscrittura.

**CSP in un elemento `meta`**, aggiunta solo nella build perché lo sviluppo con Vite usa connessioni proprie. Stesse regole di oggi più quelle di `browser-advisor`. `frame-ancestors` non funziona in un `meta`: se lo spazio web lo permette, si aggiunge come header; il README dà l'esempio.

**Aggiornamento**: l'avviso resta visibile finché la persona non sceglie. I messaggi attuali spariscono dopo otto secondi, quindi serve una variante permanente. Prima di ricaricare si attende `queue.flush()` e si controlla lo stato. Con più schede aperte il ricaricamento le riguarda tutte: ognuna salva prima le proprie modifiche.

**Test**: `test/e2e/app.ts` usa un piccolo server di soli file, che sta in `test/support`. Per l'uso senza rete si spegne quel server, prova più severa della simulazione del browser.

**Uso sul proprio computer**: `pnpm start`, che prepara i file e avvia l'anteprima di Vite. Docker non serve più; chi lo vuole può servire `dist` con qualunque immagine di server web.

## Risks / Trade-offs

- [Chi pubblica l'app può cambiarne il codice e leggere i piani] → vale per ogni app web. Si riduce scegliendo uno spazio web controllato da noi.
- [Una versione difettosa resta nella copia offline] → l'app controlla gli aggiornamenti a ogni apertura e quando torna in primo piano: basta pubblicare una versione corretta.
- [Una pagina altrui può incorporare l'app, senza l'header `frame-ancestors`] → l'app non parte se si trova dentro un'altra pagina.

## Migration Plan

Nessuna: l'app non è ancora in uso e non serve compatibilità con la versione che aveva il server.

## Prove non eseguite

Change archiviato il 27 dicembre 2026 su richiesta della persona, con l'attività 5.2 aperta. Non risultano prove di installazione da Chrome ed Edge, né su telefoni Android e iOS, e la durata dei dati su iOS non è nota. Nei test Chrome considera l'app installabile.
