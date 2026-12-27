# Proposal

## Why

Chrome offre ai siti un modello che gira sul dispositivo, attraverso la Prompt API (`LanguageModel`): niente chiavi, niente costi e nessun dato in rete. Sarebbe il consulente più riservato per chi non vuole installare nulla.

**Stato: in attesa.** Al 27 dicembre 2026 l'italiano non è tra le lingue supportate. Il change definisce che cosa fare quando lo sarà e si può archiviare senza realizzarlo se la situazione non cambia. Dipende da `browser-advisor`.

## What Changes

- Un nuovo fornitore «Modello integrato nel browser», indicato come sperimentale.
- Compare solo se il browser dichiara di poter usare l'italiano su quel dispositivo.
- Il modello, che occupa diversi gigabyte, si scarica solo a richiesta e con l'avanzamento visibile.
- Le proposte si ottengono con una risposta vincolata a uno schema JSON.

Fuori da questo change: traduzione automatica dall'italiano, uso su telefoni, modelli eseguiti dall'app con WebGPU.

## Capabilities

### New Capabilities

- `built-in-ai`: uso del modello integrato nel browser come fornitore del consulente.

### Modified Capabilities

Nessuna: rispetta `advisor-providers` e `advisor-privacy` così come sono.

## Impact

- `src/web/advisor/`: un nuovo fornitore e una voce nella scelta
- Nessuna nuova dipendenza di produzione
