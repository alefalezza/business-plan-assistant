# Tasks

## 1. Contratto comune

- [ ] 1.1 Definire `AdvisorProvider` e far usare a `conversation.ts` il fornitore attivo; verificare che i test esistenti della conversazione passino con un fornitore finto
- [ ] 1.2 Spostare istruzioni e strumento da `src/server/advisor` a `src/web/advisor`; verificare con controllo dei tipi e test che il testo delle istruzioni non cambi

## 2. Claude dal browser

- [ ] 2.1 Creare il fornitore Claude con import dinamico dell'SDK; verificare che i due test del consulente in `server.test.ts` passino sul nuovo codice e che l'SDK stia in un file separato della build
- [ ] 2.2 Aggiungere la verifica della chiave senza dati del piano; verificare con test su chiave valida, rifiutata e rete assente
- [ ] 2.3 Togliere `/api/advisor` e le variabili d'ambiente, e aggiornare la CSP in `http.ts`; verificare con un test e2e che simula `api.anthropic.com` e uno che tenta una destinazione estranea

## 3. Impostazioni e riservatezza

- [ ] 3.1 Creare la scelta del fornitore nel pannello, spento all'inizio; verificare con un test e2e della prima apertura
- [ ] 3.2 Conservare la chiave nella sessione o, a richiesta, sul dispositivo, con cancellazione; verificare con test e2e su nuova scheda, chiave ricordata e chiave cancellata
- [ ] 3.3 Aggiungere il consenso per destinatario; verificare con test su conferma, rinuncia e cambio di fornitore
- [ ] 3.4 Mostrare destinatario e modello accanto alla domanda; verificare i testi nei test e2e
- [ ] 3.5 Verificare con un test che la chiave non compaia nei file scaricati e nei messaggi d'errore

## 4. Programma locale

- [ ] 4.1 Creare il fornitore locale con elenco dei modelli, streaming, strumento e interruzione; verificare con un server finto nei test unitari
- [ ] 4.2 Creare il contesto ridotto; verificare che il piano d'esempio stia in 12.000 caratteri a ogni passo
- [ ] 4.3 Aggiungere l'avviso di testo tagliato; verificare con risposte finte che dichiarano pochi token, abbastanza token e nessun dato
- [ ] 4.4 Disattivare la ricerca web dove manca e adattare le azioni che la chiedono; verificare con un test e2e
- [ ] 4.5 Spiegare gli errori di collegamento; verificare con test su programma spento e origine rifiutata
- [ ] 4.6 Provare con Ollama e LM Studio veri, almeno un modello ciascuno, da Chrome, Firefox e Safari; annotare in design.md versioni, esito e qualità delle proposte

## 5. Documentazione e verifica finale

- [ ] 5.1 Riscrivere nel README la parte sul consulente, con chiave dedicata, limite di spesa, contesto e origini dei programmi locali; verificare seguendola da zero
- [ ] 5.2 Eseguire lint, controllo dei tipi, test unitari ed e2e; verificare che passino tutti
