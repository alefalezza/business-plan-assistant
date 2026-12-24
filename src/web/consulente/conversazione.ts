/* Conversazione con il consulente: domande, risposta in arrivo e proposte da accettare o scartare. */
import { nomePasso } from '../../shared/passi.ts';
import type { EventoConsulente, RichiestaConsulente } from '../../shared/protocollo.ts';
import { MAX_MESSAGGI, type Messaggio, type Piano } from '../../shared/schema/piano.ts';
import { leggiPropostaDelModello, type Proposta } from '../../shared/schema/proposte.ts';
import { SEZIONI, type SezioneGenerale } from '../../shared/schema/sezioni.ts';
import type { Avvisi } from '../stato/avvisi.ts';
import type { Store } from '../stato/store.ts';
import { applicaProposta } from './applica.ts';
import { APPROFONDIMENTI, type Azione } from './azioni.ts';
import { chiediAlConsulente } from './flusso.ts';
import { sintesiRisultati } from './sintesiRisultati.ts';

/** Messaggi precedenti inviati al modello. */
const MEMORIA = 20;
const NON_RISPONDE = 'Il consulente non ha risposto. Controlla la connessione e riprova.';

interface Risposta {
  piano: Piano;
  interruzione: AbortController;
  testo: string;
  fase: string;
}
interface Dipendenze {
  store: Store;
  avvisi: Avvisi;
  ridisegna: () => void;
  /** Come si parla con il server: sostituibile nei test. */
  chiedi?: typeof chiediAlConsulente;
}

const RISPOSTE = { ok: 'accettata', no: 'scartata' };
const riassumiProposta = (p: Proposta) => {
  const nome = ('n' in p.voce && p.voce.n) || p.riferimento;
  return `${p.azione} ${p.sezione} ${nome} (${p.st ? RISPOSTE[p.st] : 'in attesa'})`;
};
const perIlModello = ({ r, t, prop }: Messaggio) => ({
  ruolo: r === 'u' ? ('user' as const) : ('assistant' as const),
  testo: prop.length ? `${t}\n[Proposte: ${prop.map(riassumiProposta).join('; ')}]` : t,
});

export const creaConversazione = ({
  store,
  avvisi,
  ridisegna,
  chiedi: contatta = chiediAlConsulente,
}: Dipendenze) => {
  let modello: string | null = null;
  let aperta = false;
  let bozza = '';
  let cercaSulWeb = false;
  let inArrivo: Risposta | null = null;

  const preparaRichiesta = (piano: Piano, web: boolean): RichiestaConsulente => {
    const { chat, ...resto } = piano;
    return {
      web,
      passo: nomePasso(store.passo),
      piano: resto,
      risultati: sintesiRisultati(store.risultati),
      aperti: store.puntiAperti().map((e) => e.titolo),
      messaggi: chat.slice(-MEMORIA).map(perIlModello),
    };
  };

  /** Aggiorna la risposta con un evento; ritorna il messaggio d'errore, se c'è. */
  const ricevi = (evento: EventoConsulente, risposta: Risposta, messaggio: Messaggio): string | undefined => {
    switch (evento.tipo) {
      case 'testo':
        risposta.testo += evento.dato;
        risposta.fase = '';
        break;
      case 'fase':
        risposta.fase = evento.dato;
        break;
      case 'proposte':
        messaggio.prop.push(...evento.dato.map(leggiPropostaDelModello).filter((p) => p !== null));
        break;
      case 'fonte':
        if (!messaggio.fonti.some((f) => f.url === evento.dato.url)) messaggio.fonti.push(evento.dato);
        break;
      case 'errore':
        return evento.dato;
    }
    return undefined;
  };

  const chiedi = async (domanda: string, web = cercaSulWeb) => {
    const testo = domanda.trim();
    if (inArrivo || !testo) return;
    const { piano } = store;
    const richiestaDellaPersona: Messaggio = { r: 'u', t: testo, prop: [], fonti: [] };
    const messaggio: Messaggio = { r: 'a', t: '', prop: [], fonti: [] };
    const risposta: Risposta = {
      piano,
      interruzione: new AbortController(),
      testo: '',
      fase: 'Sto leggendo il piano.',
    };
    const { signal } = risposta.interruzione;
    inArrivo = risposta;
    aperta = true;
    store.modifica(piano, () => piano.chat.push(richiestaDellaPersona));

    let errore: string | undefined;
    try {
      for await (const evento of contatta(preparaRichiesta(piano, web), signal)) {
        errore = ricevi(evento, risposta, messaggio) ?? errore;
        ridisegna();
      }
    } catch {
      if (!signal.aborted) errore = NON_RISPONDE;
    }

    messaggio.t = risposta.testo.trim();
    inArrivo = null;
    // Si salva il piano della domanda, anche se nel frattempo ne è stato aperto un altro.
    store.modifica(piano, () => {
      if (messaggio.t || messaggio.prop.length) piano.chat.push(messaggio);
      else {
        // Domanda senza risposta: torna nel campo di testo.
        piano.chat = piano.chat.filter((m) => m !== richiestaDellaPersona);
        bozza ||= testo;
      }
      piano.chat = piano.chat.slice(-MAX_MESSAGGI);
    });
    if (errore) avvisi.mostra(errore);
  };

  /** Inserisce una proposta nel piano aperto e ritorna la funzione per annullare. */
  const inserisci = (piano: Piano, proposta: Proposta) => {
    const annulla = applicaProposta(piano, proposta);
    if (!annulla) return null;
    proposta.st = 'ok';
    return () => {
      delete proposta.st;
      annulla();
    };
  };

  return {
    get attiva() {
      return modello !== null;
    },
    get modello() {
      return modello;
    },
    get aperta() {
      return aperta;
    },
    get occupata() {
      return inArrivo !== null;
    },
    /** Risposta in arrivo per il piano aperto. */
    get inArrivo() {
      return inArrivo?.piano === store.piano ? inArrivo : null;
    },
    get bozza() {
      return bozza;
    },
    get cercaSulWeb() {
      return cercaSulWeb;
    },

    configura(nome: string) {
      modello = nome;
      ridisegna();
    },
    mostra(visibile: boolean) {
      aperta = visibile;
      ridisegna();
    },
    scrivi(testo: string) {
      bozza = testo;
    },
    impostaWeb(valore: boolean) {
      cercaSulWeb = valore;
    },
    invia() {
      if (inArrivo || !bozza.trim()) return;
      const domanda = bozza;
      bozza = '';
      void chiedi(domanda);
    },
    chiedi,
    esegui: ({ richiesta, web }: Azione) => chiedi(richiesta, web || cercaSulWeb),
    approfondisci: (sezione: SezioneGenerale, nome: string) =>
      chiedi(
        `Approfondiamo “${nome || 'senza nome'}” (${SEZIONI[sezione].nome}). ${APPROFONDIMENTI[sezione]} Alla fine proponi come aggiornare la voce.`,
      ),
    ferma: () => inArrivo?.interruzione.abort(),

    svuota() {
      const { piano } = store;
      const prima = piano.chat;
      if (inArrivo || !prima.length) return;
      store.modifica(piano, () => {
        piano.chat = [];
      });
      avvisi.mostra('Conversazione cancellata.', () =>
        store.modifica(piano, () => {
          piano.chat = [...prima, ...piano.chat];
        }),
      );
    },

    accetta(proposte: Proposta[]) {
      const { piano } = store;
      let annullamenti: (() => void)[] = [];
      store.modifica(piano, () => {
        annullamenti = proposte.map((p) => inserisci(piano, p)).filter((f) => f !== null);
      });
      if (!annullamenti.length) {
        avvisi.mostra('La voce da aggiornare non esiste più nel piano.');
        return;
      }
      avvisi.mostra(
        proposte.length === 1 ? 'Inserita nel piano.' : `${annullamenti.length} proposte inserite nel piano.`,
        () =>
          store.modifica(piano, () => {
            for (const annulla of annullamenti.reverse()) annulla();
          }),
      );
    },
    scarta: (proposta: Proposta) =>
      store.modifica(store.piano, () => {
        proposta.st = 'no';
      }),
  };
};
export type Conversazione = ReturnType<typeof creaConversazione>;
