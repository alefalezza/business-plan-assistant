/* Le tre verifiche per proseguire: criteri letti dal piano, scelta finale alla persona. */
import { euro, formattaIntero, haTesto, numero } from '../formati.ts';
import type { Passo } from '../passi.ts';
import { conNome, type Piano } from '../schema/piano.ts';
import type { Risultati } from './analisi.ts';
import { INTERVISTE_MINIME, LETTORI_MINIMI, PAGANTI_MINIMI } from './soglie.ts';
import { imprevistiFatali, meseOltrePerdita, valutaUscita } from './uscita.ts';

export interface Criterio {
  superato: boolean;
  testo: string;
}
export type ChiaveVerifica = keyof Piano['ver'];
export interface Verifica {
  chiave: ChiaveVerifica;
  passo: Passo;
  titolo: string;
  criteri: Criterio[];
  /** Dove tornare se la verifica non regge. */
  seNonRegge: { passo: Passo; testo: string };
  superata: boolean;
}

const criterio = (superato: boolean, testo: string): Criterio => ({ superato, testo });

const criterioProva = ({ soglia, esito, stop }: Piano['m']) => {
  if (!(numero(soglia) > 0) || soglia === null) return criterio(false, 'Soglia della prova da fissare.');
  const daFermarsi = esito !== null && stop !== null && esito <= stop;
  return criterio(
    esito !== null && esito >= soglia,
    `Risultato della prova: ${esito === null ? 'da inserire' : formattaIntero(esito)}, soglia ${formattaIntero(soglia)}.${daFermarsi ? ' Hai raggiunto la soglia per fermarti.' : ''}`,
  );
};

const criteriDomanda = ({ m }: Piano) => [
  criterio(
    numero(m.interviste) >= INTERVISTE_MINIME,
    `Potenziali clienti ascoltati: ${formattaIntero(numero(m.interviste))} su almeno ${INTERVISTE_MINIME}.`,
  ),
  criterioProva(m),
  criterio(
    numero(m.paganti) >= PAGANTI_MINIMI,
    `Clienti che hanno pagato o prenotato: ${formattaIntero(numero(m.paganti))} su almeno ${PAGANTI_MINIMI}.`,
  ),
];

const criterioCassa = ({ calcolabili, base }: Risultati) => {
  if (!calcolabili) return criterio(false, 'Prezzo e volumi da compilare.');
  return base.cassaMinima >= 0
    ? criterio(true, 'Nel caso base, finanziamenti compresi, la cassa non va mai sotto zero.')
    : criterio(
        false,
        `Nel caso base mancano ${euro(base.capitaleMancante)} al mese ${base.meseCassaMinima}.`,
      );
};

const criterioUtile = ({ calcolabili, base }: Risultati) =>
  calcolabili && base.primoAnnoInUtile
    ? criterio(true, `Il caso base è in utile dall’anno ${base.primoAnnoInUtile}.`)
    : criterio(false, 'Nel caso base nessun utile entro il terzo anno.');

const criterioImprevisti = (risultati: Risultati) => {
  if (!risultati.calcolabili) return criterio(false, 'Imprevisti ancora da calcolare.');
  if (risultati.base.cassaMinima < 0)
    return criterio(false, 'Prima di provare gli imprevisti, la cassa deve bastare nel caso base.');
  const fatali = imprevistiFatali(risultati);
  return fatali.length
    ? criterio(
        false,
        `Da solo basta a finire la cassa: ${fatali.map((x) => x.leva.nome.toLowerCase()).join(', ')}.`,
      )
    : criterio(true, 'Presi uno alla volta, gli imprevisti del worst case non fanno finire la cassa.');
};

const criterioPerdita = (piano: Piano, risultati: Risultati) => {
  const massima = piano.ob.perdita;
  if (massima === null) return criterio(false, 'Perdita massima da indicare nel passo Idea.');
  if (!risultati.calcolabili) return criterio(false, 'Perdita possibile ancora da calcolare.');
  const mese = meseOltrePerdita(piano, risultati, 'base');
  return mese
    ? criterio(false, `Già nel caso base superi la perdita massima di ${euro(massima)} al mese ${mese}.`)
    : criterio(true, `Nel caso base resti entro la perdita massima di ${euro(massima)}.`);
};

const criteriConti = (piano: Piano, risultati: Risultati) => {
  const uscita = valutaUscita(piano, risultati);
  return [
    criterioCassa(risultati),
    criterioUtile(risultati),
    criterioImprevisti(risultati),
    criterioPerdita(piano, risultati),
    criterio(uscita.superata, uscita.testo),
  ];
};

const criterioRisposte = (piano: Piano) => {
  const critiche = conNome(piano.crit);
  if (!critiche.length) return criterio(false, 'Nessuna critica annotata.');
  const deboli = critiche.filter((x) => !x.q.trim() || x.e === 'Ipotesi');
  return deboli.length
    ? criterio(
        false,
        `Critiche senza una risposta basata su un fatto o una stima: ${deboli.length} su ${critiche.length}.`,
      )
    : criterio(true, 'Ogni critica ha una risposta basata su un fatto o una stima.');
};

const criteriCritiche = (piano: Piano) => {
  const lettori = numero(piano.ver.critiche.n);
  const conRichiesta = haTesto(piano.f.richiesta, 20);
  return [
    criterio(
      lettori >= LETTORI_MINIMI,
      `Persone che hanno criticato il piano: ${formattaIntero(lettori)} su almeno ${LETTORI_MINIMI}.`,
    ),
    criterioRisposte(piano),
    criterio(conRichiesta, conRichiesta ? 'La richiesta è scritta.' : 'Richiesta da scrivere in una frase.'),
  ];
};

export const valutaVerifiche = (piano: Piano, risultati: Risultati): Verifica[] =>
  (
    [
      {
        chiave: 'domanda',
        passo: 'mercato',
        titolo: 'Verifica 1. C’è domanda?',
        criteri: criteriDomanda(piano),
        seNonRegge: { passo: 'idea', testo: 'torna all’idea e cambia cliente, offerta o soluzione' },
      },
      {
        chiave: 'conti',
        passo: 'scenari',
        titolo: 'Verifica 2. I conti reggono?',
        criteri: criteriConti(piano, risultati),
        seNonRegge: {
          passo: 'economico',
          testo: 'torna al piano economico e rivedi offerta, prezzi, costi e scelte tra fare o comprare',
        },
      },
      {
        chiave: 'critiche',
        passo: 'validazione',
        titolo: 'Verifica 3. Regge alle critiche?',
        criteri: criteriCritiche(piano),
        seNonRegge: {
          passo: 'riepilogo',
          testo: 'correggi i passi criticati, rileggi il riepilogo e fallo rileggere',
        },
      },
    ] satisfies Omit<Verifica, 'superata'>[]
  ).map((v) => ({ ...v, superata: v.criteri.every((c) => c.superato) }));
