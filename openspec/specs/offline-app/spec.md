# offline-app Specification

## Purpose

Permette di installare l'app e di lavorare sui piani senza rete, con aggiornamenti che non interrompono il lavoro.

## Requirements

### Requirement: Uso senza rete
Il sistema SHALL funzionare senza rete dopo la prima visita completata, tranne il consulente quando il fornitore scelto richiede la rete.

#### Scenario: Riapertura senza rete
- **WHEN** la persona ha già aperto l'app una volta e la riapre senza rete
- **THEN** la dashboard mostra i progetti, che si possono modificare, calcolare, scaricare e caricare

#### Scenario: Domanda a Claude senza rete
- **WHEN** la persona fa una domanda a Claude senza rete
- **THEN** il sistema dice che manca la connessione e la domanda resta nel campo di testo

### Requirement: Installazione
L'app SHALL essere installabile dove il browser lo permette, con nome, icona e finestra propri.

#### Scenario: Installazione da Chrome
- **WHEN** la persona installa l'app da Chrome
- **THEN** l'app si apre in una finestra propria con gli stessi progetti

### Requirement: Aggiornamento con consenso
Il sistema SHALL avvisare quando è pronta una nuova versione e MUST NOT ricaricare la pagina senza una scelta della persona.

#### Scenario: Nuova versione
- **WHEN** è disponibile una nuova versione mentre la persona scrive
- **THEN** compare un avviso con la possibilità di aggiornare, e la persona può continuare

#### Scenario: Modifiche in sospeso
- **WHEN** la persona accetta l'aggiornamento con modifiche non ancora salvate
- **THEN** il sistema le salva prima di ricaricare, e non ricarica se il salvataggio fallisce

### Requirement: Dati esclusi dalla copia offline
La copia dei file per l'uso senza rete MUST NOT contenere piani, chiavi, domande o risposte del consulente.

#### Scenario: Dopo una conversazione
- **WHEN** la persona ha usato il consulente e si ispeziona la copia offline
- **THEN** contiene solo i file dell'app
