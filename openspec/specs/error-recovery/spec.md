# error-recovery Specification

## Purpose

Evita che un errore imprevisto dell'interfaccia lasci la persona davanti a una pagina vuota o le faccia perdere i progetti.

## Requirements

### Requirement: Errore circoscritto
Il sistema SHALL limitare un errore imprevisto alla parte di pagina in cui avviene, lasciando utilizzabile il resto.

#### Scenario: Errore in un passo
- **WHEN** un passo non riesce a mostrarsi
- **THEN** al suo posto compare una spiegazione, e la persona può andare in un altro passo o in dashboard

#### Scenario: Errore nel consulente
- **WHEN** il pannello del consulente non riesce a mostrarsi
- **THEN** il progetto resta modificabile

### Requirement: Copia dei progetti dopo un errore
Il sistema SHALL permettere di scaricare i progetti anche quando l'intera interfaccia non riesce a mostrarsi.

#### Scenario: Errore generale
- **WHEN** l'intera pagina non riesce a mostrarsi
- **THEN** la persona vede un messaggio con i comandi per ricaricare e per scaricare tutti i progetti, comprese le ultime modifiche

### Requirement: Salvataggio indipendente dall'interfaccia
Il sistema SHALL completare i salvataggi in sospeso anche se l'interfaccia ha incontrato un errore.

#### Scenario: Errore subito dopo una modifica
- **WHEN** l'interfaccia si rompe prima che l'ultima modifica sia salvata
- **THEN** la modifica viene salvata e si ritrova dopo la ricarica
