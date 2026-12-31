# Tasks

## 1. Condizione di partenza

- [ ] 1.1 Verificare che la beta di `bro-ai-assistant` sia su npm e riprenda le risposte di Claude in pausa; altrimenti fermarsi qui. Ricontrollare le corrispondenze di design.md sul codice pubblicato e correggerle

## 2. Consulente sulla libreria

- [ ] 2.1 Aggiungere la dipendenza a versione esatta e creare impostazioni e assistente con Claude e programma locale: istruzioni, dati, opzioni, proposte come funzione di lettura. Verificare che i casi di `claude.test.ts` e `local.test.ts` ancora di competenza dell'app passino
- [ ] 2.2 Collegare `conversation.ts` agli eventi e al consenso della libreria. Verificare con i test e2e del consulente, più una risposta di sole proposte e un cambio di piano durante la risposta
- [ ] 2.3 Togliere `@anthropic-ai/sdk` e il codice sostituito, e cancellare all'avvio le voci `bpa-advisor` e `bpa-claude-key`. Verificare che non restino riferimenti e, con un test e2e, che la vecchia chiave sparisca

## 3. Nuovi fornitori

- [ ] 3.1 Aggiungere OpenRouter, OpenAI, Mistral e Gemini alle impostazioni, con destinatario, costo e scelta del modello. Verificare con test e2e su prima apertura, chiave rifiutata, modello e cambio di fornitore
- [ ] 3.2 Ricavare la CSP dalla libreria. Verificare in `delivery.spec.ts` che passino solo le destinazioni elencate e che l'uso normale non generi violazioni
- [ ] 3.3 Aggiungere l'accesso con OpenRouter e il ritorno al piano. Verificare con test e2e su accesso riuscito, negato, codice non richiesto e modifiche non ancora salvate
- [ ] 3.4 Offrire la ricerca web anche con OpenAI e spiegare dove manca. Verificare con un test e2e

## 4. Documenti e verifica finale

- [ ] 4.1 Aggiornare README, testo di benvenuto e `openspec/decisioni.md`. Verificare che nessun testo dica ancora che i dati vanno solo ad Anthropic
- [ ] 4.2 Aggiornare `built-in-ai`, che la libreria oggi non può ospitare: adattarlo o archiviarlo, secondo la scelta della persona. Verificare con `openspec validate --all`
- [ ] 4.3 Eseguire lint, controllo dei tipi, test unitari, e2e e build. Verificare che passino tutti e annotare in design.md il peso reale
- [ ] 4.4 Provare con chiavi vere, inserite dalla persona, almeno OpenRouter con accesso, OpenAI, Claude con ricerca web e un modello locale: una domanda, una proposta accettata, un'interruzione. Annotare in design.md modelli ed esiti
