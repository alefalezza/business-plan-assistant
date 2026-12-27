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

- Scegliere o configurare lo spazio web: è una decisione aperta e non cambia il codice.

## Decisions

**`vite-plugin-pwa` in modalità `prompt`.** La versione 2 dichiara il supporto a Vite 8, genera l'elenco dei file e il manifest, e lascia alla persona la scelta di aggiornare. Un service worker scritto a mano toglierebbe una dipendenza di sviluppo, ma dovremmo mantenere noi elenco dei file, pulizia e aggiornamento. Solo copia preventiva dei file della build: nessuna regola per altre richieste, così le risposte del consulente non finiscono in cache.

**Percorsi relativi** (`base: './'`) e manifest con `start_url` e `scope` relativi. La navigazione usa già l'ancora, quindi non servono regole di riscrittura.

**CSP in un elemento `meta`**, aggiunta solo nella build perché lo sviluppo con Vite usa connessioni proprie. Stesse regole di oggi più quelle di `browser-advisor`. `frame-ancestors` non funziona in un `meta`: se lo spazio web lo permette, si aggiunge come header; il README dà l'esempio.

**Aggiornamento**: l'avviso resta visibile finché la persona non sceglie. I messaggi attuali spariscono dopo otto secondi, quindi serve una variante permanente. Prima di ricaricare si attende `queue.clear()` e si controlla lo stato. Con più schede aperte il ricaricamento le riguarda tutte: ognuna salva prima le proprie modifiche.

**Test**: `test/e2e/app.ts` usa un piccolo server di soli file, che resta nella cartella dei test. Per l'uso senza rete si spegne quel server, prova più severa della simulazione del browser.

**Uso sul proprio computer**: `npm run build` e `npm run preview`. Docker non serve più; chi lo vuole può servire `dist` con qualunque immagine di server web.

## Risks / Trade-offs

- [Chi aggiorna senza aver scaricato i piani non li vede più] → il database resta nel volume Docker; il README spiega come riaprire la versione precedente, marcata con un tag git.
- [Chi pubblica l'app può cambiarne il codice e leggere i piani] → vale per ogni app web. Si riduce scegliendo uno spazio web controllato da noi.
- [Una versione difettosa resta nella copia offline] → l'app controlla gli aggiornamenti a ogni apertura; il README spiega come svuotarla senza perdere i piani.
- [Una pagina altrui può incorporare l'app, senza l'header `frame-ancestors`] → l'app non parte se si trova dentro un'altra pagina.

## Migration Plan

1. Marcare con un tag l'ultima versione con il server.
2. La persona apre quella versione, controlla i progetti e scarica tutto.
3. Si pubblica la versione statica; la persona carica il file al nuovo indirizzo.
4. Per tornare indietro: tag precedente e volume Docker, mai cancellato da noi.
