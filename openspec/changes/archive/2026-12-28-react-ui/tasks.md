# Tasks

## 1. Preparazione

- [x] 1.1 Salvare fuori dal repository le schermate di dashboard, dieci passi e consulente, a 1300 e 390 pixel; verificare che siano tutte presenti
- [x] 1.2 Aggiungere le dipendenze, il plugin di Vite, `jsx` in `tsconfig.json` e il dominio `react` di Biome; verificare che lint, tipi, build e tutti i test passino senza altre modifiche

## 2. Struttura React e indirizzi

- [x] 2.1 Creare `AppProvider` e `useApp` sulle fabbriche attuali, con il contatore di versione; verificare con un test nel browser che conti e punti aperti seguano la modifica di un campo, e che i test unitari passino senza modifiche
- [x] 2.2 Avviare React in `main.tsx` con contesto e `HashRouter`; verificare che i test nel browser passino (il componente provvisorio per le viste lit-html non è servito: conversione in una volta sola, vedi design)
- [x] 2.3 Far decidere all'indirizzo piano aperto e passo; verificare con test nel browser per ogni scenario di `app-navigation`
- [x] 2.4 Aggiungere le protezioni dagli errori; verificare con test nel browser che provocano un errore in un passo, nel consulente e nell'intera app, per ogni scenario di `error-recovery`

## 3. Conversione delle viste

- [x] 3.1 Convertire campi ed elenchi di voci; verificare con i test nel browser, uno che digita `1,5`, `-3` e `10.0` in un campo numerico e uno che elimina una voce e annulla, controllando quali restano aperte
- [x] 3.2 Convertire testata, navigazione, avvisi, dashboard e finestre di dialogo; verificare con i test su progetti, file e archivio
- [x] 3.3 Convertire i passi da Idea a Rischi e i pannelli per chi parte con poco; verificare con i test nel browser e il confronto delle schermate
- [x] 3.4 Convertire piano economico, scenari e grafico; verificare grafico da tastiera e da puntatore, e il confronto delle schermate
- [x] 3.5 Convertire decisioni, validazione, riepilogo e stampa; verificare con il confronto delle schermate e un PDF di stampa
- [x] 3.6 Convertire il pannello del consulente; verificare con i test del consulente e uno sullo scorrimento durante una risposta

## 4. Chiusura

- [x] 4.1 Eliminare `lit-html`; verificare che `src` non contenga riferimenti
- [x] 4.2 Aggiungere il controllo del peso iniziale, 175 kB compressi; verificare che fermi una build più pesante
- [x] 4.3 Misurare in Chrome il tempo tra un tasto e l'aggiornamento della pagina nel piano economico, prima e dopo; annotarlo in design.md e correggere se è peggiorato
- [x] 4.4 Aggiornare nel README struttura, comandi, modifiche frequenti e regola su `memo`; verificare che i percorsi citati esistano
- [x] 4.5 Eseguire lint, tipi, test unitari e nel browser, uso senza rete e aggiornamento compresi; verificare che nei test già presenti siano cambiati solo indirizzi e preparazione
