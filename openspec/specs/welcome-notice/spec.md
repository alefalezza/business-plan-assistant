# welcome-notice Specification

## Purpose

Dice a chi arriva per la prima volta come l'app tratta i suoi dati e con quale licenza è distribuita.

## Requirements

### Requirement: Benvenuto al primo accesso
Il sistema SHALL mostrare al primo accesso, sopra l'elenco dei progetti, cosa fa l'app, come si comincia e le informazioni su dati e licenza, finché la persona non lo chiude.

#### Scenario: Primo accesso
- **WHEN** la persona apre l'app per la prima volta in un browser
- **THEN** il benvenuto è visibile sopra i progetti al posto del titolo della dashboard, e le informazioni sotto il piè di pagina non sono aperte

#### Scenario: Accessi successivi
- **WHEN** la persona ha chiuso il benvenuto e riapre l'app
- **THEN** il benvenuto non compare

#### Scenario: Apertura e chiusura
- **WHEN** la persona preme il pulsante con l'icona informazioni, sotto la testata della dashboard a destra
- **THEN** il benvenuto si chiude se è aperto, e se è chiuso si apre; apertura e chiusura scorrono, salvo che la persona preferisca ridurre i movimenti

### Requirement: Informazioni su dati e licenza
Il benvenuto e le informazioni del piè di pagina SHALL dire che non ci sono cookie né tracciamento, dove stanno i dati, quando escono dal computer, come si installa l'app, con quale licenza e senza quali garanzie è distribuita l'app, con il collegamento per lasciare un commento.

#### Scenario: Stesse informazioni
- **WHEN** la persona apre le informazioni dopo aver chiuso il benvenuto
- **THEN** ritrova le stesse informazioni su dati e licenza

### Requirement: Informazioni richiamabili
Il sistema SHALL mostrare in fondo a ogni pagina il simbolo del logo e un comando che apre le informazioni sotto il piè di pagina e le porta in vista, con uno scorrimento animato salvo che la persona preferisca ridurre i movimenti.

#### Scenario: Apertura
- **WHEN** la persona preme il comando nel piè di pagina
- **THEN** le informazioni compaiono sotto il piè di pagina e la pagina scorre fino a mostrarle
