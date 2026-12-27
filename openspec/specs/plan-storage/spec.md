# plan-storage Specification

## Purpose

Conserva i piani nel browser della persona, senza inviarli a un server, e riduce il rischio di perderli.

## Requirements

### Requirement: Piani salvati nel browser
Il sistema SHALL salvare ogni piano nell'archivio del browser in uso e MUST NOT inviarne il contenuto in rete per salvarlo o rileggerlo.

#### Scenario: Il piano resta dopo la ricarica
- **WHEN** la persona modifica un piano, attende la conferma di salvataggio e ricarica la pagina
- **THEN** il piano contiene le modifiche

#### Scenario: Nessun invio durante il salvataggio
- **WHEN** la persona crea, modifica ed elimina un piano
- **THEN** nessuna richiesta di rete contiene dati del piano

### Requirement: Salvataggio automatico visibile
Il sistema SHALL salvare le modifiche senza un comando della persona e SHALL mostrare se il salvataggio è in corso, riuscito o fallito.

#### Scenario: Salvataggio riuscito
- **WHEN** la persona smette di scrivere
- **THEN** entro due secondi lo stato indica che il piano è salvato in questo browser

#### Scenario: Salvataggio fallito
- **WHEN** l'archivio rifiuta la scrittura, per esempio perché lo spazio è finito
- **THEN** lo stato indica l'errore, invita a scaricare una copia e il sistema ritenta senza perdere le modifiche in memoria

### Requirement: Chiusura con modifiche in sospeso
Il sistema SHALL salvare le modifiche in sospeso quando la pagina passa in secondo piano e SHALL chiedere conferma se la persona chiude prima che siano salvate.

#### Scenario: Passaggio in secondo piano
- **WHEN** la persona scrive e cambia subito scheda
- **THEN** le modifiche vengono salvate senza attendere la pausa abituale

#### Scenario: Chiusura immediata
- **WHEN** la persona chiude la scheda mentre una modifica non è ancora salvata
- **THEN** il browser chiede conferma prima di chiudere

### Requirement: Conflitti tra schede
Il sistema SHALL riconoscere che un piano è stato salvato da un'altra scheda e MUST NOT sovrascriverlo senza una scelta della persona.

#### Scenario: Due schede sullo stesso piano
- **WHEN** due schede aperte sullo stesso piano salvano modifiche diverse
- **THEN** la seconda mostra il conflitto e chiede quale copia tenere

### Requirement: Archivio non disponibile
Il sistema SHALL restare utilizzabile anche se il browser non concede un archivio, avvisando che i dati si perdono alla chiusura.

#### Scenario: Archivio bloccato
- **WHEN** l'app si apre in un browser che blocca l'archivio
- **THEN** un avviso permanente dice che nulla viene conservato, e la persona può comunque lavorare e scaricare i piani

### Requirement: Protezione dalla cancellazione automatica
Il sistema SHALL chiedere al browser di conservare i dati in modo permanente dopo il primo piano salvato, e SHALL spiegare il rischio se la richiesta non viene accolta.

#### Scenario: Richiesta non accolta
- **WHEN** il browser non concede la conservazione permanente
- **THEN** la dashboard avvisa che il browser può cancellare i dati e propone di scaricare una copia

### Requirement: Data dell'ultima copia
Il sistema SHALL mostrare per ogni progetto salvato quando è stata scaricata l'ultima copia.

#### Scenario: Progetto mai scaricato
- **WHEN** la persona apre la dashboard e un progetto salvato non è mai stato scaricato
- **THEN** la sua scheda lo dice

#### Scenario: Copia scaricata
- **WHEN** la persona scarica una copia del progetto e torna alla dashboard
- **THEN** la scheda mostra la data di quella copia, e la data di modifica del piano non cambia
