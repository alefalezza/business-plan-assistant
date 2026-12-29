# brand-identity Specification

## Purpose

Definisce nome, logo e colori con cui l'app si presenta, e garantisce che restino coerenti e leggibili in chiaro e in scuro.

## Requirements

### Requirement: Nome e logo
Il sistema SHALL mostrare il logo e il nome dell'app nella testata di ogni pagina, e lo stesso nome nel titolo della scheda e nell'app installata.

#### Scenario: Testata
- **WHEN** la persona apre la dashboard o un progetto
- **THEN** in testata vede il logo con il nome dell'app

#### Scenario: Schermo stretto
- **WHEN** la persona apre un progetto su uno schermo largo 390 pixel
- **THEN** logo, nome e comandi della testata sono interi e la pagina non scorre in orizzontale

#### Scenario: Lettore di schermo
- **WHEN** un lettore di schermo legge la testata
- **THEN** annuncia il nome una sola volta

### Requirement: Icone
Il sistema SHALL usare il simbolo del logo come icona della scheda e dell'app installata.

#### Scenario: Scheda del browser
- **WHEN** l'app è aperta in una scheda, con il browser in chiaro o in scuro
- **THEN** l'icona mostra entrambe le parti del simbolo, distinguibili dallo sfondo

#### Scenario: Icona ritagliata
- **WHEN** il sistema operativo ritaglia l'icona dell'app installata in un cerchio
- **THEN** il simbolo resta intero

### Requirement: Colori coerenti con il logo
Il sistema SHALL usare per testata, comandi, selezione e fuoco colori derivati dal verde salvia e dal blu ardesia del logo.

#### Scenario: Comandi principali
- **WHEN** la persona guarda un comando principale o vi porta il fuoco
- **THEN** il comando e il contorno del fuoco hanno la tinta verde del logo

#### Scenario: Colori di avviso
- **WHEN** una parte della pagina segnala un errore, un rischio, un punto da completare o lo scenario peggiore
- **THEN** usa un colore caldo, che non compare in elementi senza un avviso

### Requirement: Leggibilità
Il sistema SHALL mantenere un contrasto di almeno 4,5 a 1 per i testi, di almeno 3 a 1 per bordi dei pulsanti, fuoco, campi con un errore e linee dei grafici, in chiaro e in scuro. I campi SHALL distinguersi con una tinta leggera, senza bordo.

#### Scenario: Chiaro e scuro
- **WHEN** il dispositivo passa dal tema chiaro a quello scuro
- **THEN** logo, testi, comandi e grafici cambiano colori e rispettano i contrasti minimi

#### Scenario: Significato senza colore
- **WHEN** la persona non distingue i colori degli scenari o degli avvisi
- **THEN** trova la stessa informazione in un testo o in un numero

### Requirement: Continuità dei dati
Il cambio di nome MUST NOT rendere inaccessibili progetti, impostazioni o file creati prima.

#### Scenario: Dopo l'aggiornamento
- **WHEN** la persona aggiorna l'app che contiene progetti e impostazioni del consulente
- **THEN** li ritrova tutti

#### Scenario: File precedente
- **WHEN** la persona carica un file scaricato prima del cambio di nome
- **THEN** il progetto viene importato
