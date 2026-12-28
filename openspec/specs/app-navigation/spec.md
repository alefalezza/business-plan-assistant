# app-navigation Specification

## Purpose

Dà a ogni progetto e a ogni passo un indirizzo proprio, così ricarica, cronologia e più schede si comportano come la persona si aspetta.

## Requirements

### Requirement: Indirizzo per progetto e passo
Il sistema SHALL dare a ogni passo di ogni progetto un indirizzo proprio e SHALL mostrare quel passo quando l'indirizzo viene aperto nello stesso browser.

#### Scenario: Ricarica
- **WHEN** la persona ricarica la pagina mentre è nel passo Rischi di un progetto
- **THEN** ritrova lo stesso progetto nello stesso passo

#### Scenario: Due schede
- **WHEN** due schede hanno aperti progetti diversi e vengono ricaricate
- **THEN** ognuna mostra ancora il proprio progetto

#### Scenario: Progetto senza passo
- **WHEN** l'indirizzo indica un progetto ma nessun passo, o un passo che non esiste
- **THEN** si apre il primo passo di quel progetto

### Requirement: Pagina iniziale
Il sistema SHALL mostrare la dashboard quando l'indirizzo non indica un progetto.

#### Scenario: Apertura dell'app
- **WHEN** la persona apre l'app dall'indirizzo di base
- **THEN** vede la dashboard

#### Scenario: Progetto inesistente
- **WHEN** l'indirizzo indica un progetto che in questo browser non c'è, per esempio perché eliminato
- **THEN** si apre la dashboard con un messaggio che lo spiega

### Requirement: Cronologia del browser
Il sistema SHALL far funzionare i comandi Indietro e Avanti del browser tra dashboard, progetti e passi, senza perdere modifiche.

#### Scenario: Indietro dopo una modifica
- **WHEN** la persona modifica un campo, passa al passo successivo e torna indietro
- **THEN** ritrova il passo precedente con la modifica

### Requirement: Contenuti fuori dall'indirizzo
Il sistema MUST NOT scrivere nell'indirizzo nomi, testi o importi dei progetti, né la chiave del consulente.

#### Scenario: Indirizzo di un progetto
- **WHEN** la persona apre un progetto
- **THEN** l'indirizzo contiene solo un identificativo casuale e il nome del passo
