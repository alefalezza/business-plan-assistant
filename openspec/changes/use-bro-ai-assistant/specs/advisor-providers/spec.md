# Spec Delta

## MODIFIED Requirements

### Requirement: Scelta del fornitore
Il sistema SHALL permettere di scegliere tra consulente spento, OpenRouter, OpenAI, Claude, Mistral, Gemini e programma locale. La scelta iniziale MUST essere spento.

#### Scenario: Prima apertura
- **WHEN** la persona apre il consulente senza averlo configurato
- **THEN** il pannello presenta le scelte e per ognuna dice dove vanno i dati, che cosa serve e se ha un costo

#### Scenario: App senza consulente
- **WHEN** il consulente è spento
- **THEN** tutte le altre funzioni restano disponibili

#### Scenario: Abbonamento a una chat
- **WHEN** la persona sceglie un fornitore che ha anche un abbonamento separato, come ChatGPT o Claude
- **THEN** il sistema dice che la chiave si paga a consumo e che l'abbonamento non la comprende

### Requirement: Verifica della configurazione
Il sistema SHALL verificare il collegamento quando la persona configura un fornitore, senza inviare dati del piano, e SHALL spiegare come rimediare se non riesce.

#### Scenario: Chiave non valida
- **WHEN** la persona inserisce una chiave rifiutata dal fornitore
- **THEN** il sistema dice quale fornitore l'ha rifiutata e il consulente resta da configurare

#### Scenario: Programma locale non raggiungibile
- **WHEN** il programma locale non risponde
- **THEN** il sistema elenca le cause possibili: programma spento, origine dell'app non autorizzata nel programma, permesso negato dal browser

#### Scenario: Scelta del modello locale
- **WHEN** il programma locale risponde
- **THEN** la persona sceglie tra i modelli che il programma dichiara disponibili

#### Scenario: Scelta del modello remoto
- **WHEN** un fornitore remoto accetta la chiave
- **THEN** la persona sceglie tra i modelli che la chiave può usare, e il sistema avverte di sceglierne uno capace di usare funzioni; per Claude ne propone pochi, con uno consigliato

### Requirement: Risposta progressiva e interrompibile
Il sistema SHALL mostrare la risposta man mano che arriva e SHALL permettere di fermarla.

#### Scenario: Interruzione
- **WHEN** la persona ferma una risposta in arrivo
- **THEN** l'elaborazione verso il fornitore si interrompe e il testo già ricevuto resta nella conversazione

#### Scenario: Cambio di fornitore
- **WHEN** la persona cambia fornitore e fa un'altra domanda sullo stesso piano
- **THEN** la conversazione continua con i messaggi precedenti, dopo il consenso per il nuovo destinatario

### Requirement: Ricerca web dichiarata
Il sistema SHALL offrire la ricerca web solo con i fornitori che la supportano.

#### Scenario: Programma locale
- **WHEN** il fornitore scelto è un programma locale
- **THEN** la ricerca web non è selezionabile, e le azioni che la richiedono dicono che servono fonti da controllare a mano

#### Scenario: Fornitore remoto senza ricerca
- **WHEN** il fornitore scelto è Mistral, Gemini o OpenRouter
- **THEN** la ricerca web non è selezionabile e il sistema dice con quali fornitori è disponibile

## ADDED Requirements

### Requirement: Accesso con OpenRouter
Il sistema SHALL permettere di collegare OpenRouter accedendo con il proprio account, senza copiare una chiave, e SHALL proporre un limite di spesa e una scadenza che la persona può cambiare.

#### Scenario: Accesso riuscito
- **WHEN** la persona autorizza l'app su OpenRouter
- **THEN** torna al piano da cui era partita, con OpenRouter collegato e la scelta del modello

#### Scenario: Accesso negato
- **WHEN** la persona rifiuta o torna indietro
- **THEN** il consulente resta come prima

#### Scenario: Ritorno non richiesto
- **WHEN** l'app si apre con un codice di accesso che non ha chiesto
- **THEN** il sistema non lo usa e lo dice
