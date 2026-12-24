/* Le tre verifiche per proseguire: criteri letti dal piano, scelta finale alla persona. */
import { eur, has, nf, num } from './formati.js';

/** Primo mese dello scenario in cui si supera la perdita massima, oppure null. */
export const meseLimite = (P, R, scenario = 'worst') =>
  R.ok && P.ob.perdita !== null
    ? (R[scenario].righe.find((x) => x.perdita > P.ob.perdita + 0.5)?.m ?? null)
    : null;

/** Imprevisti del worst case che, da soli, portano la cassa sotto zero. */
export const imprevistiFatali = (R) => (R.ok && R.base.min >= 0 ? R.singoli.filter((x) => x.min < 0) : []);

/**
 * Soglia per fermarsi. Nel worst case peggiora tutto insieme: non si chiede che la cassa basti,
 * ma che una soglia scritta prima scatti in tempo e non scatti per errore nel caso base.
 */
export const uscita = (P, R) => {
  if (!R.ok) return { ok: false, serve: false, testo: 'Soglia per fermarsi ancora da valutare.' };
  const { fermo, piano } = P.sc,
    limite = meseLimite(P, R),
    mese = (s) => (fermo === null ? null : (R[s].righe.find((x) => x.cassa < fermo)?.m ?? null)),
    scatta = mese('worst'),
    falso = mese('base');
  if (R.worst.min >= 0 && !limite)
    return {
      ok: true,
      serve: false,
      scatta,
      testo: 'Anche se va male tutto insieme, la cassa basta e resti entro la perdita massima.',
    };
  const manca =
    fermo === null
      ? 'Se va male tutto insieme il piano non regge: scrivi sotto quale cassa ti fermi.'
      : fermo < 0
        ? 'La soglia per fermarti deve essere almeno zero.'
        : falso
          ? `La soglia di ${eur(fermo)} scatta anche nel caso base, al mese ${falso}: abbassala.`
          : limite && (!scatta || scatta > limite)
            ? `La soglia di ${eur(fermo)} ${scatta ? `scatta al mese ${scatta}` : 'non scatta'}, ma superi la perdita massima già al mese ${limite}: alzala.`
            : !has(piano, 30)
              ? `La soglia di ${eur(fermo)} scatta in tempo, al mese ${scatta}. Scrivi cosa fai quando la raggiungi.`
              : '';
  return {
    ok: !manca,
    serve: true,
    scatta,
    testo:
      manca || `Se va male tutto insieme, la soglia di ${eur(fermo)} ti ferma in tempo, al mese ${scatta}.`,
  };
};

/** Ogni verifica: k chiave, s passo, t titolo, criteri [superato, testo], no dove tornare se non regge. */
export const verifiche = (P, R) => {
  const { m, f, ver } = P,
    { base: B } = R,
    limiteBase = meseLimite(P, R, 'base'),
    fatali = imprevistiFatali(R),
    stop = uscita(P, R),
    critiche = P.crit.filter((x) => x.n.trim()),
    deboli = critiche.filter((x) => !x.q.trim() || x.e == 'Ipotesi');
  const imprevisti = !R.ok
    ? [false, 'Imprevisti ancora da calcolare.']
    : [
        B.min >= 0 && !fatali.length,
        B.min < 0
          ? 'Prima di provare gli imprevisti, la cassa deve bastare nel caso base.'
          : fatali.length
            ? `Da solo basta a finire la cassa: ${fatali.map((x) => x.nome.toLowerCase()).join(', ')}.`
            : 'Presi uno alla volta, gli imprevisti del worst case non fanno finire la cassa.',
      ];
  const perdita =
    P.ob.perdita === null
      ? [false, 'Perdita massima da indicare nel passo Idea.']
      : !R.ok
        ? [false, 'Perdita possibile ancora da calcolare.']
        : [
            !limiteBase,
            limiteBase
              ? `Già nel caso base superi la perdita massima di ${eur(P.ob.perdita)} al mese ${limiteBase}.`
              : `Nel caso base resti entro la perdita massima di ${eur(P.ob.perdita)}.`,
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
              `Risultato della prova: ${m.esito === null ? 'da inserire' : nf.format(m.esito)}, soglia ${nf.format(m.soglia)}.${m.esito !== null && m.stop !== null && m.esito <= m.stop ? ' Hai raggiunto la soglia per fermarti.' : ''}`,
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
        imprevisti,
        perdita,
        [stop.ok, stop.testo],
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
