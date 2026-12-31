# Spec Delta

## MODIFIED Requirements

### Requirement: Destinatario sempre visibile
Il sistema SHALL mostrare accanto al campo della domanda il fornitore, il modello e dove vengono elaborati i dati.

#### Scenario: Programma locale
- **WHEN** è scelto un programma locale
- **THEN** il testo dice che i dati vanno al programma su questo computer, e che quel programma potrebbe inoltrarli se il modello scelto è remoto

#### Scenario: OpenRouter
- **WHEN** è scelto OpenRouter
- **THEN** il testo dice che i dati passano da OpenRouter e arrivano a chi gestisce il modello scelto

### Requirement: Custodia della chiave
Il sistema SHALL conservare la chiave solo fino alla chiusura della scheda, salvo richiesta esplicita di ricordarla su questo dispositivo, e SHALL permettere di cancellarla. Il sistema MUST NOT offrire di ricordare la chiave di OpenRouter.

#### Scenario: Impostazione iniziale
- **WHEN** la persona inserisce la chiave senza chiedere di ricordarla, chiude la scheda e riapre l'app
- **THEN** la chiave non è più presente

#### Scenario: Cancellazione
- **WHEN** la persona cancella una chiave ricordata
- **THEN** la chiave non è più presente nell'archivio del browser

#### Scenario: OpenRouter
- **WHEN** la persona collega OpenRouter, con l'accesso o con una chiave
- **THEN** la chiave dura quanto la scheda e l'app consiglia di accedere di nuovo la volta successiva

#### Scenario: Chiave di una versione precedente
- **WHEN** si apre l'app in un browser che ricorda la chiave salvata dalla versione precedente
- **THEN** quella chiave viene cancellata dall'archivio del browser

### Requirement: Chiave separata dai piani
Il sistema MUST NOT scrivere la chiave nei piani, nei file scaricati o nei messaggi d'errore, e MUST inviarla solo al fornitore per cui è stata inserita.

#### Scenario: File scaricato
- **WHEN** la persona scarica tutti i progetti con una chiave configurata
- **THEN** il file non contiene la chiave

#### Scenario: Cambio di fornitore
- **WHEN** la persona passa a un altro fornitore
- **THEN** la chiave del precedente viene cancellata e non compare in nessuna richiesta al nuovo

### Requirement: Destinazioni limitate
Il sistema SHALL impedire alla pagina di collegarsi a destinazioni diverse dalla propria origine, dai fornitori elencati nella scelta e da questo computer.

#### Scenario: Destinazione estranea
- **WHEN** codice nella pagina tenta di inviare dati a un altro indirizzo
- **THEN** il browser blocca la richiesta
