/* Analisi del piano: tre scenari, imprevisti presi uno alla volta, punti di rottura e peso delle leve. */
import { calc } from './modello.js';
import { num } from './formati.js';

/** Leve: chiave, nome, verso del peggioramento, limite cercato, unità. */
export const LEVE = [
  ['p', 'Prezzo', -1, 100, '%'],
  ['v', 'Volumi', -1, 100, '%'],
  ['g', 'Velocità di crescita', -1, 100, '%'],
  ['cv', 'Costi variabili', 1, 300, '%'],
  ['f', 'Spese fisse e personale', 1, 300, '%'],
  ['i', 'Investimenti', 1, 300, '%'],
  ['d', 'Ritardo dell’avvio', 1, 24, ' mesi'],
  ['gg', 'Giorni in più per incassare', 1, 90, ' giorni'],
];

/** Primo peggioramento intero di una sola leva che porta la cassa sotto zero, oppure null. */
export const rottura = (eco, [k, , verso, limite, unita]) => {
  const rotto = (x) => calc(eco, { [k]: verso * x }).min < 0,
    passo = unita == '%' ? 10 : 1;
  for (let x = passo; x <= limite; x += passo)
    if (rotto(x)) {
      let y = x - passo + 1;
      while (y < x && !rotto(y)) y++;
      return verso * y;
    }
  return null;
};

export const risultati = (P) => {
  const { eco, sc } = P,
    base = calc(eco, {});
  let rotture, peso;
  return {
    base,
    worst: calc(eco, sc.worst),
    best: calc(eco, sc.best),
    ok: eco.linee.some((l) => num(l.p) > 0 && num(l.v) > 0),
    /** Ogni variazione del worst case applicata da sola. */
    singoli: LEVE.filter(([k]) => num(sc.worst[k])).map(([k, nome, , , unita]) => {
      const r = calc(eco, { [k]: sc.worst[k] });
      return { k, nome, unita, valore: sc.worst[k], min: r.min, neg: r.neg };
    }),
    // Calcoli più lunghi: solo quando servono.
    get rotture() {
      return (rotture ??= LEVE.map((l) => ({ k: l[0], nome: l[1], unita: l[4], valore: rottura(eco, l) })));
    },
    /** Cassa minima persa se una leva peggiora del 10%, dalla più pesante. */
    get peso() {
      return (peso ??= LEVE.filter((l) => l[4] == '%')
        .map(([k, nome, verso]) => ({ k, nome, perdita: base.min - calc(eco, { [k]: verso * 10 }).min }))
        .sort((a, b) => b.perdita - a.perdita));
    },
  };
};
