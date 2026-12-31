# Proposal

## Why

Il consulente funziona solo con Claude o con un programma locale: chi ha un account OpenAI, OpenRouter, Mistral o Gemini non lo può usare. `bro-ai-assistant`, la libreria comune ai progetti bro, risolve lo stesso problema per più app, con le stesse regole di sicurezza. Usarla qui evita di mantenere due volte fornitori, chiavi e consenso.

**Stato: in attesa** della prima beta di `bro-ai-assistant` su npm. La libreria ha il proprio change, `create-assistant-library`, nel suo repository.

## What Changes

- Il consulente usa `bro-ai-assistant` per fornitori, chiave, consenso e conversazione con il modello. Pannello, schede delle proposte e conversazione salvata nel piano restano dell'app.
- Si aggiungono OpenRouter, OpenAI, Mistral e Gemini a Claude e al programma locale.
- Con OpenRouter si può accedere con il proprio account, senza copiare una chiave.
- La ricerca web è disponibile anche con OpenAI.
- **BREAKING**: fornitore, chiave e consenso vanno impostati di nuovo. La vecchia chiave di Claude, se ricordata, viene cancellata dal browser.
- La pagina può collegarsi a quattro destinazioni in più, in un elenco chiuso.

Fuori da questo change: modifiche alla libreria, il suo pannello React, più chiavi conservate insieme, accesso con l'abbonamento ChatGPT, passaggio manuale con copia e incolla.

## Capabilities

### New Capabilities

Nessuna: ciò che la libreria garantisce è specificato nel suo repository.

### Modified Capabilities

- `advisor-providers`: la scelta comprende i nuovi fornitori, la verifica vale per tutti, si aggiunge l'accesso con OpenRouter.
- `advisor-privacy`: chiave legata al suo fornitore, chiave OpenRouter mai ricordata, nuove destinazioni ammesse.

## Impact

- `src/web/advisor/`: spariscono `settings.ts`, `stream.ts`, `protocol.ts` e quasi tutto `providers/`; cambiano `conversation.ts`, `settingsView.tsx`, `panel.tsx`, `actions.ts`; restano istruzioni, contesto ridotto e strumento delle proposte
- `build/page.ts`: destinazioni ricavate da `bro-ai-assistant/providers`
- Dipendenze: entra `bro-ai-assistant` a versione esatta, esce `@anthropic-ai/sdk`
- Copia per l'uso senza rete più grande di circa 160 kB compressi, per tutti: comprende ogni file dell'app
- Testi di benvenuto, README e `openspec/decisioni.md`
- `built-in-ai`, in attesa, andrà ripensato: la libreria esclude i modelli eseguiti dal browser
