# Tasks

## 1. Colori

- [x] 1.1 Salvare fuori dal repository le schermate attuali di dashboard, dieci passi e consulente, a 1300 e 390 pixel, in chiaro e in scuro; verificare che siano tutte presenti
- [x] 1.2 Scrivere il test unitario che calcola i contrasti dalle variabili di `style.css`, nei due temi; verificare che fallisca abbassando un colore
- [x] 1.3 Applicare la palette di design.md, con le nuove `--accink` e `--warn`, e sostituire i colori fissi rimasti; verificare che il test dei contrasti passi e che in `src/web` non restino i vecchi azzurro e arancione di marchio (`#4fb3e8`, `#17517a`, `#ff7a1a`)
- [x] 1.4 Assegnare a `--acc` comandi principali, fuoco e conteggi, e a `--warn` i punti da completare; verificare sulle schermate dei due temi che nessun colore caldo compaia senza un avviso
- [x] 1.5 Dare ai campi il bordo salvia e a caselle e scelte il verde dei comandi; verificare con il test dei contrasti nei due temi

## 2. Logo e nome

- [x] 2.1 Creare `components/logo.tsx` e usarlo nelle testate di dashboard e progetto; verificare con test nel browser che il nome compaia una sola volta per i lettori di schermo e che a 390 pixel la pagina non scorra in orizzontale
- [x] 2.2 Cambiare il nome in titolo e manifest senza toccare gli identificatori interni; verificare con i test esistenti su archivio e file, e con uno che importa un file con il formato attuale
- [x] 2.3 Ricavare il nome mostrato da `name` in `package.json`, per testata, titolo e manifest; verificare che cambiandolo cambino tutti e tre
- [x] 2.4 Ridisegnare i comandi in testata con icone e «Consulente IA» in evidenza; verificare a 390 pixel che siano interi e conservino il nome per i lettori di schermo

## 3. Icone e file

- [x] 3.1 Correggere `favicon.svg` (spazio dei nomi, riquadro, variante scura), collegarla in `index.html` ed eliminare `icon.svg`; verificare con un test nel browser che si carichi come immagine
- [x] 3.2 Rigenerare le tre icone PNG; verificare dimensioni, simbolo intero nel cerchio della versione ritagliabile e test sull'installazione
- [x] 3.3 Aggiornare i colori del manifest e i due `theme-color`; verificare che la build li contenga
- [x] 3.4 Correggere `logo-h.svg` e `logo-v.svg`, spostarli in `docs/logo/`, aggiornare nome e logo nel README; verificare che si aprano come immagini e che non siano in `dist/`

## 4. Verifica finale

- [x] 4.1 Confrontare le schermate con quelle iniziali; verificare che a parte colori, logo e nome la disposizione sia la stessa, compreso il PDF di stampa
- [x] 4.2 Eseguire lint, tipi, test unitari e nel browser, uso senza rete compreso; verificare che passino tutti
