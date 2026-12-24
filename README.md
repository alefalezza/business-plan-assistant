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

## Struttura

| Percorso | Contenuto |
|---|---|
| `public/modello.js` | Calcolo economico: conto economico, cassa, scenari, fare o comprare |
| `public/analisi.js` | Scenari, imprevisti presi uno alla volta, punti di rottura, peso delle leve |
| `public/controlli.js` | Regole che segnalano punti deboli e mancanti |
| `public/verifiche.js` | Le tre verifiche per proseguire: domanda, conti, critiche |
| `public/dati.js` | Struttura del piano, suggerimenti pronti, esempio inventato |
| `public/consulente.js` | Pannello del consulente e proposte da accettare |
| `public/app.js` | Schermate ed eventi |
| `server/` | Server Node.js, archivio SQLite, collegamento a Claude |
| `test/` | Verifica che i conti coincidano con il foglio di calcolo |

Test, con Node.js 24: `npm test`.

## Prima di metterla in rete

Questa versione è per un solo utente e risponde solo da questo computer. Per pubblicarla servono almeno accesso con password, piani separati per utente, HTTPS e un limite di spesa per il consulente.
