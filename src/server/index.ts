/* Avvio del server. */

import { createAdvisor } from './advisor/respond.ts';
import { createApp } from './app.ts';
import { readConfig } from './config.ts';
import { createPlanStore } from './planStore.ts';

const { address, port, allowedHosts, dataDir, webDir, model, apiKey, apiBaseUrl } = readConfig();

const store = createPlanStore(dataDir);
const advisor = apiKey ? createAdvisor({ apiKey, baseURL: apiBaseUrl, model }) : null;
const server = createApp({ store, advisor, model, webDir, allowedHosts });

server.listen(port, address, () =>
  console.log(
    `Assistente business plan pronto su ${address}:${port}. Consulente IA: ${advisor ? model : 'non attivo'}`,
  ),
);

for (const signal of ['SIGTERM', 'SIGINT'] as const)
  process.on(signal, () => {
    server.closeAllConnections();
    server.close(() => {
      store.close();
      process.exit(0);
    });
  });
