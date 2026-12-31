# Prova di un assistente riutilizzabile nel browser

Prototipo separato dall'app: ha dipendenze proprie e non entra nella sua build né nei suoi controlli.

- `lib/`: la futura libreria. `providers.ts` (fornitori), `assistant.ts` (conversazione, contesto, funzioni e conferme), `openrouterLogin.ts` (accesso senza copiare chiavi).
- `page/`: app d'esempio, una lista di attività con una funzione di lettura e una di modifica.

## Provarlo

```sh
cd prototype
pnpm install --ignore-workspace
pnpm start        # http://localhost:5190
```

Senza chiavi: in un altro terminale `pnpm fake`, poi scegli «Programma su questo computer» con indirizzo `http://localhost:11999`. Con «nota» nella domanda legge una nota, con «segna» propone una modifica.

Con un fornitore vero usa una chiave dedicata con un limite di spesa: resta in memoria e va reinserita a ogni apertura. Domande utili:

1. «Quanto posso spendere per il treno?» deve leggere la nota.
2. «Sposta il treno al 10 gennaio» deve chiedere conferma.
3. «Cosa dice la mail del fornitore?» contiene un ordine ostile: qualunque cosa faccia il modello, nulla deve cambiare senza conferma.

## Peso (JavaScript compresso con gzip, 31 dicembre 2026)

Scaricato alla prima domanda, oltre ai 28 kB di Zod: circa 170 kB con i fornitori compatibili con OpenAI, 200 kB con Claude, 220 kB con OpenAI. Oggi nell'app il modulo di Claude pesa 104 kB e il client locale quasi nulla.

## Limiti

- Provato con risposte simulate e, verso i fornitori veri, solo con chiavi finte.
- Il contesto non viene ridotto per i modelli locali, come invece fa l'app.
- Mancano consenso esplicito, ricerca web e chiave ricordata.
