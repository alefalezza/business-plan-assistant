# Tasks

## 1. File statici

- [ ] 1.1 Rendere relativi i percorsi e verificare con un test e2e che l'app funzioni in una sottocartella
- [ ] 1.2 Aggiungere la CSP alla pagina nella build; verificare con un test e2e, su un server senza header, che una destinazione estranea sia bloccata e che la console non segnali violazioni nell'uso normale
- [ ] 1.3 Impedire l'avvio dentro un'altra pagina; verificare con un test e2e che la incorpora
- [ ] 1.4 Passare i test e2e a un server di soli file in `test/e2e`; verificare che passino tutti senza importare `src/server`

## 2. Installazione e uso senza rete

- [ ] 2.1 Creare le icone PNG da 192 e 512 pixel e quella adattabile a partire da `icon.svg`; verificare che Chrome non segnali problemi nel manifest
- [ ] 2.2 Aggiungere `vite-plugin-pwa` con manifest in italiano e sola copia dei file della build; verificare con un test e2e che, a server spento, si possa modificare e ritrovare un piano
- [ ] 2.3 Verificare con un test e2e che dopo una conversazione la copia offline contenga solo file dell'app
- [ ] 2.4 Verificare con un test e2e che senza rete una domanda a Claude spieghi il problema e torni nel campo di testo

## 3. Aggiornamenti

- [ ] 3.1 Aggiungere l'avviso permanente di nuova versione; verificare con un test e2e che serve due build diverse
- [ ] 3.2 Salvare prima di ricaricare e fermarsi se fallisce; verificare con test su salvataggio riuscito, fallito e due schede

## 4. Rimozione del server

- [ ] 4.1 Marcare con un tag git l'ultima versione con il server, dopo la conferma della persona
- [ ] 4.2 Eliminare server, Docker, copia dal server e relativi test; verificare che lint, controllo dei tipi, test e build passino e che nessun riferimento a `/api/` resti in `src`
- [ ] 4.3 Aggiornare la CI; verificare che i due lavori passino

## 5. Documentazione e verifica finale

- [ ] 5.1 Riscrivere nel README avvio, dati, pubblicazione, passaggio dalla versione Docker e ritorno; verificare seguendo il passaggio con un piano di prova
- [ ] 5.2 Installare l'app da Chrome ed Edge, e su un telefono Android e uno iOS se disponibili; annotare in design.md esito e durata dei dati su iOS
