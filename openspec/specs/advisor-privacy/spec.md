# advisor-privacy Specification

## Purpose

Garantisce che la persona sappia chi riceve i dati del piano e che nulla parta senza il suo consenso.

## Requirements

### Requirement: Nessun invio senza una domanda
Il sistema MUST NOT inviare dati del piano a un fornitore se non in risposta a una richiesta della persona al consulente.

#### Scenario: Uso senza consulente
- **WHEN** la persona modifica il piano con il consulente configurato ma senza fargli domande
- **THEN** nessun dato del piano viene inviato

### Requirement: Consenso per destinatario
Il sistema SHALL chiedere conferma prima del primo invio a ogni destinatario, dicendo chi è e quali dati riceve.

#### Scenario: Primo invio a Claude
- **WHEN** la persona fa la prima domanda usando Claude
- **THEN** il sistema dice che piano, risultati e conversazione vanno ad Anthropic, e invia solo dopo la conferma

#### Scenario: Rinuncia
- **WHEN** la persona non conferma
- **THEN** nulla viene inviato e la domanda resta nel campo di testo

#### Scenario: Cambio di destinatario
- **WHEN** la persona passa a un altro fornitore o a un altro indirizzo
- **THEN** il sistema chiede una nuova conferma

### Requirement: Destinatario sempre visibile
Il sistema SHALL mostrare accanto al campo della domanda il fornitore, il modello e dove vengono elaborati i dati.

#### Scenario: Programma locale
- **WHEN** è scelto un programma locale
- **THEN** il testo dice che i dati vanno al programma su questo computer, e che quel programma potrebbe inoltrarli se il modello scelto è remoto

### Requirement: Custodia della chiave
Il sistema SHALL conservare la chiave solo fino alla chiusura della scheda, salvo richiesta esplicita di ricordarla su questo dispositivo, e SHALL permettere di cancellarla.

#### Scenario: Impostazione iniziale
- **WHEN** la persona inserisce la chiave senza chiedere di ricordarla, chiude la scheda e riapre l'app
- **THEN** la chiave non è più presente

#### Scenario: Cancellazione
- **WHEN** la persona cancella una chiave ricordata
- **THEN** la chiave non è più presente nell'archivio del browser

### Requirement: Chiave separata dai piani
Il sistema MUST NOT scrivere la chiave nei piani, nei file scaricati o nei messaggi d'errore, e MUST inviarla solo ad Anthropic.

#### Scenario: File scaricato
- **WHEN** la persona scarica tutti i progetti con una chiave configurata
- **THEN** il file non contiene la chiave

### Requirement: Destinazioni limitate
Il sistema SHALL impedire alla pagina di collegarsi a destinazioni diverse dalla propria origine, da Anthropic e da questo computer.

#### Scenario: Destinazione estranea
- **WHEN** codice nella pagina tenta di inviare dati a un altro indirizzo
- **THEN** il browser blocca la richiesta
