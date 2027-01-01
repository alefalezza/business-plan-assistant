# Business Plan Assistant

<img src="src/web/public/favicon.svg" alt="" width="96">

Web app in italiano che guida nella costruzione e nella validazione di un business plan: idea, clienti e concorrenti, asset, opportunità, rischi, piano economico a 36 mesi, worst e best case, decisioni, registro delle ipotesi e riepilogo. Tre verifiche aiutano a decidere se proseguire, correggere o fermarsi. Chi parte con poco può aggiungere, dal passo Idea, un percorso su avvio graduale, riserva di cassa, modi per spendere meno e adempimenti.

L'app gira tutta nel browser. È fatta di soli file, senza un server proprio, e i piani restano sul computer di chi li scrive.

## Avvio sul proprio computer

1. Installa [Node.js 24](https://nodejs.org/) e [pnpm](https://pnpm.io/installation).
2. Apri un terminale nella cartella del progetto ed esegui:

   ```sh
   pnpm install
   pnpm start
   ```

3. Apri <http://127.0.0.1:8080>. Usa sempre questo indirizzo: per il browser `localhost` è un altro sito, con un altro archivio.

Per fermare l'app premi `Ctrl+C`. I piani restano nel browser. Dopo la prima visita l'app si riapre anche a server spento, e da Chrome o Edge si può installare con l'icona nella barra degli indirizzi.

## Attivare il consulente IA

Il consulente parte spento. Si sceglie dal pannello «Consulente IA». Alla prima domanda l'app dice chi riceve i dati e chiede conferma.

### Claude

Serve una chiave API di Anthropic, a consumo e separata dall'abbonamento a claude.ai.

1. Crea la chiave su <https://platform.claude.com/settings/keys>. Usane una solo per questa app, con un limite di spesa.
2. Nel pannello scegli «Claude, con la tua chiave», incollala e premi «Verifica e attiva».

- La chiave va solo ad Anthropic. Si perde chiudendo la scheda, a meno che tu non chieda di ricordarla: in quel caso può leggerla chi usa lo stesso profilo del browser.
- A ogni domanda il piano aperto viene inviato ad Anthropic. Con il modello consigliato, `claude-opus-5-6`, i dati sono conservati per 30 giorni.
- La ricerca web ha un costo aggiuntivo e parte solo se la chiedi.

### Un programma sul proprio computer

Funziona con i programmi compatibili con l'API di OpenAI, come [Ollama](https://ollama.com/) e [LM Studio](https://lmstudio.ai/). Il programma deve accettare le richieste dell'app e avere un contesto abbastanza grande.

- **Ollama**: avvialo con queste variabili. Se hai pubblicato l'app, metti il suo indirizzo, senza sottocartella; non usare `*`, che aprirebbe Ollama a qualunque sito.

  ```sh
  OLLAMA_ORIGINS=http://127.0.0.1:8080 OLLAMA_CONTEXT_LENGTH=16384 ollama serve
  ```

- **LM Studio**: nelle impostazioni del server attiva CORS, e carica il modello con un contesto di 16.384 token.

Scegli un modello che sappia usare gli strumenti (tool), altrimenti risponde ma non propone modifiche. L'app gli invia una versione ridotta del piano e avvisa se risulta che non l'ha letto tutto. La ricerca web non è disponibile. Se il modello scelto è remoto, il programma inoltra i dati fuori dal computer.

Questa parte è stata provata solo con un programma simulato, non ancora con Ollama e LM Studio veri.

## Dati

La dashboard iniziale elenca i progetti: da lì li apri, li crei e li elimini. Ogni progetto contiene un piano.

I piani stanno solo nel browser con cui li scrivi, su questo computer: non vengono inviati a un server. Fa eccezione il consulente IA, che invia il piano aperto al destinatario scelto quando gli fai una domanda.

- **Un altro browser, un altro computer o un altro indirizzo dell'app non li vede.** Per spostarli scarica un file, con «Scarica il progetto» o «Scarica tutti i progetti», e caricalo dalla dashboard.
- **Il browser può perderli**, per esempio se cancelli i dati dei siti, se manca spazio o se non usi l'app da tempo. Scarica spesso una copia: la dashboard dice quando l'hai fatto l'ultima volta.
- **Chi usa lo stesso profilo del browser li può leggere.**
- **I file scaricati non sono cifrati.** Dal riepilogo puoi escludere la conversazione con il consulente, utile se condividi il piano.

Se carichi un progetto che c'è già, l'app mostra le date delle due copie e chiede se sostituirlo o tenere entrambi.

Se lo stesso piano è aperto in due schede, l'app se ne accorge e chiede quale copia tenere.

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/shared/schema/` | Struttura del piano: `sections.ts` definisce campi, tipi, etichette e valori iniziali degli elenchi; `bootstrap.ts` il percorso per chi parte con poco; `plan.ts` il resto |
| `src/shared/domain/model/` | Calcolo economico a 36 mesi, un file per argomento: gestione, prestito, IVA, imposte, dilazioni |
| `src/shared/domain/` | Scenari e punti di rottura, regole (`rules/`), verifiche per proseguire (`gates.ts`), soglie |
| `src/shared/content/` | Suggerimenti pronti, spiegazioni per chi non è esperto (`economicsHelp.ts`, `scenariosHelp.ts`), voci di costo tipiche (`economicStarters.ts`), consigli per chi parte con poco con le loro fonti (`bootstrap.ts`, `sources.ts`), esempio inventato |
| `src/web/` | Interfaccia in React: dashboard e una vista per passo (`views/`), componenti, stato, salvataggio, consulente |
| `src/web/main.tsx`, `src/web/useApp.tsx` | Avvio, e collegamento tra lo stato e i componenti |
| `src/web/routes.tsx`, `src/web/views/page.tsx` | Indirizzi: `#/` è la dashboard, `#/piani/<id>/<passo>` un passo di un progetto |
| `src/shared/appName.ts` | Nome mostrato dall'app, ricavato da `name` in `package.json`: `business-planner` diventa «Business Planner». Titolo del README e scritta in `doc/logo/` si cambiano a mano |
| `src/web/style.css` | Aspetto. I colori sono in cima, derivati dal logo; `test/unit/contrast.test.ts` ne controlla la leggibilità |
| `src/web/advisor/providers/` | Collegamento a Claude e ai programmi locali |
| `src/web/serviceWorker.js`, `src/web/updates.ts` | Uso senza rete e nuove versioni |
| `src/web/components/logo.tsx`, `src/web/public/` | Logo in testata e icone. I loghi con la scritta sono in `doc/logo/` |
| `build/` | Passi della build: protezioni della pagina, indirizzo, elenco dei file per l'uso senza rete |
| `test/unit/` | Conti confrontati con il foglio di calcolo, regole, schema, salvataggio, consulente |
| `test/e2e/` | Prove nel browser |
| `test/support/` | Server di soli file e risposte finte dei fornitori di IA |
| `openspec/` | Specifiche, modifiche in corso e decisioni |

`shared` non dipende da `web` e non usa browser o rete.

### Stato e React

Piani, salvataggi e conversazione vivono fuori dai componenti, che li leggono con `useApp()`. A ogni cambiamento si aggiorna tutta la pagina.

**I piani e le loro voci si modificano sul posto**, sempre dentro `store.update`. Per React restano quindi gli stessi oggetti: non usare `memo`, `useMemo` o `useEffect` che dipendano da un piano o da una voce, né React Compiler, o una parte della pagina smette di aggiornarsi.

### Modifiche frequenti

- **Un campo in un elenco**: aggiungilo in `sections.ts` e in `fieldWidths.ts`; se è del piano economico, spiegalo in `economicsHelp.ts`. Modulo, validazione, tipi e istruzioni del consulente si aggiornano da soli.
- **Un campo fuori dagli elenchi**: aggiungilo in `plan.ts`, poi nella vista del suo passo, per esempio `<NumberField path="goals.maxLoss" label="…" />`.
- **Un passo**: aggiungilo in `src/shared/steps.ts` e in `VIEWS`, dentro `views/project.tsx`.
- **Una regola**: aggiungi un elemento in `domain/rules/`, con un `id` che non cambierà più.
- **Gli insiemi pronti di variazioni** (worst e best case): `domain/variations.ts`; quello iniziale è `SCENARIO_DEFAULTS` in `domain/levers.ts`.
- **Un consiglio o una fonte**: `content/bootstrap.ts` e `content/sources.ts`. Ogni fonte ha autorevolezza, valore pratico e limiti. Gli incentivi cambiano: ricontrollali e aggiorna la data nel limite della fonte.
- **Il formato dei dati** è descritto in [doc/formato-dati.md](doc/formato-dati.md), con il suo JSON Schema: dopo una modifica allo schema esegui `pnpm schema`.
- **Un cambio al formato salvato**, come rinominare un campo: aumenta `PLAN_FORMAT_VERSION` in `schema/planFile.ts` e converti lì le versioni precedenti. Senza, i piani già salvati perdono quel valore.

### Lingua e glossario

Il codice è in inglese. Commenti, documentazione, nomi dei test e testi mostrati alla persona sono in italiano. Restano in italiano i concetti fiscali senza un equivalente, come `ires` e `irap`.

| Nel codice | Significato |
|---|---|
| `plan`, `section`, `item` | Piano, elenco del piano, voce di un elenco |
| `gate` | Verifica per decidere se proseguire: `demand` domanda, `finances` conti, `objections` critiche |
| `rule` | Regola che produce un punto aperto |
| `basis` | Che cosa sostiene un'affermazione: `hypothesis` ipotesi, `estimate` stima, `fact` fatto |
| `bootstrap` | Percorso per chi parte con poco capitale |
| `cashReserve`, `personalSavings` | Riserva di cassa dell’impresa; risparmi di casa, fuori dall’impresa |
| `formalities` | Adempimenti per aprire |
| `lever` | Leva: un numero che gli scenari fanno variare, come prezzo o volume |
| `shock` | Imprevisto: una sola variazione del worst case, applicata al caso base |
| `breakingPoint` | Punto di rottura: quanto deve peggiorare una leva per finire la cassa |
| `assessStopPlan`, `stopCash` | Verifica della soglia di cassa sotto cui fermarsi e del piano da seguire |
| `contingencyPlan` | Che cosa fare se si avvicina il worst case |
| `equity`, `loan` | Capitale proprio, prestito |
| `operatingMargin` | Margine operativo lordo (EBITDA) |
| `taxAdvance`, `taxBalanceMonth` | Acconti delle imposte, mese del saldo |
| `taxRegime` | `corporate` società, con IRES e IRAP; `flat` aliquota unica |
| `vatRegime`, `vatPosition` | Liquidazione dell'IVA; IVA a debito (positiva) o a credito (negativa) |
| `socialCharges` | Oneri sul lordo del personale, come contributi INPS e TFR |
| `makeOrBuy`, `isCore` | Attività da fare in casa o comprare; se è il cuore del business |

## Sviluppo

Servono Node.js 24 e pnpm, nella versione indicata in `package.json`.

| Comando | Cosa fa |
|---|---|
| `pnpm start` | Prepara i file e avvia l'app su <http://127.0.0.1:8080> |
| `pnpm dev` | Come sopra, con aggiornamento immediato e senza uso offline |
| `pnpm build` | Prepara in `dist/` i file da pubblicare |
| `pnpm test` | Test unitari |
| `pnpm test:e2e` | Test nel browser, con Chrome installato, anche da Flatpak |
| `pnpm typecheck` e `pnpm lint` | Controllo dei tipi e dello stile |

## Pubblicazione

`dist/` si può copiare su qualunque spazio web HTTPS, anche in una sottocartella.

L'indirizzo si imposta con la variabile d'ambiente `PUBLIC_URL`, oppure nel file `.env` (vedi `.env.example`):

```sh
PUBLIC_URL=https://esempio.it/piano/ pnpm build
```

È facoltativa: senza, gli stessi file funzionano a qualunque indirizzo. Con la variabile la pagina dichiara il proprio indirizzo ufficiale e i percorsi partono dalla sua sottocartella. Cambiando indirizzo i piani già scritti non seguono: vanno scaricati dal vecchio e caricati nel nuovo.

### GitHub Pages

[`.github/workflows/checks-and-deploy.yml`](.github/workflows/checks-and-deploy.yml) pubblica l'app a ogni push su `master`, se le verifiche passano. Va attivato una volta: in **Settings → Pages** scegli **GitHub Actions** come sorgente. `PUBLIC_URL` viene impostata da sola.

Senza un dominio personalizzato, tutti i siti Pages dello stesso account condividono l'origine `<account>.github.io`, e quindi possono leggere piani e chiave salvati dall'app.

### Avvertenze

- **Chi pubblica l'app può cambiarne il codice**, e quindi leggere piani e chiavi: scegli uno spazio web che controlli tu.
- La pagina dichiara da sé con chi può collegarsi e non parte dentro un'altra pagina. Se lo spazio web permette header propri, aggiungi anche `Content-Security-Policy: frame-ancestors 'none'`.
- Se lo spazio web lo permette, servi `sw.js` e `index.html` con `Cache-Control: no-cache`, così le nuove versioni arrivano subito.
- Chi ha l'app aperta vede un avviso quando è pronta una nuova versione, e decide quando aggiornare.

## Licenza

[GPL 3](LICENSE) o versioni successive. Il software è distribuito senza alcuna garanzia. I caratteri Inter e Outfit hanno le proprie licenze, in [src/web/fonts](src/web/fonts).
