# Assistente business plan

Web app in italiano che guida nella costruzione e nella validazione di un business plan: idea, clienti e concorrenti, asset, opportunità, rischi, piano economico a 36 mesi, worst e best case, decisioni, registro delle ipotesi e riepilogo. Tre verifiche aiutano a decidere se proseguire, correggere o fermarsi.

## Avvio su Windows

1. Installa e apri [Docker Desktop](https://www.docker.com/products/docker-desktop/).
2. Apri PowerShell nella cartella del progetto.
3. Esegui:

   ```powershell
   Copy-Item .env.example .env
   docker compose up -d --build
   ```

4. Apri <http://localhost:8080>.

Per fermare l'app: `docker compose down`. I piani restano salvati. Attenzione: `docker compose down -v` cancella anche i piani.

## Attivare il consulente IA

Il consulente usa Claude e richiede una chiave API di Anthropic, a consumo e separata dall'abbonamento a claude.ai.

1. Crea la chiave su <https://platform.claude.com/settings/keys>.
2. Scrivila nel file `.env` alla voce `ANTHROPIC_API_KEY`.
3. Esegui di nuovo `docker compose up -d`.

La chiave resta sul server locale e non arriva mai al browser. A ogni domanda il piano aperto viene inviato ad Anthropic. Il modello predefinito, `claude-opus-5-6`, prevede la conservazione dei dati per 30 giorni. Per cambiarlo usa `MODELLO_IA`. La ricerca web ha un costo aggiuntivo e parte solo se la chiedi.

## Dati

I piani sono in un file SQLite nel volume Docker `business-plan_dati`. Dal riepilogo puoi scaricare una copia di ogni piano e ricaricarla.

Se lo stesso piano è aperto in due schede, l'app se ne accorge e chiede quale copia tenere.

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/shared/schema/` | Struttura del piano: `sezioni.ts` definisce campi, tipi, etichette e valori iniziali; `migrazioni.ts` le versioni del formato salvato |
| `src/shared/dominio/modello/` | Calcolo economico a 36 mesi, un file per argomento: gestione, prestito, IVA, imposte, dilazioni |
| `src/shared/dominio/` | Scenari e punti di rottura, regole (`regole/`), verifiche per proseguire, soglie |
| `src/shared/contenuti/` | Suggerimenti pronti ed esempio inventato |
| `src/web/` | Interfaccia: una vista per passo (`viste/`), componenti, stato, salvataggio, consulente |
| `src/server/` | Server Node.js, archivio SQLite, collegamento a Claude |
| `test/unit/` | Conti confrontati con il foglio di calcolo, regole, schema, salvataggio, server |
| `test/e2e/` | Prove nel browser |

`shared` non dipende da `web` né da `server`, e non usa browser o rete.

### Modifiche frequenti

- **Un campo in un elenco**: aggiungilo in `sezioni.ts` e in `larghezze.ts`. Modulo, validazione, tipi e istruzioni del consulente si aggiornano da soli.
- **Una regola**: aggiungi un elemento in `dominio/regole/`, con un `id` che non cambierà più.
- **Un cambio al formato salvato**, come rinominare un campo: aggiungi una migrazione in `migrazioni.ts`.

## Sviluppo

Serve Node.js 24.

| Comando | Cosa fa |
|---|---|
| `npm run build`, poi `npm start` | Prepara l'interfaccia e avvia l'app su <http://localhost:8080> |
| `npm run dev` | Interfaccia con aggiornamento immediato; richiede `npm start` in un altro terminale |
| `npm test` | Test unitari |
| `npm run test:e2e` | Test nel browser, con Chrome installato |
| `npm run typecheck` e `npm run lint` | Controllo dei tipi e dello stile |

`npm start` risponde solo da questo computer. Le variabili `INDIRIZZO` e `HOST_AMMESSI` cambiano dove ascolta e con quali nomi si può raggiungere.

## Prima di metterla in rete

Questa versione è per un solo utente e risponde solo da questo computer. Per pubblicarla servono almeno accesso con password, piani separati per utente, HTTPS e un limite di spesa per il consulente.
