# Proposal

## Why

L'app ha un nuovo logo, una «b» che intreccia verde salvia e blu ardesia, ma l'interfaccia usa ancora la vecchia icona, l'azzurro e l'arancione. Logo e schermate sembrano di due prodotti diversi. Il momento è adatto: l'app non è ancora in uso, quindi nessuno deve riabituarsi.

## What Changes

- Il nuovo logo compare nella testata di dashboard e progetti, nella scheda del browser e nell'icona dell'app installata. Sostituisce l'icona attuale.
- I colori dell'interfaccia derivano dai due colori del logo, in chiaro e in scuro. L'azzurro sparisce. L'arancione resta solo dove segnala un rischio, un punto da completare o lo scenario peggiore.
- Nelle pagine di progetto i comandi in alto a destra hanno un'icona ciascuno; «Consulente IA» è in evidenza. Sul telefono gli altri due mostrano solo l'icona.
- Il logo ha una variante per lo sfondo scuro: l'originale ardesia lì quasi non si distingue.
- Il nome mostrato viene da `name` in `package.json`, al posto di «Assistente business plan» scritto in più punti. Per ora il pacchetto non cambia nome, quindi l'app mostra «Business Plan Assistant».
- I tre file SVG forniti vengono corretti: dichiarano uno spazio dei nomi sbagliato e oggi il browser non li mostra come immagini.

Fuori da questo change: disposizione delle pagine, caratteri, testi diversi dal nome, un comando per scegliere tra chiaro e scuro (previsto più avanti: per ora l'app segue il dispositivo), il logo nel riepilogo stampato, il nome del repository e del pacchetto.

## Capabilities

### New Capabilities

- `brand-identity`: nome, logo e colori con cui l'app si presenta, e la loro leggibilità.

### Modified Capabilities

Nessuna: `offline-app` chiede già nome e icona propri per l'app installata, e continua a valere.

## Impact

- `src/web/style.css`: valori dei colori e poche regole che ne usano di fissi
- Testate in `views/dashboard.tsx` e `views/project.tsx`, un nuovo componente per il logo, `index.html`
- `src/web/public/`: nuove icone e manifest; escono la vecchia `icon.svg` e i loghi con la scritta
- `README.md`: nome e logo
- Progetti salvati, file scaricati e impostazioni restano validi: i loro identificatori interni non cambiano
- Nessuna nuova dipendenza
