# Design

## Context

Vedi proposal.md per la motivazione. Vincoli trovati nel codice:

- `saveQueue.ts` parla con un `PlanTransport` di tre funzioni (`save`, `remove`, `sendableOnClose`) e riconosce i conflitti da `ConflictError`. Gestisce già attese, nuovi tentativi e scelta della copia.
- `planStore.ts` contiene la regola sulle versioni: chi salva da una versione superata riceve un conflitto, tranne se il contenuto è identico.
- `parsePlan` rende sicuro qualunque dato, ma scarta in silenzio i campi che non conosce. Il documento non ha un numero di versione.
- `importPlan` assegna sempre un `id` nuovo.
- L'app non è ancora in uso: non ci sono piani da conservare né file da rileggere.

## Goals / Non-Goals

**Goals:**

- Cambiare il trasporto senza toccare coda, store e viste più del necessario.
- Rendere possibile una futura modifica del formato senza perdere dati.

**Non-Goals:**

- Dare al salvataggio la garanzia di un file: l'archivio del browser si può sempre cancellare. Il file scaricato è la copia sicura.
- Aggiornare da sola una scheda quando un'altra salva: il conflitto si vede al salvataggio, come oggi.

## Decisions

**IndexedDB, dietro l'interfaccia attuale.** Un nuovo `browserPlans.ts` implementa `PlanTransport` e la lettura iniziale. Lettura della versione, confronto e scrittura stanno in una sola transazione `readwrite`, che IndexedDB mette in fila anche tra schede: la regola di `planStore.ts` resta valida. Alternative scartate: `localStorage`, che ha poco spazio e blocca la pagina; OPFS, che chiederebbe di gestire i blocchi tra schede; una libreria come Dexie, superflua per quattro operazioni.

**Riga dell'archivio**: `{ id, version, formatVersion, plan, copiedAt }`. `copiedAt` è la data dell'ultima copia e sta fuori da `plan`, così scaricare non modifica il piano. Si aggiorna con una scrittura che non cambia `version`, per non creare falsi conflitti.

**Chiusura della pagina.** Una transazione avviata durante la chiusura può non finire. Si salva quindi su `visibilitychange`, quando la pagina diventa nascosta, e con modifiche in attesa o in corso di scrittura il browser chiede conferma. `sendableOnClose` serviva solo al limite delle richieste HTTP e sparisce dal contratto.

**Formato del file**: `{ "format": "business-plan-assistant", "version": 1, "exportedAt": "…", "plans": [ … ] }`, uguale per uno o più piani. La stessa versione accompagna le righe dell'archivio: quando il formato cambierà, un solo punto (`readStoredPlan`) convertirà le precedenti. Oggi non c'è nulla da convertire, perché l'app non è ancora in uso.

**Identità conservata.** Il caricamento mantiene `id`, così il ritorno di un file da un altro computer si riconosce. Si crea un `id` nuovo solo quando si tengono entrambi. Con più piani già presenti si fa una sola domanda, valida per tutti. La sostituzione parte dalla versione nota a questa scheda: se un'altra ha salvato nel frattempo, si vede il solito conflitto. I piani caricati conservano la data di modifica, altrimenti il confronto tra copie direbbe il falso.

**Test.** `fake-indexeddb` per i test unitari di transazioni e conflitti; Playwright per ricarica, due schede e file. Playwright usa il Chrome del computer, anche se installato con Flatpak: uno script lo avvia con il permesso su `/tmp` per quella sola esecuzione, senza cambiare l'installazione.

## Risks / Trade-offs

- [La persona cancella i dati del browser o cambia computer e perde i piani] → richiesta di conservazione permanente, data dell'ultima copia, scaricamento di tutto con un clic.
- [Safari può cancellare i dati di un sito non usato per sette giorni, se è attiva la protezione dal tracciamento] → stesso avviso; l'installazione può aiutare, ma va verificata in `static-pwa`.
- [Chi usa lo stesso profilo del browser legge i piani] → il README lo dice. Una protezione vera richiede la cifratura, che è una decisione aperta.
- [Il file scaricato è in chiaro] → il testo vicino al pulsante lo dice.
