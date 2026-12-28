# Design

## Context

Motivazione e ambito sono in proposal.md. I colori sono quasi tutti variabili in cima a `style.css`, con `light-dark()` per i due temi: cambiare palette significa soprattutto cambiare quei valori. Restano fissi pochi colori: celle della matrice dei rischi, ombre, sfondo delle finestre, numero nel menu dei passi.

Verifiche fatte sui file forniti:

- `xmlns="http://w3.org"` non è lo spazio dei nomi SVG: usati come immagine o icona, Chrome non li mostra. Corretto in `http://www.w3.org/2000/svg`, funzionano.
- Nel riquadro della favicon il simbolo occupa meno di metà larghezza: a 32 pixel è minuscolo.
- L'ardesia `#1E2D3D` sullo sfondo scuro attuale ha contrasto 1,29: il logo si perde.
- La salvia `#4B9B8E` ha contrasto 3,29 con il bianco: va bene per il simbolo, non per testi o pulsanti.
- La scritta usa i caratteri di sistema, quindi cambia aspetto da un computer all'altro.

## Goals / Non-Goals

**Goals:**

- Una sola origine per ogni colore, con contrasti controllati da un test
- Il simbolo disegnato in un solo punto per l'interfaccia

**Non-Goals:**

- Cambiare griglia, spaziature, forme o caratteri
- Introdurre una libreria di componenti o di temi

## Decisions

### Palette

Provata sulla build attuale in dashboard, rischi e scenari, nei due temi.

| Variabile | Uso | Chiaro | Scuro |
|---|---|---|---|
| `--bg` | sfondo | `#ffffff` | `#121c27` |
| `--ink` | testo, voce di menu attiva | `#1e2d3d` | `#eaf1f3` |
| `--mut` | testo secondario | `#4e6070` | `#a5b6c2` |
| `--line` | separatori | `#d3dedd` | `#2c3e4e` |
| `--soft` | riquadri | `#eff6f4` | `#1a2936` |
| `--band` | testata | `#dcebe8` | `#1e2d3d` |
| `--bandink` | testo in testata | `#1e2d3d` | `#eaf1f3` |
| `--acc` | comandi principali, fuoco, conteggi | `#2f7468` | `#6fc2b4` |
| `--accink` (nuova) | testo su `--acc` | `#ffffff` | `#1e2d3d` |
| `--field` | campi | `#ffffff` | `#16222e` |
| `--field-line` (nuova) | bordi dei campi | `#4b9b8e` | `#3b877a` |
| `--bord` | bordi dei pulsanti | `#768a95` | `#647c8e` |
| `--warn` (nuova) | punti da completare | `#c2571a` | `#e8935a` |
| `--w` | scenario peggiore | `#c2571a` | `#e8935a` |
| `--b` | caso base | `#1e2d3d` | `#d5e0e7` |
| `--g` | scenario migliore | `#3b877a` | `#5db8a8` |
| `--bad` | errori, eliminazione | `#b3261e` | `#ff9a8f` |
| `--ok` | verifiche superate | `#2f7468` | `#6fc2b4` |

Il contrasto più basso misurato per i testi è 5,02; per bordi, fuoco e grafico 3,00. I tre scenari restano distinguibili anche simulando protanopia e deuteranopia, e hanno comunque una legenda.

- **Verde scurito per i comandi.** `#2f7468` è la salvia del logo resa più scura, perché l'originale non regge il testo bianco. La salvia esatta resta nel simbolo.
- **Testata chiara, non verde piena.** Sul verde pieno la metà verde del logo sparirebbe. In scuro la testata è l'ardesia del logo.
- **Campi con bordo salvia.** Alleggerisce i moduli rispetto al grigio. Il verde quasi bianco della testata sarebbe più leggero, ma con contrasto 1,23 sul bianco i campi non si riconoscerebbero.
- **Avvisi separati dal marchio.** Oggi `--acc` è insieme colore del fuoco, dei conteggi e delle mancanze. Le mancanze (`.cover .no`) passano a `--warn`. La matrice dei rischi resta arancione: lì il colore indica gravità.
- *Alternativa scartata*: tenere l'arancione come accento. Contrasta bene, ma non appartiene al logo e indebolisce gli avvisi.

### Logo nell'interfaccia

Un componente `components/logo.tsx` disegna il simbolo direttamente nella pagina, nascosto ai lettori di schermo, seguito dal nome come testo in Outfit, il carattere già incluso. I colori delle due parti sono variabili `--logo-a` e `--logo-b`: salvia e ardesia in chiaro; in scuro il bianco prende il posto dell'ardesia e la salvia resta uguale.

*Alternativa scartata*: usare `logo-h.svg` come immagine. Un'immagine non può usare Outfit, e servirebbero due file per i due temi.

### Comandi in testata

«Dashboard» e «Scarica il progetto» sono leggeri, senza bordo; «Consulente IA» è pieno, nel verde dei comandi principali, e cambia colore quando il pannello è aperto. Tre icone a tratto stanno in `components/icons.tsx`: per così poche non serve una libreria. Sotto i 600 pixel i primi due comandi mostrano solo l'icona, con il nome disponibile ai lettori di schermo.

### File e icone

- `public/favicon.svg`: spazio dei nomi corretto, riquadro stretto attorno al simbolo, variante scura con una regola `prefers-color-scheme` interna al file. Sostituisce `icon.svg`.
- `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: rigenerate dal simbolo su fondo `#dcebe8`. Per la versione ritagliabile il simbolo sta nel cerchio centrale pari all'80% del lato. Si producono con il Chrome già usato dai test, senza nuovi strumenti; i nomi restano gli stessi.
- `logo-h.svg` e `logo-v.svg` corretti passano da `public/` a `docs/logo/`: l'app non li usa, e in `public/` finirebbero nella copia per l'uso senza rete. Il README mostra il simbolo, perché la scritta riporta un nome diverso da quello attuale.
- `index.html` dichiara due `theme-color`, uno per tema. Il manifest ne ammette uno solo: `#dcebe8`.

### Nome

Il nome mostrato si ricava da `name` in `package.json`: `business-plan-assistant` diventa «Business Plan Assistant». Lo calcola `src/shared/appName.ts`; la testata lo importa, la build e il server di sviluppo lo scrivono in titolo e manifest. Per passare a «Business Planner», come nella scritta del logo, basterà rinominare il pacchetto in `business-planner`.

Archivio, impostazioni e formato dei file usano identificatori propri, che non dipendono dal nome del pacchetto: rinominarlo non fa perdere i dati.

*Alternativa scartata*: una costante separata. Sarebbe un secondo nome da tenere allineato.

### Controllo dei contrasti

Un test unitario legge le variabili da `style.css` e calcola i contrasti delle coppie usate, nei due temi. Così una modifica futura a un colore non può rendere illeggibile un testo senza che un test fallisca.

## Risks / Trade-offs

- [Il nome «Business Planner» è generico e può essere già usato da altri] → Verificarne la disponibilità prima di pubblicare; si cambia in `package.json`
- [Chi ha installato l'app può vedere a lungo la vecchia icona] → L'aggiornamento dell'icona lo decide il sistema operativo; l'app non è ancora in uso
- [Alcuni browser ignorano la variante scura della favicon] → La parte verde resta visibile; si controlla l'aspetto su Chrome
- [La scritta nei file di `docs/logo/` dipende dai caratteri del computer] → L'app non li usa: lì il nome usa Outfit
