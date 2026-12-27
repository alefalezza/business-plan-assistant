# plan-files Specification

## Purpose

Permette alla persona di tenere i propri piani come file JSON, conservarli dove vuole e ricaricarli in qualunque copia dell'app.

## Requirements

### Requirement: Formato dichiarato
Il sistema SHALL scaricare i piani in un file JSON che indica il tipo di documento, la versione del formato, la data e uno o più piani.

#### Scenario: Andata e ritorno
- **WHEN** la persona scarica un piano e lo ricarica in un browser vuoto
- **THEN** il piano ricaricato ha gli stessi contenuti di quello scaricato, conversazione compresa se era stata inclusa

### Requirement: File non leggibili
Il sistema SHALL rifiutare i file che non sa leggere spiegando il motivo, e MUST NOT cambiare i piani già presenti.

#### Scenario: File estraneo
- **WHEN** la persona carica un file che non contiene un piano
- **THEN** il sistema dice che il file non è una copia di un piano e nulla cambia

#### Scenario: Formato più recente
- **WHEN** la persona carica un file con una versione del formato successiva a quella conosciuta
- **THEN** il sistema dice di aggiornare l'app e nulla cambia

### Requirement: Scaricamento di un progetto
Il sistema SHALL permettere di scaricare un singolo progetto dalla sua card in dashboard e da ogni passo del progetto aperto.

#### Scenario: Dalla dashboard
- **WHEN** la persona sceglie di scaricare un progetto dal menu della sua card
- **THEN** il file contiene solo quel progetto

#### Scenario: Durante la compilazione
- **WHEN** la persona scarica il progetto da un passo qualsiasi
- **THEN** il file contiene anche le ultime modifiche

### Requirement: Scaricamento di tutti i progetti
Il sistema SHALL permettere dalla dashboard di scaricare in un solo file tutti i progetti salvati.

#### Scenario: Copia completa
- **WHEN** la persona scarica tutti i progetti e carica quel file in un browser vuoto
- **THEN** la dashboard mostra gli stessi progetti

### Requirement: Caricamento dalla dashboard
Il sistema SHALL permettere di caricare un file dalla dashboard, senza dover prima aprire o creare un progetto.

#### Scenario: Browser vuoto
- **WHEN** la persona apre l'app per la prima volta e carica un file
- **THEN** i progetti contenuti nel file compaiono nella dashboard

### Requirement: Piano già presente
Il sistema SHALL chiedere se sostituire o tenere entrambi quando un piano caricato è già presente, e MUST NOT sostituirlo senza conferma.

#### Scenario: Sostituzione
- **WHEN** la persona carica un piano già presente e sceglie di sostituirlo
- **THEN** resta un solo progetto con i contenuti del file, e la sostituzione si può annullare

#### Scenario: Entrambi
- **WHEN** la persona sceglie di tenere entrambi
- **THEN** quello caricato diventa un progetto separato e l'originale non cambia

#### Scenario: Confronto delle date
- **WHEN** il sistema chiede che cosa fare
- **THEN** mostra le date di modifica delle due copie e dice quale è più recente

### Requirement: Conversazione esclusa a richiesta
Il sistema SHALL permettere di escludere dal file la conversazione con il consulente, che per impostazione iniziale è inclusa.

#### Scenario: File da condividere
- **WHEN** la persona scarica un piano escludendo la conversazione
- **THEN** il file non contiene messaggi, proposte o fonti del consulente, e il piano nel browser li conserva
