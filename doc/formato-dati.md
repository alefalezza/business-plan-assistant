# Formato dei dati

Descrive dove l'app conserva i dati e com'è fatto il file JSON che si scarica e si ricarica. La definizione che vale è il codice in [`src/shared/schema/`](../src/shared/schema/); [`formato-dati.schema.json`](formato-dati.schema.json) e le tabelle degli elenchi sono generati da lì con `pnpm schema`.

## Dove stanno i dati

Tutto resta nel browser: non c'è un server. Ogni indirizzo dell'app ha un archivio separato.

| Dove | Cosa contiene |
| --- | --- |
| IndexedDB, database `business-plan-assistant`, archivio `plans` | Un piano per riga: `{ id, version, formatVersion, plan, copiedAt? }` |
| `localStorage`, `bpa-advisor` | Fornitore di IA, modello, indirizzo locale e consensi |
| `sessionStorage` o `localStorage`, `bpa-claude-key` | Chiave di Claude; in `localStorage` solo se la persona chiede di ricordarla |
| `localStorage`, `bpa-example-hidden` | Se il progetto di esempio è stato tolto |

Nella riga, `version` cresce a ogni salvataggio e serve a riconoscere i conflitti tra schede; `formatVersion` è la versione del formato; `copiedAt` è l'ultima volta che il piano è stato scaricato. La chiave di Claude non è mai nei piani né nei file.

## Il file

Testo JSON in UTF-8, **non cifrato**, con uno o più piani.

| Campo | Contenuto |
| --- | --- |
| `format` | Sempre `business-plan-assistant` |
| `version` | Versione del formato, oggi `1` |
| `exportedAt` | Data e ora dello scaricamento, ISO 8601; facoltativo |
| `plans` | Elenco dei piani, almeno uno |

L'app rifiuta il file se non è JSON, se `format` è diverso, se `version` è più recente di quella che conosce, o se un piano non ha `idea` ed `economics`.

Un file minimo, scritto a mano, che si può caricare:

```json
{
  "format": "business-plan-assistant",
  "version": 1,
  "plans": [{ "idea": { "name": "Il mio progetto" }, "economics": {} }]
}
```

## File parziali

Servono solo `format`, `version`, `plans` e, in ogni piano, `idea` ed `economics`, anche vuoti. Lo schema accetta quindi file parziali, come quello qui sopra.

Al caricamento l'app completa ciò che manca con i valori predefiniti e **salva il piano intero**: anche il file che poi si scarica ha tutti i campi.

- Senza `id` l'app ne crea uno: caricando due volte lo stesso file si ottengono due progetti. Con un `id` proprio, la seconda volta l'app chiede se sostituire.
- Senza `updatedAt` vale il momento del caricamento.
- Un numero assente prende il valore predefinito; un numero scritto come `null` resta vuoto.

## Lettura tollerante

La lettura non fallisce sui singoli valori:

- un valore non valido diventa quello predefinito, oppure resta vuoto;
- un campo sconosciuto viene scartato;
- testi ed elenchi troppo lunghi vengono tagliati; della conversazione restano gli ultimi messaggi;
- un `id` mancante o non valido, o ripetuto nel file, viene sostituito.

Nessuno di questi casi produce un avviso. Chi genera file da un altro programma dovrebbe quindi **controllarli con lo schema prima di caricarli**. Lo schema trova la maggior parte delle perdite, non tutte: per esempio accetta la data `2027-13-45`, che l'app svuota.

## Il piano

| Campo | Contenuto |
| --- | --- |
| `id` | Lettere, cifre, `_` e `-`, fino a 60 caratteri |
| `updatedAt` | Ultima modifica in millisecondi; `0` se mai modificato |
| `isExample` | Se è il progetto di esempio |
| `businessType` | Tipo di attività |
| `idea` | Nome, frase di sintesi, cosa si vende, problema, cliente, soluzione, differenza, ricavi, richiesta |
| `goals` | Reddito mensile voluto, ore a settimana, perdita massima accettata |
| `bootstrap` | Percorso per chi parte con poco |
| `market` | Mercato e prova della domanda |
| `competitors`, `assets`, `opportunities`, `risks`, `decisions`, `hypotheses`, `objections` | Elenchi, descritti sotto |
| `gates` | Le tre verifiche (`demand`, `finances`, `objections`): scelta e motivo |
| `aiFields` | Campi compilati dall'IA e non ancora verificati, come `{ "idea.summary": true }` |
| `chat` | Conversazione con il consulente, con proposte e fonti |
| `economics` | Piano economico: elenchi e parametri |
| `scenarios` | Variazioni per `worst` e `best`, soglia di cassa (`stopCash`) e piano di riserva |

### Convenzioni

- Importi in euro **senza IVA**; le percentuali sono numeri (`22` è il 22%).
- Un numero non compilato è `null`, un testo è `""`, una data è `AAAA-MM-GG` oppure `""`.
- `economics.startMonth` è il primo mese del piano (`AAAA-MM`). I campi `startMonth` e `month` delle voci, e `salesStartMonth`, contano i mesi del piano a partire da 1.
- `economics.seasonality` ha 12 pesi, da gennaio a dicembre; `100` è un mese normale.
- Nei campi a scelta si scrive il valore, non l'etichetta. Anche quando è un numero, come impatto e probabilità, è una stringa: `"3"`.
- Una voce può avere `"ai": true`: l'ha proposta il consulente e nessuno l'ha ancora verificata.

## Elenchi

`revenueLines`, `fixedCosts`, `staff`, `investments` e `makeOrBuy` stanno in `economics`; gli altri direttamente nel piano. Ogni elenco ha al massimo 100 voci.

<!-- elenchi: generati, non modificare -->

### `assets`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Asset | testo |
| `category` | Categoria | `skills` Competenze; `people` Persone; `capital` Capitale; `tools` Strumenti e tecnologia; `relationships` Relazioni e canali; `brand` Marchio e dati |
| `status` | Stato | `available` Disponibile; `needed` Da ottenere |
| `importance` | Importanza | `1` Utile; `2` Importante; `3` Indispensabile |
| `usage` | Come lo usi, o come lo ottieni | testo |
| `notes` | Note e approfondimenti | testo lungo |

### `opportunities`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Opportunità | testo |
| `impact` | Impatto | `1` 1, minimo; `2` 2; `3` 3, medio; `4` 4; `5` 5, massimo |
| `probability` | Probabilità | `1` 1, remota; `2` 2; `3` 3, possibile; `4` 4; `5` 5, quasi certa |
| `evidence` | Prova che esiste | `none` Nessuna; `hint` Indizio; `verified` Verificata |
| `action` | Come la cogli, con quale asset | testo |
| `notes` | Note e approfondimenti | testo lungo |

### `risks`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Rischio | testo |
| `category` | Tipo | `market` Mercato; `operational` Operativo; `financial` Finanziario; `regulatory` Normativo; `people` Persone |
| `impact` | Impatto | `1` 1, minimo; `2` 2; `3` 3, medio; `4` 4; `5` 5, massimo |
| `probability` | Probabilità | `1` 1, remota; `2` 2; `3` 3, possibile; `4` 4; `5` 5, quasi certa |
| `mitigation` | Come lo riduci | testo |
| `warningSign` | Segnale d’allarme: cosa ti avvisa che sta succedendo | testo |
| `notes` | Note e approfondimenti | testo lungo |

### `competitors`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Concorrente o alternativa | testo |
| `type` | Tipo | `direct` Diretto; `indirect` Indiretto; `diy` Fai da te |
| `prices` | Prezzi | testo |
| `strengths` | Punti di forza | testo lungo |
| `weaknesses` | Punti deboli | testo lungo |
| `advantage` | Perché un cliente sceglierebbe te | testo |
| `notes` | Note e approfondimenti | testo lungo |

### `decisions`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Decisione | testo |
| `status` | Stato | `open` Da prendere; `made` Presa; `review` Da rivedere |
| `date` | Data o scadenza | testo |
| `reason` | Perché questa scelta | testo lungo |
| `alternatives` | Alternative considerate e scartate | testo lungo |
| `reconsiderIf` | Cosa ti farebbe cambiare idea | testo |

### `revenueLines`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Prodotto o servizio | testo |
| `type` | Tipo | `product` Prodotto; `service` Servizio |
| `price` | Prezzo senza IVA (€) | numero |
| `variableCost` | Costo per unità venduta (€) | numero |
| `initialUnits` | Unità nel primo mese di vendita | numero |
| `growth` | Crescita al mese (%) | numero |
| `maxUnits` | Massimo di unità al mese | numero |
| `hoursPerUnit` | Ore di lavoro per unità | numero |
| `salesVat` | IVA sulle vendite (%) | numero |
| `purchaseVat` | IVA sui costi variabili (%) | numero |

### `makeOrBuy`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Attività da fare o comprare | testo |
| `isCore` | È il cuore del business? | `no` No; `yes` Sì |
| `startMonth` | Dal mese | numero |
| `choice` | Scelta | `undecided` Da decidere; `make` Interno; `buy` Esterno |
| `linkedTo` | Collegata a | `all` Tutte; `products` Prodotti; `services` Servizi; `line1` Linea 1; `line2` Linea 2; `line3` Linea 3; `line4` Linea 4; `line5` Linea 5 |
| `quantityPerUnit` | Quantità per unità venduta | numero |
| `makeInvestment` | Interno: investimento (€) | numero |
| `usefulYears` | Interno: anni di utilizzo | numero |
| `makeFixedCost` | Interno: costo fisso al mese (€) | numero |
| `makeUnitCost` | Interno: costo per unità (€) | numero |
| `buySetupCost` | Esterno: attivazione (€) | numero |
| `buyFixedCost` | Esterno: canone al mese (€) | numero |
| `buyUnitCost` | Esterno: costo per unità (€) | numero |
| `makeRunningVat` | IVA su costi interni correnti (%) | numero |
| `investmentAndBuyVat` | IVA su investimento e fornitore (%) | numero |
| `notes` | Qualità, controllo, dipendenza dal fornitore | testo lungo |

### `fixedCosts`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Spesa | testo |
| `amount` | Importo al mese (€) | numero |
| `startMonth` | Dal mese | numero |
| `vat` | IVA (%) | numero |

### `staff`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Ruolo | testo |
| `timeShare` | Quota di tempo (1 = pieno) | numero |
| `grossSalary` | Lordo annuo a tempo pieno (€) | numero |
| `socialCharges` | Contributi e oneri (%) | numero |
| `startMonth` | Dal mese | numero |
| `monthlyHours` | Ore al mese per clienti e produzione | numero |

### `investments`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Bene o spesa di avvio | testo |
| `amount` | Importo (€) | numero |
| `vat` | IVA (%) | numero |
| `month` | Mese di acquisto | numero |
| `usefulYears` | Anni di utilizzo | numero |

### `hypotheses`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Affermazione da cui dipende il piano | testo |
| `basis` | Che cos’è oggi | `hypothesis` Ipotesi: un’idea da verificare; `estimate` Stima: c’è un calcolo; `fact` Fatto: c’è una prova |
| `source` | Fonte: documento, calcolo, persona o link | testo |
| `test` | Come la verifichi | testo |
| `proceedIf` | Risultato per proseguire | testo |
| `stopIf` | Risultato per fermarsi | testo |
| `dueDate` | Scadenza della prova | data |
| `cost` | Costo della prova (€) | numero |
| `unlocks` | Spesa che sblocca | testo |
| `unlockedAmount` | Importo che sblocca (€) | numero |
| `importance` | Quanto è decisiva | `1` Poco; `2` Abbastanza; `3` Decisiva |
| `outcome` | Esito | `pending` Da verificare; `running` In corso; `confirmed` Confermata; `refuted` Smentita |

### `objections`

| Campo | Nome nell’app | Valori |
| --- | --- | --- |
| `name` | Critica o domanda scomoda | testo |
| `raisedBy` | Chi la fa | `expert` Esperto del settore; `accountant` Commercialista; `skeptic` Scettico; `customer` Cliente; `investor` Banca o investitore; `other` Altro; `ai` Simulazione IA |
| `basis` | Su cosa si basa la risposta | `hypothesis` Ipotesi: un’idea da verificare; `estimate` Stima: c’è un calcolo; `fact` Fatto: c’è una prova |
| `answer` | La tua risposta | testo lungo |

<!-- fine elenchi -->

## Cambiare il formato

Quando si rinomina o si sposta un campo:

1. aumenta `PLAN_FORMAT_VERSION` in `planFile.ts` e converti lì le versioni precedenti;
2. esegui `pnpm schema`;
3. aggiorna le parti scritte a mano di questo documento.

Un test fallisce se schema e tabelle non sono aggiornati.

## Altre esportazioni

L'app scarica anche i conti mensili dei tre scenari in CSV (separatore `;`, virgola decimale). Il CSV non si può ricaricare.
