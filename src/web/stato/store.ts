/*
 * Stato dell'app: i piani, quello aperto e il passo corrente.
 * Ogni modifica passa da `modifica`, che salva il piano, ricalcola i risultati e avvisa l'interfaccia.
 */
import { analizza, type Risultati } from '../../shared/dominio/analisi.ts';
import { applicaRegole, type Esito } from '../../shared/dominio/regole/index.ts';
import { type Verifica, valutaVerifiche } from '../../shared/dominio/verifiche.ts';
import type { Passo } from '../../shared/passi.ts';
import { leggiPiano, type Piano } from '../../shared/schema/piano.ts';
import type { Coda } from '../salvataggio/coda.ts';

interface Derivati {
  risultati: Risultati;
  verifiche: Verifica[];
  esiti: Esito[];
}
interface Opzioni {
  coda: Coda;
  iniziale: Piano;
  /** Piani già salvati. */
  piani?: readonly Piano[];
  /** Ricorda il piano aperto per la prossima visita. */
  ricorda?: (id: string) => void;
}

export const creaStore = ({ coda, iniziale, piani: salvati = [], ricorda = () => {} }: Opzioni) => {
  const piani = new Map([...salvati, iniziale].map((p) => [p.id, p]));
  const ascoltatori = new Set<() => void>();
  let aperto = iniziale;
  let passo: Passo = 'idea';
  let derivati: Derivati | null = null;

  const avvisa = () => {
    for (const f of ascoltatori) f();
  };
  const calcola = () => {
    if (!derivati) {
      const risultati = analizza(aperto);
      const verifiche = valutaVerifiche(aperto, risultati);
      derivati = { risultati, verifiche, esiti: applicaRegole(aperto, risultati, undefined, verifiche) };
    }
    return derivati;
  };
  const apri = (piano: Piano) => {
    piani.set(piano.id, piano);
    aperto = piano;
    derivati = null;
    ricorda(piano.id);
    avvisa();
  };
  const salva = (piano: Piano) => {
    piano.upd = Date.now();
    coda.salva(piano);
  };

  return {
    get piano() {
      return aperto;
    },
    get passo() {
      return passo;
    },
    get risultati() {
      return calcola().risultati;
    },
    get verifiche() {
      return calcola().verifiche;
    },
    get esiti() {
      return calcola().esiti;
    },
    get salvataggio() {
      return coda.stato(aperto.id);
    },
    /** Dal modificato più di recente. */
    get piani() {
      return [...piani.values()].sort((a, b) => b.upd - a.upd);
    },
    /** Regole non superate, prima le critiche. */
    puntiAperti(delPasso?: Passo) {
      const aperti = calcola().esiti.filter((e) => !e.superata && (!delPasso || e.passo === delPasso));
      return [
        ...aperti.filter((e) => e.gravita === 'critico'),
        ...aperti.filter((e) => e.gravita !== 'critico'),
      ];
    },

    ascolta(f: () => void) {
      ascoltatori.add(f);
    },
    vaiA(nuovo: Passo) {
      passo = nuovo;
      avvisa();
    },
    apri,
    /** Aggiunge un piano nuovo o importato, lo apre e lo salva. */
    aggiungi(piano: Piano) {
      apri(piano);
      salva(piano);
      avvisa();
    },
    /** Cambia un piano, anche se non è quello aperto. Un piano eliminato cambia solo in memoria. */
    modifica(piano: Piano, cambia: () => void) {
      cambia();
      if (piani.get(piano.id) === piano) salva(piano);
      if (piano === aperto) derivati = null;
      avvisa();
    },
    /** Elimina il piano aperto e ne apre un altro. Ritorna la funzione per annullare. */
    elimina(alternativa: () => Piano) {
      const eliminato = aperto;
      const salvato = eliminato.upd > 0;
      piani.delete(eliminato.id);
      if (salvato) coda.elimina(eliminato.id);
      apri([...piani.values()].sort((a, b) => b.upd - a.upd)[0] ?? alternativa());
      return () => {
        apri(eliminato);
        if (salvato) salva(eliminato);
        avvisa();
      };
    },
    risolviConflitto(tieni: 'locale' | 'remoto') {
      if (tieni === 'locale') coda.tieniLocale(aperto.id);
      else {
        const remoto = coda.prendiRemoto(aperto.id);
        // Lo stesso oggetto resta valido per chi lo sta usando, per esempio una risposta in arrivo.
        if (remoto) Object.assign(aperto, leggiPiano(remoto));
        derivati = null;
      }
      avvisa();
    },
  };
};
export type Store = ReturnType<typeof creaStore>;
