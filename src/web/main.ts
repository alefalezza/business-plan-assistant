/* Avvio dell'app nel browser. */
import './stile.css';
import { render } from 'lit-html';
import { pianoDiEsempio } from '../shared/contenuti/esempio.ts';
import { ePasso } from '../shared/passi.ts';
import type { StatoServer } from '../shared/protocollo.ts';
import { leggiPiano, type Piano } from '../shared/schema/piano.ts';
import type { App } from './app.ts';
import { creaGrafico } from './componenti/grafico.ts';
import { creaConversazione } from './consulente/conversazione.ts';
import { seguiConversazione } from './consulente/pannello.ts';
import { apiPiani, caricaPiani } from './salvataggio/api.ts';
import { creaCoda } from './salvataggio/coda.ts';
import { creaAvvisi } from './stato/avvisi.ts';
import { creaStore } from './stato/store.ts';
import { pagina } from './viste/pagina.ts';

const ULTIMO_APERTO = 'bpa-ultimo';

/** La memoria del browser può essere bloccata: in quel caso si apre il piano più recente. */
const ultimoAperto = () => {
  try {
    return localStorage.getItem(ULTIMO_APERTO);
  } catch {
    return null;
  }
};
const ricorda = (id: string) => {
  try {
    localStorage.setItem(ULTIMO_APERTO, id);
  } catch {}
};

const passoDaIndirizzo = () => {
  const ancora = location.hash.slice(1);
  return ePasso(ancora) ? ancora : 'idea';
};

const attivaConsulente = async ({ conversazione }: App) => {
  const risposta = await fetch('/api/stato');
  const stato: StatoServer = await risposta.json();
  if (stato.ia) conversazione.configura(stato.modello);
};

const avvia = async () => {
  const radice = document.getElementById('app') as HTMLElement;
  let app: App | null = null;
  const ridisegna = () => {
    const corrente = app;
    if (!corrente) return;
    document.body.classList.toggle('chat', corrente.conversazione.aperta);
    seguiConversazione(() => render(pagina(corrente), radice));
  };

  const coda = creaCoda({ trasporto: apiPiani, alCambio: ridisegna });
  let salvati: Piano[] = [];
  let caricati = true;
  try {
    salvati = (await caricaPiani()).map(({ piano, versione }) => {
      const letto = leggiPiano(piano);
      coda.registra(letto.id, versione);
      return letto;
    });
  } catch (errore) {
    console.error(errore);
    caricati = false;
  }

  const ultimo = ultimoAperto();
  const iniziale = salvati.find((p) => p.id === ultimo) ?? salvati[0] ?? pianoDiEsempio();
  const store = creaStore({ coda, iniziale, piani: salvati, ricorda });
  const avvisi = creaAvvisi(ridisegna);
  const conversazione = creaConversazione({ store, avvisi, ridisegna });
  app = { store, avvisi, conversazione, grafico: creaGrafico(ridisegna), ridisegna };

  const cambiaPasso = () => {
    store.vaiA(passoDaIndirizzo());
    const navigazione = document.getElementById('nav');
    const corrente = navigazione?.querySelector<HTMLElement>('[aria-current]');
    if (navigazione && corrente) navigazione.scrollLeft = corrente.offsetLeft - 60;
    const inizio = document.querySelector<HTMLElement>('.lay')?.offsetTop ?? 0;
    if (scrollY > inizio) scrollTo(0, inizio);
  };
  store.ascolta(ridisegna);
  addEventListener('hashchange', cambiaPasso);
  addEventListener('beforeunload', (e) => {
    if (coda.allaChiusura()) e.preventDefault();
  });
  cambiaPasso();
  if (!caricati)
    avvisi.mostra(
      'Non riesco a leggere i piani salvati: controlla che l’app sia avviata e ricarica la pagina.',
    );
  // Se il consulente non risponde, il resto dell'app funziona lo stesso.
  await attivaConsulente(app).catch(console.error);
};

void avvia();
