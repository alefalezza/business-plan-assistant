# Tasks

## 1. Ambiente di prova

- [x] 1.1 Rendere eseguibili i test nel browser dove Chrome è installato con Flatpak, usando quella installazione; verificare che `npm run test:e2e` passi prima di ogni altra modifica e aggiornare il README
- [x] 1.2 Aggiungere `fake-indexeddb` alle dipendenze di sviluppo e verificare che `npm test` passi

## 2. Archivio nel browser

- [x] 2.1 Creare `src/web/saving/browserPlans.ts` con lettura, salvataggio con confronto di versione ed eliminazione; verificare con test unitari su salvataggio, conflitto, nuovo tentativo identico ed eliminazione
- [x] 2.2 Collegarlo in `main.ts` al posto di `plansApi`; verificare che i test di `saving.test.ts` passino e che un test e2e non registri richieste con dati del piano
- [x] 2.3 Salvare quando la pagina diventa nascosta e contare come rischio i salvataggi in corso; verificare con un test unitario della coda
- [x] 2.4 Gestire l'archivio non disponibile con un avviso permanente; verificare con un test e2e che blocca `indexedDB`
- [x] 2.5 Aggiornare i testi di stato in `dashboard.ts` e `page.ts`, che oggi dicono di controllare che l'app sia avviata; verificare con un test e2e di scrittura fallita
- [x] 2.6 Adattare i test e2e che aspettano risposte HTTP (eliminazione, conflitto 409); verificare che passi il test delle due schede

## 3. File

- [x] 3.1 Definire in `src/shared/schema/planFile.ts` formato, versione e lettura; verificare con test unitari su andata e ritorno, file estraneo e versione futura
- [x] 3.2 Aggiungere alla dashboard caricamento e scaricamento di tutti i progetti; verificare con un test e2e da un browser vuoto
- [x] 3.3 Aggiungere la domanda per i piani già presenti, con date e annullamento; verificare con test e2e sostituzione e doppia copia
- [x] 3.4 Aggiungere la scelta di escludere la conversazione; verificare con un test che il file non la contenga e che il piano la conservi

## 4. Protezione dei dati

- [x] 4.1 Chiedere la conservazione permanente dopo il primo salvataggio e mostrare l'avviso se manca; verificare con un test e2e che sostituisce la risposta del browser
- [x] 4.2 Registrare e mostrare la data dell'ultima copia; verificare che lo scaricamento non cambi `updatedAt` e non crei conflitti con un'altra scheda

## 5. Rimozione dell'archivio sul server

- [x] 5.1 Togliere rotte, archivio SQLite e volume Docker; verificare che `server.test.ts` confermi che `/api/plans` riceve 404
- [x] 5.2 Aggiornare la sezione Dati del README con archivio del browser, copie e limiti; verificare che le istruzioni corrispondano all'app avviata

## 6. Verifica finale

- [x] 6.1 Eseguire lint, controllo dei tipi, test unitari ed e2e; verificare che passino tutti
