# static-delivery Specification

## Purpose

Definisce come l'app viene consegnata: file statici, senza un servizio proprio che riceva o conservi dati.

## Requirements

### Requirement: Nessun servizio proprio
Il sistema SHALL funzionare con soli file statici e MUST NOT dipendere da un servizio dell'app per salvare, calcolare o consultare l'IA.

#### Scenario: Server di soli file
- **WHEN** i file dell'app sono serviti da un server web che consegna solo file
- **THEN** tutte le funzioni sono disponibili

#### Scenario: Sottocartella
- **WHEN** l'app è pubblicata in una sottocartella del sito
- **THEN** pagina, caratteri, icone e uso senza rete funzionano

### Requirement: Indirizzo di pubblicazione
Il sistema SHALL permettere di impostare l'indirizzo di pubblicazione con una variabile d'ambiente letta dalla build, e SHALL funzionare a qualunque indirizzo se la variabile manca.

#### Scenario: Indirizzo impostato
- **WHEN** la build riceve un indirizzo HTTPS, anche con una sottocartella
- **THEN** la pagina dichiara quell'indirizzo e carica i propri file dalla sottocartella

#### Scenario: Indirizzo non valido
- **WHEN** la build riceve un indirizzo incompleto, o senza HTTPS e diverso da un indirizzo locale
- **THEN** la build si ferma e dice che cosa correggere

### Requirement: Limiti di rete della pagina
La pagina SHALL dichiarare da sé le destinazioni ammesse, senza dipendere dagli header di chi la ospita, e MUST NOT caricare script, caratteri o immagini da altri siti.

#### Scenario: Ospite senza header
- **WHEN** l'app è servita senza alcun header di sicurezza e codice nella pagina tenta di contattare un indirizzo non ammesso
- **THEN** il browser blocca la richiesta

#### Scenario: Apertura dell'app
- **WHEN** la persona apre l'app e usa i passi del piano senza il consulente
- **THEN** le uniche richieste di rete vanno all'origine dell'app

### Requirement: Nessun tracciamento
Il sistema MUST NOT raccogliere statistiche d'uso né inviare segnalazioni di errore.

#### Scenario: Errore nell'app
- **WHEN** si verifica un errore imprevisto
- **THEN** nessuna informazione viene inviata fuori dal browser
