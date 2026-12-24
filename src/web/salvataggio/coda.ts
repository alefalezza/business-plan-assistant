/*
 * Salvataggio automatico. Ogni piano ha la sua attesa, il suo invio e i suoi nuovi tentativi:
 * un errore su un piano non blocca gli altri e non viene dimenticato cambiando piano.
 */
import type { Piano } from '../../shared/schema/piano.ts';
import { ErroreConflitto, type PianoRemoto, type TrasportoPiani } from './api.ts';

export type StatoSalvataggio = 'salvato' | 'in corso' | 'errore' | 'conflitto';

interface Elemento {
  /** Come deve essere sul server; null se va eliminato. */
  piano: Piano | null;
  /** Versione del server da cui partono le modifiche; zero se non c'è ancora. */
  versione: number;
  daInviare: boolean;
  inCorso: boolean;
  errore: boolean;
  conflitto: PianoRemoto | null;
  timer: ReturnType<typeof setTimeout> | null;
}
interface Opzioni {
  trasporto: TrasportoPiani;
  alCambio: () => void;
  /** Pausa dopo l'ultima modifica, in millisecondi. */
  ritardo?: number;
  nuovoTentativo?: number;
}

export const creaCoda = ({ trasporto, alCambio, ritardo = 600, nuovoTentativo = 5000 }: Opzioni) => {
  const elementi = new Map<string, Elemento>();

  const elemento = (id: string) => {
    let e = elementi.get(id);
    if (!e) {
      e = {
        piano: null,
        versione: 0,
        daInviare: false,
        inCorso: false,
        errore: false,
        conflitto: null,
        timer: null,
      };
      elementi.set(id, e);
    }
    return e;
  };

  const programma = (id: string, attesa: number) => {
    const e = elemento(id);
    if (e.timer) clearTimeout(e.timer);
    e.timer = setTimeout(() => invia(id), attesa);
  };

  const invia = async (id: string, allaChiusura = false): Promise<void> => {
    const e = elemento(id);
    if (e.timer) clearTimeout(e.timer);
    e.timer = null;
    if (!e.daInviare || e.inCorso || e.conflitto) return;
    e.daInviare = false;
    e.inCorso = true;
    try {
      if (e.piano) e.versione = await trasporto.salva(e.piano, e.versione, allaChiusura);
      else {
        await trasporto.elimina(id, allaChiusura);
        e.versione = 0;
      }
      e.errore = false;
    } catch (errore) {
      e.daInviare = true;
      if (errore instanceof ErroreConflitto && e.piano) e.conflitto = errore.attuale;
      else e.errore = true;
    }
    e.inCorso = false;
    // Modifiche arrivate durante l'invio, oppure un invio non riuscito.
    if (e.daInviare && !e.conflitto && !e.timer) programma(id, e.errore ? nuovoTentativo : 0);
    alCambio();
  };

  const segna = (id: string, piano: Piano | null, attesa: number) => {
    const e = elemento(id);
    e.piano = piano;
    e.daInviare = true;
    if (!piano) e.conflitto = null;
    programma(id, attesa);
  };

  return {
    /** Registra la versione di un piano appena letto dal server. */
    registra(id: string, versione: number) {
      elemento(id).versione = versione;
    },
    salva: (piano: Piano) => segna(piano.id, piano, ritardo),
    elimina: (id: string) => segna(id, null, 0),
    /** Invia subito ciò che è in attesa. */
    svuota: () => Promise.all([...elementi.keys()].map((id) => invia(id))),

    /** Stato di tutti i salvataggi; un conflitto conta solo per il piano aperto. */
    stato(idAperto: string): StatoSalvataggio {
      const tutti = [...elementi.values()];
      if (elementi.get(idAperto)?.conflitto) return 'conflitto';
      if (tutti.some((e) => e.errore)) return 'errore';
      return tutti.some((e) => !e.conflitto && (e.daInviare || e.inCorso)) ? 'in corso' : 'salvato';
    },

    /** Tiene la copia locale: il prossimo invio sostituisce quella del server. */
    tieniLocale(id: string) {
      const e = elemento(id);
      if (!e.conflitto) return;
      e.versione = e.conflitto.versione;
      e.conflitto = null;
      programma(id, 0);
    },
    /** Rinuncia alle modifiche locali e ritorna la copia del server. */
    prendiRemoto(id: string): unknown {
      const e = elemento(id);
      if (!e.conflitto) return null;
      const { piano, versione } = e.conflitto;
      Object.assign(e, { versione, conflitto: null, daInviare: false, errore: false });
      return piano;
    },

    /** Ultimo invio mentre la pagina si chiude. Ritorna vero se qualcosa rischia di andare perso. */
    allaChiusura(): boolean {
      const aRischio = [...elementi.values()].some(
        (e) =>
          e.daInviare &&
          (e.errore || e.inCorso || !!e.conflitto || (e.piano && !trasporto.inviabileAllaChiusura(e.piano))),
      );
      for (const id of elementi.keys()) void invia(id, true);
      return aRischio;
    },
  };
};
export type Coda = ReturnType<typeof creaCoda>;
