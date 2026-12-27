# Spec Delta

## Purpose

Permette di usare il modello integrato nel browser come consulente, senza chiavi e senza inviare dati in rete, quando il dispositivo e la lingua lo consentono.

## ADDED Requirements

### Requirement: Disponibilità verificata
Il sistema SHALL offrire il modello integrato solo se il browser dichiara di poterlo usare con testo italiano in ingresso e in uscita.

#### Scenario: Italiano non supportato
- **WHEN** il browser ha un modello integrato ma non per l'italiano
- **THEN** la scelta non è selezionabile e il sistema spiega il motivo

#### Scenario: Browser senza modello
- **WHEN** il browser non offre un modello integrato
- **THEN** la scelta non compare e gli altri fornitori funzionano

### Requirement: Scaricamento a richiesta
Il sistema MUST NOT avviare lo scaricamento del modello senza una richiesta della persona, e SHALL mostrarne l'avanzamento.

#### Scenario: Modello da scaricare
- **WHEN** la persona sceglie il modello integrato e questo non è ancora presente
- **THEN** il sistema avvisa che occupa diversi gigabyte e lo scarica solo dopo la conferma

#### Scenario: Scaricamento fallito
- **WHEN** lo scaricamento si interrompe
- **THEN** il sistema lo dice e la persona può riprovare o scegliere un altro fornitore

### Requirement: Piano adattato allo spazio disponibile
Il sistema SHALL misurare lo spazio del modello prima di inviare e SHALL ridurre i dati del piano finché ci stanno, dicendo quali parti ha escluso.

#### Scenario: Piano troppo grande
- **WHEN** il piano supera lo spazio disponibile
- **THEN** il sistema dà precedenza al passo aperto e indica accanto alla risposta le parti non lette

#### Scenario: Domanda troppo lunga
- **WHEN** la domanda non ci sta nemmeno senza il piano
- **THEN** il sistema chiede di accorciarla e non la perde

### Requirement: Elaborazione sul dispositivo dichiarata
Il sistema SHALL dire che il modello è fornito dal browser e che l'app non invia i dati in rete.

#### Scenario: Destinatario mostrato
- **WHEN** è attivo il modello integrato
- **THEN** accanto alla domanda si legge che risponde il modello del browser, segnalato come sperimentale
