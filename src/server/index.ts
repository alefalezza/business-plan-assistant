/* Avvio del server. */
import { creaApp } from './app.ts';
import { creaArchivio } from './archivio.ts';
import { leggiConfigurazione } from './configurazione.ts';
import { creaConsulente } from './consulente/rispondi.ts';

const { indirizzo, porta, hostAmmessi, cartellaDati, cartellaWeb, modello, chiaveApi, indirizzoApi } =
  leggiConfigurazione();

const archivio = creaArchivio(cartellaDati);
const consulente = chiaveApi ? creaConsulente({ apiKey: chiaveApi, baseURL: indirizzoApi, modello }) : null;
const server = creaApp({ archivio, consulente, modello, cartellaWeb, hostAmmessi });

server.listen(porta, indirizzo, () =>
  console.log(
    `Assistente business plan pronto su ${indirizzo}:${porta}. Consulente IA: ${consulente ? modello : 'non attivo'}`,
  ),
);

for (const segnale of ['SIGTERM', 'SIGINT'] as const)
  process.on(segnale, () => {
    server.closeAllConnections();
    server.close(() => {
      archivio.chiudi();
      process.exit(0);
    });
  });
