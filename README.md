# Assistente business plan

Web app in italiano che guida nella costruzione e nella validazione di un business plan: idea, clienti e concorrenti, asset, opportunità, rischi, piano economico a 36 mesi, worst e best case, decisioni, registro delle ipotesi e riepilogo. Tre verifiche aiutano a decidere se proseguire, correggere o fermarsi. Chi parte con poco può aggiungere, dal passo Idea, un percorso su avvio graduale, riserva di cassa, modi per spendere meno e adempimenti.

## Avvio su Windows

1. Installa e apri [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. Apri PowerShell nella cartella del progetto.
3. Esegui:

   ```powershell
   Copy-Item .env.example .env
   docker compose up -d --build
   ```

4. Apri <http://localhost:8080>.

Per fermare l'app: `docker compose down`. I piani restano nel browser.

## Attivare il consulente IA

Il consulente usa Claude e richiede una chiave API di Anthropic, a consumo e separata dall'abbonamento a claude.ai.

1. Crea la chiave su <https://platform.claude.com/settings/keys>.
2. Scrivila nel file `.env` alla voce `ANTHROPIC_API_KEY`.
3. Esegui di nuovo `docker compose up -d`.

La chiave resta sul server locale e non arriva mai al browser. A ogni domanda il piano aperto viene inviato ad Anthropic. Il modello predefinito, `claude-opus-5-6`, prevede la conservazione dei dati per 30 giorni. Per cambiarlo usa `AI_MODEL`. La ricerca web ha un costo aggiuntivo e parte solo se la chiedi.

## Dati

La dashboard iniziale elenca i progetti: da lì li apri, li crei e li elimini. Ogni progetto contiene un piano.

I piani stanno solo nel browser con cui li scrivi, su questo computer: non vengono inviati a un server. Fa eccezione il consulente IA, che invia ad Anthropic il piano aperto quando gli fai una domanda.

- **Un altro browser o un altro computer non li vede.** Per spostarli scarica un file e caricalo dalla dashboard.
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
| `src/shared/content/` | Suggerimenti pronti, consigli per chi parte con poco con le loro fonti (`bootstrap.ts`, `sources.ts`), esempio inventato |
| `src/web/` | Interfaccia: dashboard e una vista per passo (`views/`), componenti, stato, salvataggio, consulente |
| `src/server/` | Server Node.js, collegamento a Claude |
| `test/unit/` | Conti confrontati con il foglio di calcolo, regole, schema, salvataggio, server |
| `test/e2e/` | Prove nel browser |

`shared` non dipende da `web` né da `server`, e non usa browser o rete.

### Modifiche frequenti

- **Un campo in un elenco**: aggiungilo in `sections.ts` e in `fieldWidths.ts`. Modulo, validazione, tipi e istruzioni del consulente si aggiornano da soli.
- **Una regola**: aggiungi un elemento in `domain/rules/`, con un `id` che non cambierà più.
- **Un consiglio o una fonte**: `content/bootstrap.ts` e `content/sources.ts`. Ogni fonte ha autorevolezza, valore pratico e limiti. Gli incentivi cambiano: ricontrollali e aggiorna la data nel limite della fonte.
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
| `stopPlan`, `stopCash` | Piano di uscita e soglia di cassa sotto cui fermarsi |
| `contingencyPlan` | Che cosa fare se si avvicina il worst case |
| `equity`, `loan` | Capitale proprio, prestito |
| `operatingMargin` | Margine operativo lordo (EBITDA) |
| `taxAdvance`, `taxBalanceMonth` | Acconti delle imposte, mese del saldo |
| `taxRegime` | `corporate` società, con IRES e IRAP; `flat` aliquota unica |
| `vatRegime`, `vatPosition` | Liquidazione dell'IVA; IVA a debito (positiva) o a credito (negativa) |
| `socialCharges` | Oneri sul lordo del personale, come contributi INPS e TFR |
| `makeOrBuy`, `isCore` | Attività da fare in casa o comprare; se è il cuore del business |

## Sviluppo

Serve Node.js 24.

| Comando | Cosa fa |
|---|---|
| `npm run build`, poi `npm start` | Prepara l'interfaccia e avvia l'app su <http://localhost:8080> |
| `npm run dev` | Interfaccia con aggiornamento immediato; richiede `npm start` in un altro terminale |
| `npm test` | Test unitari |
| `npm run test:e2e` | Test nel browser, con Chrome installato, anche da Flatpak |
| `npm run typecheck` e `npm run lint` | Controllo dei tipi e dello stile |

`npm start` risponde solo da questo computer. Le variabili `BIND_ADDRESS` e `ALLOWED_HOSTS` cambiano dove ascolta e con quali nomi si può raggiungere.

## Prima di metterla in rete

Questa versione è per un solo utente e risponde solo da questo computer. Per pubblicarla servono almeno accesso con password, piani separati per utente, HTTPS e un limite di spesa per il consulente.
