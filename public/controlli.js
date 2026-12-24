/* Regole di validazione. Ogni riga: passo, condizione superata, 1 = critico, titolo, cosa fare. */
import { CAT } from './dati.js';
import { eur, n1, num, has } from './formati.js';
/* CONTROLLI: ogni riga è una regola verificabile. grave = blocca, attenzione = da chiarire */
export const controlli = (P, R) => {
  const c = [],
    a = (s, ok, g, t, d) => c.push({ s, ok: !!ok, g, t, d }),
    { f, m, eco } = P,
    B = R.base,
    W = R.worst;
  a('idea', has(f.idea), 1, 'Idea non descritta', 'Spiegala in una frase: cosa offri, a chi, dove.');
  a(
    'idea',
    has(f.problema, 30),
    1,
    'Problema poco chiaro',
    'Descrivi una situazione concreta che il cliente vive oggi.',
  );
  a(
    'idea',
    has(f.soluzione, 30),
    0,
    'Soluzione da precisare',
    'Scrivi cosa riceve il cliente e come risolve il problema.',
  );
  a(
    'idea',
    has(f.differenza, 30),
    0,
    'Manca il motivo per scegliere te',
    'Indica una differenza che un concorrente non può copiare subito.',
  );
  a('idea', has(f.ricavo), 0, 'Modello di ricavo assente', 'Scrivi chi paga, per cosa e quando.');
  a(
    'mercato',
    has(f.cliente, 30),
    1,
    'Cliente troppo generico',
    'Indica chi è, dove si trova e cosa usa oggi.',
  );
  a(
    'mercato',
    num(m.potenziali) > 0,
    0,
    'Numero di clienti potenziali assente',
    'Stimalo dalla tua zona o dal tuo settore, e annota la fonte.',
  );
  const co = P.comp.filter((x) => x.n.trim()),
    cq = co.filter((x) => !x.q.trim());
  a(
    'mercato',
    co.length >= 2,
    0,
    'Pochi concorrenti analizzati',
    'Indicane almeno due. Anche “fare da sé” è un concorrente.',
  );
  a(
    'mercato',
    !cq.length,
    0,
    'Manca il confronto con un concorrente',
    cq.map((x) => x.n).join(', ') + '. Scrivi perché un cliente sceglierebbe te.',
  );
  a(
    'mercato',
    num(m.interviste) >= 10,
    0,
    'Poche conversazioni con i clienti',
    `Ne hai ${num(m.interviste)}. Arriva almeno a 10 prima di investire.`,
  );
  a(
    'mercato',
    num(m.paganti) >= 1,
    1,
    'Nessuno ha ancora pagato',
    'Cerca un preordine, un acconto o una vendita di prova.',
  );
  if (R.ok && num(m.potenziali) && num(m.freq)) {
    const q = (B.picco / m.freq / m.potenziali) * 100;
    a(
      'mercato',
      q <= 10,
      q > 30 ? 1 : 0,
      `Il piano richiede il ${n1.format(q)}% dei clienti potenziali`,
      'Sopra il 10% serve una prova solida. Riduci i volumi o allarga il mercato.',
    );
  }
  const as = P.asset.filter((x) => x.n.trim()),
    mc = CAT.filter((k) => !as.some((x) => x.c == k)),
    da = as.filter((x) => x.i == '3' && x.s != 'Disponibile');
  a(
    'asset',
    as.length >= 3,
    1,
    'Pochi asset elencati',
    'Indicane almeno tre: competenze, contatti, denaro, strumenti.',
  );
  a(
    'asset',
    mc.length <= 1,
    0,
    'Aree senza asset',
    `Non hai indicato nulla per: ${mc.join(', ').toLowerCase()}.`,
  );
  a(
    'asset',
    !da.length,
    0,
    'Asset indispensabili ancora da ottenere',
    da.map((x) => x.n).join(', ') + '. Stabilisci costo e data.',
  );
  const op = P.opp.filter((x) => x.n.trim()),
    on = op.filter((x) => x.i * x.p >= 12 && x.e == 'Nessuna');
  a(
    'opportunita',
    op.length >= 2,
    0,
    'Poche opportunità',
    'Elencane almeno due per poter scegliere la priorità.',
  );
  a(
    'opportunita',
    op.some((x) => x.e != 'Nessuna'),
    0,
    'Opportunità senza prove',
    'Cerca almeno un indizio per la più importante.',
  );
  a('opportunita', !on.length, 0, 'Opportunità importante senza prove', on.map((x) => x.n).join(', '));
  a(
    'opportunita',
    op.every((x) => x.q.trim()),
    0,
    'Opportunità senza un’azione',
    op
      .filter((x) => !x.q.trim())
      .map((x) => x.n)
      .join(', ') + '. Scrivi come la cogli.',
  );
  const ri = P.risk.filter((x) => x.n.trim()),
    hr = ri.filter((x) => x.i * x.p >= 12 && !x.q.trim()),
    rc = ['Mercato', 'Operativo', 'Finanziario', 'Normativo'].filter((k) => !ri.some((x) => x.c == k));
  a('rischi', ri.length >= 3, 1, 'Pochi rischi elencati', 'Un piano con meno di tre rischi è incompleto.');
  a('rischi', !hr.length, 1, 'Rischio alto senza contromisura', hr.map((x) => x.n).join(', '));
  a(
    'rischi',
    !rc.length,
    0,
    'Tipi di rischio non valutati',
    `Controlla anche: ${rc.join(', ').toLowerCase()}.`,
  );
  a('economico', R.ok, 1, 'Mancano prezzo o volumi', 'Compila almeno una linea di ricavo.');
  if (R.ok) {
    const bad = eco.linee.filter((l) => num(l.p) > 0 && num(l.p) <= num(l.cv));
    a(
      'economico',
      !bad.length,
      1,
      'Vendi in perdita',
      `Il prezzo non copre il costo variabile: ${bad.map((l) => l.n || 'linea senza nome').join(', ')}.`,
    );
    a(
      'economico',
      eco.linee.every((l) => !num(l.p) || l.cv !== null),
      0,
      'Costo variabile non indicato',
      'Se è davvero zero, scrivi 0.',
    );
    a(
      'economico',
      eco.pers.some((x) => num(x.l) > 0),
      0,
      'Nessun costo per il personale',
      'Conta anche il tuo compenso, altrimenti il piano sembra migliore di com’è.',
    );
    a(
      'economico',
      eco.fissi.some((x) => num(x.e) > 0),
      0,
      'Nessuna spesa fissa',
      'Controlla sede, utenze, marketing, commercialista e assicurazioni.',
    );
    const senzaOre = B.righe.filter((r) => r.ore > r.oreDisp + 0.01);
    a(
      'economico',
      !senzaOre.length || !eco.pers.some((x) => num(x.h) > 0),
      0,
      'Mancano ore di lavoro',
      senzaOre.length
        ? `Dal mese ${senzaOre[0].m} servono più ore di quelle disponibili. Aggiungi personale o riduci i volumi: i conti non lo correggono.`
        : '',
    );
    const md = eco.mob.filter((x) => x.n.trim() && x.s == 'Da decidere'),
      mc = eco.mob.filter((x) => x.n.trim() && x.s == 'Esterno' && x.c == 'Sì');
    a(
      'economico',
      !md.length,
      0,
      'Fare o comprare: scelta aperta',
      `${md.map((x) => x.n).join(', ')}. Finché non scegli, il costo non è nei conti.`,
    );
    a(
      'economico',
      !mc.length,
      0,
      'Affidi ad altri il cuore del business',
      `${mc.map((x) => x.n).join(', ')}. Valuta come mantenere controllo e competenze.`,
    );
    a(
      'economico',
      B.min >= 0,
      1,
      'La cassa non basta nel caso base',
      `Mancano ${eur(B.manca)} al mese ${B.minM}.`,
    );
    a('economico', B.utile, 1, 'Nessun utile in 36 mesi', 'Rivedi prezzo, margine o costi fissi.');
    const fm = (B.anni[0].pers + B.anni[0].fissi) / 12;
    a(
      'economico',
      B.min >= fm * 2,
      0,
      'Riserva di cassa sottile',
      `Al minimo restano ${eur(B.min)}. Due mesi di spese fisse e personale sono ${eur(fm * 2)}.`,
    );
    a(
      'economico',
      eco.linee.every((l) => !(num(l.g) > 0) || num(l.max) > 0),
      0,
      'Crescita senza un limite',
      'Indica il volume massimo che puoi servire.',
    );
    if (num(m.prezzoConc) > 0) {
      const mp = Math.min(...eco.linee.filter((l) => num(l.p)).map((l) => l.p));
      a(
        'economico',
        mp <= m.prezzoConc * 1.2,
        0,
        'Prezzo sopra i concorrenti',
        `Il tuo prezzo più basso è ${n1.format(mp)} €, il loro ${n1.format(m.prezzoConc)} €. Serve una differenza che lo giustifichi.`,
      );
    }
    a(
      'scenari',
      W.min >= 0,
      1,
      'Il worst case resta senza cassa',
      `Servono ${eur(W.manca)} in più, oppure un piano di riduzione dei costi.`,
    );
    a(
      'scenari',
      W.utile,
      0,
      'Nel worst case non c’è utile',
      'Decidi prima in quale mese ti fermi o cambi rotta.',
    );
  }
  const de = P.dec.filter((x) => x.n.trim()),
    dp = de.filter((x) => x.s != 'Presa'),
    dq = de.filter((x) => x.s == 'Presa' && !x.q.trim());
  a(
    'decisioni',
    de.length > 0,
    0,
    'Nessuna decisione registrata',
    'Annota le scelte importanti e il motivo: ti serviranno quando le cose cambiano.',
  );
  a('decisioni', !dp.length, 0, 'Decisioni ancora aperte', dp.map((x) => x.n).join(', '));
  a('decisioni', !dq.length, 0, 'Decisione senza motivo', dq.map((x) => x.n).join(', '));
  const hy = P.hyp.filter((x) => x.n.trim()),
    hk = hy.filter((x) => x.i == '3' && x.s != 'Confermata'),
    hs = hy.filter((x) => x.s == 'Smentita');
  a(
    'validazione',
    hy.length >= 3,
    0,
    'Poche ipotesi scritte',
    'Elenca almeno tre cose che devono essere vere perché il piano funzioni.',
  );
  a(
    'validazione',
    hy.every((x) => x.q.trim() && x.k.trim()),
    0,
    'Ipotesi senza prova o senza soglia',
    'Per ognuna scrivi come la verifichi e il risultato atteso.',
  );
  a(
    'validazione',
    hy.length && !hk.length,
    0,
    'Ipotesi decisive non confermate',
    hk.map((x) => x.n).join(', ') || 'Segna quali sono decisive.',
  );
  a(
    'validazione',
    !hs.length,
    1,
    'Ipotesi smentita',
    hs.map((x) => x.n).join(', ') + '. Aggiorna il piano di conseguenza.',
  );
  return c;
};
