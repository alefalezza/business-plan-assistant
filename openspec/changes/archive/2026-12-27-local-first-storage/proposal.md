# Proposal

## Why

Oggi i piani stanno in un file SQLite dietro un server Node.js: per usare l'app serve Docker, e il documento non è davvero in mano alla persona. Un piano è già un documento JSON, quindi può vivere nel browser e viaggiare come file, senza passare da alcun server.

È il primo di quattro change (`local-first-storage`, `browser-advisor`, `static-pwa`, `built-in-ai`) che portano l'app a funzionare solo nel browser.

## What Changes

- I piani si salvano nell'archivio del browser (IndexedDB) e non più sul server.
- I file scaricati hanno un formato dichiarato e numerato.
- Dalla dashboard si caricano file e si scaricano tutti i progetti in un solo file. Oggi si può solo dal riepilogo di un piano già aperto.
- Caricando un piano già presente si sceglie se sostituirlo o tenere entrambi. Oggi nasce sempre un doppione.
- Quando si scarica un piano si può escludere la conversazione con il consulente.
- L'app chiede al browser di non cancellare i dati e dice quando è stata scaricata l'ultima copia di ogni progetto.
- **BREAKING**: spariscono le rotte `/api/plans` e il database SQLite. L'app non è ancora in uso: i piani sul server e i file scaricati prima non si recuperano.

Fuori da questo change: consulente IA, eliminazione del server, uso offline, cifratura dei file, salvataggio continuo su un file del disco, sincronizzazione tra dispositivi.

## Capabilities

### New Capabilities

- `plan-storage`: salvataggio automatico dei piani nel browser, conflitti tra schede, protezione dalla perdita di dati.
- `plan-files`: formato, scaricamento e caricamento dei file dei piani.

### Modified Capabilities

Nessuna: il progetto non ha ancora spec.

## Impact

- `src/web/saving/api.ts`, `src/web/main.ts`, `src/web/importExport.ts`, `src/web/views/{dashboard,summary,page}.ts`
- `src/server/app.ts`, `src/server/planStore.ts`, `Dockerfile`, `compose.yaml`: via l'archivio
- Test: `test/unit/saving.test.ts`, `test/unit/server.test.ts`, `test/e2e/plan.spec.ts`
- Nuova dipendenza di sviluppo: `fake-indexeddb`
