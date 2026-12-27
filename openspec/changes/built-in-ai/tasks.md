# Tasks

## 1. Condizione di partenza

- [ ] 1.1 Verificare la disponibilità dell'italiano su un computer che rispetta i requisiti e annotare in design.md versione di Chrome ed esito; se la risposta è `unavailable`, fermarsi qui
- [ ] 1.2 Provare dieci domande reali sul piano d'esempio e annotare gli esiti; proseguire solo se almeno sette risposte sono pertinenti, in buon italiano e senza dati inventati

## 2. Fornitore

- [ ] 2.1 Creare il fornitore con testo progressivo, proposte vincolate allo schema e interruzione; verificare con un `LanguageModel` finto nei test unitari
- [ ] 2.2 Aggiungere la misura dello spazio e la riduzione del piano; verificare con test su piano piccolo, piano grande e domanda troppo lunga

## 3. Interfaccia

- [ ] 3.1 Aggiungere la scelta, visibile secondo la disponibilità; verificare con test e2e su API assente, italiano assente e modello pronto
- [ ] 3.2 Aggiungere conferma, avanzamento ed errore dello scaricamento; verificare con un test e2e
- [ ] 3.3 Aggiornare il README con requisiti e limiti; verificare con le fonti ufficiali del momento

## 4. Verifica finale

- [ ] 4.1 Eseguire lint, controllo dei tipi, test unitari ed e2e; verificare che passino tutti
- [ ] 4.2 Provare l'app con il modello vero e rete spenta; verificare che risposta e proposte arrivino
