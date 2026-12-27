# Tasks

## 1. File statici

- [x] 1.1 Rendere relativi i percorsi e verificare con un test e2e che l'app funzioni in una sottocartella
- [x] 1.2 Aggiungere la CSP alla pagina nella build; verificare con un test e2e, su un server senza header, che una destinazione estranea sia bloccata e che la console non segnali violazioni nell'uso normale
- [x] 1.3 Impedire l'avvio dentro un'altra pagina; verificare con un test e2e che la incorpora
- [x] 1.4 Passare i test e2e a un server di soli file in `test/support`; verificare che passino tutti senza importare `src/server`
- [x] 1.5 Leggere `PUBLIC_URL` nella build; verificare con test su indirizzo assente, valido e non valido, e con una build in sottocartella

## 2. Installazione e uso senza rete

- [x] 2.1 Creare le icone PNG da 192 e 512 pixel e quella adattabile a partire da `icon.svg`; verificare che Chrome non segnali problemi nel manifest
- [x] 2.2 Aggiungere manifest in italiano e service worker che copia i soli file della build; verificare con un test e2e che, a server spento, si possa modificare e ritrovare un piano
- [x] 2.3 Verificare con un test e2e che dopo una conversazione la copia offline contenga solo file dell'app
- [x] 2.4 Verificare con un test e2e che senza rete una domanda a Claude spieghi il problema e torni nel campo di testo

## 3. Aggiornamenti

- [x] 3.1 Aggiungere l'avviso permanente di nuova versione; verificare con un test e2e che serve due build diverse
- [x] 3.2 Salvare prima di ricaricare e fermarsi se fallisce; verificare con test su salvataggio riuscito, fallito e due schede

## 4. Rimozione del server

- [x] 4.1 Eliminare server, Docker e relativi test; verificare che lint, controllo dei tipi, test e build passino e che nessun riferimento a `/api/` resti in `src`
- [x] 4.2 Controllare che la CI resti valida; verificare in locale gli stessi comandi

## 5. Documentazione e verifica finale

- [x] 5.1 Riscrivere nel README avvio, dati e pubblicazione; verificare eseguendo i comandi
- [ ] 5.2 Installare l'app da Chrome ed Edge, e su un telefono Android e uno iOS se disponibili; annotare in design.md esito e durata dei dati su iOS
