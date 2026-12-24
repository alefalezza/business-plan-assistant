/*
 * Modello economico a 36 mesi. Funzione pura, usata dal browser e dai test.
 * Segue il foglio "modello-economico-business-plan.xlsx" (scheda "Regole di calcolo").
 * Importi in euro senza IVA, percentuali scritte come numeri (10 = 10%).
 */
export const MESI = 36;

const n = (x) => Number(x) || 0;
const somma = (a, f) => a.reduce((t, x) => t + f(x), 0);

/** Quota di un saldo aperto dopo `giorni`, letta sugli ultimi tre mesi. */
const saldo = (serie, i, giorni) =>
  [0, 1, 2].reduce((t, k) => t + (serie[i - k] || 0) * Math.max(0, Math.min(1, giorni / 30 - k)), 0);

/** Alternativa "Interno" o "Esterno" di una voce fare o comprare, nella forma usata dal calcolo. */
const alternativa = (x, scelta) =>
  scelta == 'Interno'
    ? { ...x, inv: x.mi, avvio: 0, fisso: x.mf, unita: x.mu }
    : { ...x, inv: 0, avvio: x.ba, fisso: x.bf, unita: x.bu };

const collegata = (x, linea, i) =>
  x.col == 'Prodotti'
    ? linea.c != 'Servizio'
    : x.col == 'Servizi'
      ? linea.c == 'Servizio'
      : /^Linea /.test(x.col || '')
        ? x.col == `Linea ${i + 1}`
        : true;

/** Costo in 36 mesi di un'alternativa: uscite di cassa e costo economico, senza imposte e interessi. */
export function costoAlternativa(eco, x, scelta, scenario) {
  const conto = (mob) =>
    calc({ ...eco, mob }, scenario).righe.reduce(
      (t, r) => ({
        cassa: t.cassa + r.spesa + r.fissi + r.vr,
        economico: t.economico + r.amm + r.fissi + r.vr,
      }),
      { cassa: 0, economico: 0 },
    );
  const con = conto([{ ...x, s: scelta }]),
    senza = conto([]);
  return { cassa: con.cassa - senza.cassa, economico: con.economico - senza.economico };
}

/** Quantità mensile oltre la quale conviene l'interno, oppure null se non c'è un punto di pari costo. */
export function indifferenza(x) {
  const q = (n(x.mf) + n(x.mi) / ((n(x.an) || 5) * 12) - n(x.bf)) / (n(x.bu) - n(x.mu));
  return isFinite(q) && q > 0 ? q : null;
}

export function calc(eco, scenario = {}) {
  const s = { p: 0, v: 0, g: 0, cv: 0, f: 0, i: 0, d: 0, gg: 0, ...scenario };
  const k = (x) => 1 + n(x) / 100;
  const apertura = Math.max(1, Math.round(n(eco.open) || 1)) + Math.round(n(s.d));
  const pesi = Array.from({ length: 12 }, (_, i) => (eco.stag?.[i] == null ? 100 : n(eco.stag[i])));
  const media = somma(pesi, (x) => x) / 12 || 1;
  const primoMese = (Number(String(eco.data || '').slice(5, 7)) || 1) - 1;
  const cap = n(eco.cap),
    fin = n(eco.fin),
    r = n(eco.tasso) / 1200,
    pre = Math.max(0, Math.round(n(eco.pre))),
    rate = Math.max(1, Math.round(n(eco.mesi) || 60) - pre),
    rata = r ? (fin * r) / (1 - Math.pow(1 + r, -rate)) : fin / rate;
  // Fare o comprare: entra nei conti solo l'opzione scelta.
  const scelte = (eco.mob || [])
    .filter((x) => x.s == 'Interno' || x.s == 'Esterno')
    .map((x) => alternativa(x, x.s));
  const beni = [...eco.inv, ...scelte.map((x) => ({ e: x.inv, da: x.da, an: x.an }))].map((b) => ({
    e: n(b.e) * k(s.i),
    da: Math.max(1, n(b.da) || 1),
    vita: Math.max(1, (n(b.an) || 5) * 12),
  }));

  const righe = [],
    ricavi = [],
    acquisti = [],
    daPagare = {};
  let cassa = 0,
    debito = fin,
    perdite = 0,
    crediti = 0,
    debiti = 0,
    senzaFondi = 0;

  for (let m = 1; m <= MESI; m++) {
    const y = Math.floor((m - 1) / 12),
      stag = pesi[(primoMese + m - 1) % 12] / media,
      prezzi = Math.pow(k(eco.infp), y),
      costi = Math.pow(k(eco.infc), y);
    let vol = 0,
      ric = 0,
      vr = 0,
      ore = 0;
    const volumi = eco.linee.map(() => 0);
    if (m >= apertura)
      for (const [i, l] of eco.linee.entries()) {
        // Con meno volumi scende anche il massimo; con più volumi la capacità non cambia.
        const max = n(l.max) > 0 ? n(l.max) * Math.min(1, k(s.v)) : Infinity;
        const g0 = n(l.g) / 100,
          g = g0 < 0 ? g0 * (2 - k(s.g)) : g0 * k(s.g);
        const base = Math.min(max, n(l.v) * k(s.v) * Math.pow(1 + g, m - apertura));
        const q = Math.max(0, Math.min(max, base * stag));
        volumi[i] = q;
        ore += q * n(l.h);
        vol += q;
        ric += q * n(l.p) * k(s.p) * prezzi;
        vr += q * n(l.cv) * k(s.cv) * costi;
      }
    for (const x of scelte)
      if (m >= (n(x.da) || 1)) {
        const unita = somma(
          eco.linee.map((l, i) => (collegata(x, l, i) ? volumi[i] : 0)),
          (v) => v,
        );
        vr += unita * (x.qt == null ? 1 : n(x.qt)) * n(x.unita) * k(s.cv) * costi;
      }
    const oreDisp = somma(
      eco.pers.filter((x) => m >= (n(x.da) || 1)),
      (x) => n(x.h),
    );
    const com = (ric * n(eco.comm)) / 100;
    const attivi = (a, f) =>
      somma(
        a.filter((x) => m >= (n(x.da) || 1)),
        f,
      ) *
      k(s.f) *
      costi;
    const pers = attivi(eco.pers, (x) => (n(x.q) * n(x.l) * k(x.o)) / 12);
    const avvii = somma(
      scelte.filter((x) => (n(x.da) || 1) == m),
      (x) => n(x.avvio) * k(s.i),
    );
    const fissi = attivi(eco.fissi, (x) => n(x.e)) + attivi(scelte, (x) => n(x.fisso)) + avvii;
    const amm = somma(
      beni.filter((b) => m >= b.da && m < b.da + b.vita),
      (b) => b.e / b.vita,
    );
    const spesa =
      somma(
        beni.filter((b) => b.da == m),
        (b) => b.e,
      ) + (m == 1 ? n(eco.scorta) * k(s.i) : 0);

    const int = m > 1 ? debito * r : 0;
    const quota = m > pre + 1 && debito > 0.005 ? Math.min(debito, rata - int) : 0;
    debito -= quota;

    const mol = ric - vr - com - pers - fissi,
      ebt = mol - amm - int;

    ricavi.push(ric);
    acquisti.push(vr);
    const cr = saldo(ricavi, m - 1, n(eco.gcli) + n(s.gg)),
      de = saldo(acquisti, m - 1, n(eco.gfor));
    const gestione = mol - (cr - crediti) + (de - debiti);
    crediti = cr;
    debiti = de;

    const riga = {
      m,
      vol,
      ric,
      vr,
      com,
      pers,
      fissi,
      mol,
      amm,
      int,
      quota,
      ebt,
      tax: 0,
      spesa,
      ore,
      oreDisp,
    };
    if (m % 12 == 0) {
      // Imposte dell'anno: registrate a fine anno, pagate l'anno dopo.
      const anno = [...righe.slice(m - 12), riga];
      const utile = somma(anno, (x) => x.ebt),
        ebit = somma(anno, (x) => x.mol - x.amm);
      const imponibile = Math.max(0, utile - perdite);
      perdite = Math.max(0, perdite - utile);
      riga.tax =
        eco.regime == 'unica'
          ? (imponibile * n(eco.unica)) / 100
          : (imponibile * n(eco.ires) + Math.max(0, ebit) * n(eco.irap)) / 100;
      daPagare[m + (n(eco.mtax) || 6)] = riga.tax;
    }
    const pagate = daPagare[m] || 0;
    senzaFondi += gestione - pagate - spesa;
    cassa += gestione - pagate - spesa - int - quota + (m == 1 ? cap + fin : 0);
    // Se ti fermi qui: capitale versato più debito residuo, meno la cassa rimasta.
    const perdita = cap + debito - cassa;
    Object.assign(riga, { pagate, netto: riga.ebt - riga.tax, cassa, senzaFondi, debito, perdita });
    righe.push(riga);
  }

  const voci = [
    'vol',
    'ric',
    'vr',
    'com',
    'pers',
    'fissi',
    'mol',
    'amm',
    'int',
    'ebt',
    'tax',
    'netto',
    'quota',
  ];
  const anni = [0, 1, 2].map((y) => {
    const a = righe.slice(y * 12, y * 12 + 12);
    const o = Object.fromEntries(voci.map((c) => [c, somma(a, (x) => x[c])]));
    const margine = o.ric ? (o.ric - o.vr - o.com) / o.ric : 0;
    o.pareggio = margine > 0 ? (o.pers + o.fissi + o.amm + o.int) / margine : null;
    o.cassa = a[11].cassa;
    return o;
  });
  const peggiore = righe.reduce((a, b) => (b.cassa < a.cassa ? b : a));
  let utile = null;
  for (let y = 2; y >= 0 && anni[y].netto > 0; y--) utile = y + 1;
  return {
    righe,
    anni,
    start: cap + fin,
    min: peggiore.cassa,
    minM: peggiore.m,
    neg: righe.find((x) => x.cassa < 0)?.m ?? null,
    manca: Math.max(0, -peggiore.cassa),
    utile, // primo anno da cui il risultato resta positivo
    finale: righe[MESI - 1].cassa,
    perdita: Math.max(0, ...righe.map((x) => x.perdita)), // la più alta nei 36 mesi
    fabbisogno: Math.max(0, -Math.min(...righe.map((x) => x.senzaFondi))),
    picco: Math.max(...righe.map((x) => x.vol)),
  };
}
