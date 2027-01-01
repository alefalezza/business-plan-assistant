# Decisioni: app solo nel browser

Il 27 dicembre 2026 sono state approvate tutte le scelte proposte. In seguito si è deciso che l'app, non ancora in uso, non deve essere compatibile con le versioni precedenti, e che l'indirizzo di pubblicazione si imposta con una variabile d'ambiente.

| # | Domanda | Scelta | Se cambia |
|---|---|---|---|
| 1 | Eliminiamo del tutto server e Docker? | Sì | `static-pwa` pubblica solo file statici: tornare al server richiede un nuovo change |
| 2 | A quale indirizzo pubblichiamo? | Variabile d'ambiente `PUBLIC_URL`, letta dalla build | Cambiando indirizzo i piani non seguono: si ricaricano dal file |
| 3 | Claude chiamato dal browser con la chiave della persona? | Sì, ricordata solo a richiesta | `browser-advisor` resta con i soli modelli locali |
| 4 | Il file scaricato contiene la conversazione con il consulente? | Sì, con la possibilità di escluderla | Una riga in `plan-files` |
| 5 | Serve un file cifrato con password? | No: file in chiaro | Nuovo change; password persa significa piano perso |
| 6 | Serve il salvataggio continuo su un file del disco? | No: scaricamento a mano | Nuovo change; funziona solo su Chrome, Edge e simili |
| 7 | Il modello locale può stare su un altro computer della rete? | No: solo su questo | `browser-advisor` deve permettere collegamenti a qualunque indirizzo |
| 8 | Teniamo `built-in-ai` in attesa dell'italiano? | Sì, fermo alla prima attività | Si elimina il change |
| 9 | Ci sono piani veri nel volume Docker? | No: nessuna copia dal server | |
