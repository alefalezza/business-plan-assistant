# advisor-providers Specification

## Purpose

Permette alla persona di scegliere quale intelligenza artificiale usa il consulente, con lo stesso comportamento verso il piano qualunque sia la scelta.

## Requirements

### Requirement: Scelta del fornitore
Il sistema SHALL permettere di scegliere tra consulente spento, Claude con la propria chiave e programma locale. La scelta iniziale MUST essere spento.

#### Scenario: Prima apertura
- **WHEN** la persona apre il consulente senza averlo configurato
- **THEN** il pannello presenta le scelte e per ognuna dice dove vanno i dati, che cosa serve e se ha un costo

#### Scenario: App senza consulente
- **WHEN** il consulente è spento
- **THEN** tutte le altre funzioni restano disponibili

### Requirement: Verifica della configurazione
Il sistema SHALL verificare il collegamento quando la persona configura un fornitore, senza inviare dati del piano, e SHALL spiegare come rimediare se non riesce.

#### Scenario: Chiave non valida
- **WHEN** la persona inserisce una chiave rifiutata da Anthropic
- **THEN** il sistema dice che la chiave non è valida e il consulente resta da configurare

#### Scenario: Programma locale non raggiungibile
- **WHEN** il programma locale non risponde
- **THEN** il sistema elenca le cause possibili: programma spento, origine dell'app non autorizzata nel programma, permesso negato dal browser

#### Scenario: Scelta del modello locale
- **WHEN** il programma locale risponde
- **THEN** la persona sceglie tra i modelli che il programma dichiara disponibili

### Requirement: Proposte uguali per ogni fornitore
Il sistema SHALL controllare le proposte di qualunque fornitore con le stesse regole e MUST NOT inserirle nel piano senza una scelta della persona.

#### Scenario: Proposta di un modello locale
- **WHEN** un modello locale propone un rischio valido
- **THEN** la proposta compare come scheda da accettare o scartare, come quelle di Claude

#### Scenario: Proposta non valida
- **WHEN** un modello produce una proposta incompleta o con un campo inesistente
- **THEN** la proposta non viene mostrata e il testo della risposta resta visibile

### Requirement: Risposta progressiva e interrompibile
Il sistema SHALL mostrare la risposta man mano che arriva e SHALL permettere di fermarla.

#### Scenario: Interruzione
- **WHEN** la persona ferma una risposta in arrivo
- **THEN** l'elaborazione verso il fornitore si interrompe e il testo già ricevuto resta nella conversazione

### Requirement: Piano non letto per intero
Il sistema SHALL avvisare quando risulta che il modello locale ha ricevuto meno testo di quello inviato.

#### Scenario: Contesto troppo piccolo
- **WHEN** il programma locale dichiara di aver letto molto meno testo di quanto inviato
- **THEN** la risposta è accompagnata da un avviso che spiega come aumentare il contesto del modello

### Requirement: Ricerca web dichiarata
Il sistema SHALL offrire la ricerca web solo con i fornitori che la supportano.

#### Scenario: Programma locale
- **WHEN** il fornitore scelto è un programma locale
- **THEN** la ricerca web non è selezionabile, e le azioni che la richiedono dicono che servono fonti da controllare a mano
