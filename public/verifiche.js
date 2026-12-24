/* Le tre verifiche per proseguire: criteri letti dal piano, scelta finale alla persona. */
import { eur, has, nf, num } from './formati.js';

/** Primo mese dello scenario in cui si supera la perdita massima, oppure null. */
export const meseLimite = (P, R, scenario = 'worst') =>
  R.ok && P.ob.perdita !== null
    ? (R[scenario].righe.find((x) => x.perdita > P.ob.perdita + 0.5)?.m ?? null)
    : null;

/** Ogni verifica: k chiave, s passo, t titolo, criteri [superato, testo], no dove tornare se non regge. */
export const verifiche = (P, R) => {
  const { m, f, ver } = P,
    { base: B, worst: W } = R,
    limite = meseLimite(P, R),
    limiteBase = meseLimite(P, R, 'base'),
    piano = has(P.sc.piano, 30),
    critiche = P.crit.filter((x) => x.n.trim()),
    deboli = critiche.filter((x) => !x.q.trim() || x.e == 'Ipotesi');
  const caso = !R.ok
    ? [false, 'Worst case ancora da calcolare.']
    : [
        W.min >= 0 || piano,
        W.min >= 0
          ? 'Nel worst case la cassa non va mai sotto zero.'
          : `Nel worst case la cassa va sotto zero al mese ${W.neg} e arrivano a mancare ${eur(W.manca)} al mese ${W.minM}. ${piano ? 'Hai scritto cosa faresti.' : 'Scrivi cosa faresti.'}`,
      ];
  const perdita =
    P.ob.perdita === null
      ? [false, 'Perdita massima da indicare nel passo Idea.']
      : !R.ok
        ? [false, 'Perdita possibile ancora da calcolare.']
        : [
            !limiteBase && (!limite || piano),
            limiteBase
              ? `Già nel caso base superi la perdita massima di ${eur(P.ob.perdita)} al mese ${limiteBase}.`
              : limite
                ? `Nel worst case superi la perdita massima di ${eur(P.ob.perdita)} al mese ${limite}. ${piano ? 'Controlla che il piano scatti prima.' : 'Scrivi cosa faresti prima di quel mese.'}`
                : `Anche nel worst case resti entro la perdita massima di ${eur(P.ob.perdita)}.`,
          ];
  return [
    {
      k: 'domanda',
      s: 'mercato',
      t: 'Verifica 1. C’è domanda?',
      criteri: [
        [
          num(m.interviste) >= 10,
          `Potenziali clienti ascoltati: ${nf.format(num(m.interviste))} su almeno 10.`,
        ],
        m.soglia > 0
          ? [
              m.esito !== null && m.esito >= m.soglia,
              `Risultato della prova: ${m.esito === null ? 'da inserire' : nf.format(m.esito)}, soglia ${nf.format(m.soglia)}.`,
            ]
          : [false, 'Soglia della prova da fissare.'],
        [
          num(m.paganti) >= 1,
          `Clienti che hanno pagato o prenotato: ${nf.format(num(m.paganti))} su almeno 1.`,
        ],
      ],
      no: ['idea', 'torna all’idea e cambia cliente, offerta o soluzione'],
    },
    {
      k: 'conti',
      s: 'scenari',
      t: 'Verifica 2. I conti reggono?',
      criteri: [
        R.ok
          ? [
              B.min >= 0,
              B.min >= 0
                ? 'Nel caso base, finanziamenti compresi, la cassa non va mai sotto zero.'
                : `Nel caso base mancano ${eur(B.manca)} al mese ${B.minM}.`,
            ]
          : [false, 'Prezzo e volumi da compilare.'],
        [
          R.ok && !!B.utile,
          R.ok && B.utile
            ? `Il caso base è in utile dall’anno ${B.utile}.`
            : 'Nel caso base nessun utile entro il terzo anno.',
        ],
        caso,
        perdita,
      ],
      no: [
        'economico',
        'torna al piano economico e rivedi offerta, prezzi, costi e scelte tra fare o comprare',
      ],
    },
    {
      k: 'critiche',
      s: 'validazione',
      t: 'Verifica 3. Regge alle critiche?',
      criteri: [
        [
          num(ver.critiche.n) >= 3,
          `Persone che hanno criticato il piano: ${nf.format(num(ver.critiche.n))} su almeno 3.`,
        ],
        [
          critiche.length > 0 && !deboli.length,
          !critiche.length
            ? 'Nessuna critica annotata.'
            : deboli.length
              ? `Critiche senza una risposta basata su un fatto o una stima: ${deboli.length} su ${critiche.length}.`
              : 'Ogni critica ha una risposta basata su un fatto o una stima.',
        ],
        [
          has(f.richiesta, 20),
          has(f.richiesta, 20) ? 'La richiesta è scritta.' : 'Richiesta da scrivere in una frase.',
        ],
      ],
      no: ['riepilogo', 'correggi i passi criticati, rileggi il riepilogo e fallo rileggere'],
    },
  ].map((x) => ({ ...x, ...ver[x.k], ok: x.criteri.every(([ok]) => ok) }));
};
