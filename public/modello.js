/*
 * Modello economico a 36 mesi. Funzione pura, usata dal browser e dai test.
 * Segue il foglio "modello-economico-business-plan.xlsx" (scheda "Regole di calcolo").
 * Importi in euro senza IVA: con il regime "no" i costi si intendono IVA inclusa. Percentuali scritte come numeri (10 = 10%).
 */
export const MESI = 36;

/* IVA: interessi di chi versa ogni trimestre e acconto di dicembre (metodo storico o previsionale). */
const INTERESSI_TRIMESTRALI = 0.01,
  ACCONTO_DICEMBRE = 0.88;
/** Mesi di attesa tra la fine del trimestre solare e il versamento: maggio, agosto, novembre, marzo. */
const ATTESA_TRIMESTRE = { 3: 2, 6: 2, 9: 2, 12: 3 };
/* Acconti delle imposte: due rate, nel mese del saldo e al mese 11 dell'anno del piano. */
const PRIMA_RATA = 0.5,
  MESE_SECONDA_RATA = 11;

const n = (x) => Number(x) || 0;
const somma = (a, f) => a.reduce((t, x) => t + f(x), 0);

/** Quota di un saldo aperto dopo `giorni`, letta sugli ultimi tre mesi. */
const saldo = (serie, i, giorni) =>
  [0, 1, 2].reduce((t, k) => t + (serie[i - k] || 0) * Math.max(0, Math.min(1, giorni / 30 - k)), 0);

/** Alternativa "Interno" o "Esterno" di una voce fare o comprare, nella forma usata dal calcolo. */
const alternativa = (x, scelta) =>
  scelta == 'Interno'
    ? { ...x, inv: x.mi, avvio: 0, fisso: x.mf, unita: x.mu, ivaCorrente: x.im, ivaAvvio: x.ib }
    : { ...x, inv: 0, avvio: x.ba, fisso: x.bf, unita: x.bu, ivaCorrente: x.ib, ivaAvvio: x.ib };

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
  const conIva = eco.iva == 'mese' || eco.iva == 'trim',
    aliquota = (x) => (conIva ? n(x) / 100 : 0);
  // Fare o comprare: entra nei conti solo l'opzione scelta.
  const scelte = (eco.mob || [])
    .filter((x) => x.s == 'Interno' || x.s == 'Esterno')
    .map((x) => alternativa(x, x.s));
  const beni = [...eco.inv, ...scelte.map((x) => ({ e: x.inv, da: x.da, an: x.an, iva: x.ivaAvvio }))].map(
    (b) => ({
      e: n(b.e) * k(s.i),
      da: Math.max(1, n(b.da) || 1),
      vita: Math.max(1, (n(b.an) || 5) * 12),
      iva: aliquota(b.iva),
    }),
  );

  const righe = [],
    incassi = [], // ricavi e acquisti con IVA, per i giorni di incasso e pagamento
    acquisti = [],
    versamenti = Array(MESI + 5).fill(0);
  let debito = fin,
    perdite = 0,
    crediti = 0,
    debiti = 0,
    saldoIva = 0, // IVA del periodo; negativa se c'è un credito da riportare
    dicembre = 0,
    posizione = 0;

  for (let m = 1; m <= MESI; m++) {
    const y = Math.floor((m - 1) / 12),
      stag = pesi[(primoMese + m - 1) % 12] / media,
      prezzi = Math.pow(k(eco.infp), y),
      costi = Math.pow(k(eco.infc), y);
    let vol = 0,
      ric = 0,
      vr = 0,
      ivaVendite = 0,
      ivaVariabili = 0,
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
        const incasso = q * n(l.p) * k(s.p) * prezzi,
          costo = q * n(l.cv) * k(s.cv) * costi;
        ric += incasso;
        vr += costo;
        ivaVendite += incasso * aliquota(l.iv);
        ivaVariabili += costo * aliquota(l.iq);
      }
    for (const x of scelte)
      if (m >= (n(x.da) || 1)) {
        const unita = somma(
          eco.linee.map((l, i) => (collegata(x, l, i) ? volumi[i] : 0)),
          (v) => v,
        );
        const costo = unita * (x.qt == null ? 1 : n(x.qt)) * n(x.unita) * k(s.cv) * costi;
        vr += costo;
        ivaVariabili += costo * aliquota(x.ivaCorrente);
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
    const avvii = (f) =>
      somma(
        scelte.filter((x) => (n(x.da) || 1) == m),
        (x) => n(x.avvio) * k(s.i) * f(x),
      );
    const fissi = attivi(eco.fissi, (x) => n(x.e)) + attivi(scelte, (x) => n(x.fisso)) + avvii(() => 1);
    const ivaFissi =
      attivi(eco.fissi, (x) => n(x.e) * aliquota(x.iva)) +
      attivi(scelte, (x) => n(x.fisso) * aliquota(x.ivaCorrente)) +
      avvii((x) => aliquota(x.ivaAvvio));
    const amm = somma(
      beni.filter((b) => m >= b.da && m < b.da + b.vita),
      (b) => b.e / b.vita,
    );
    const acquistati = beni.filter((b) => b.da == m),
      scorta = m == 1 ? n(eco.scorta) * k(s.i) : 0;
    const spesa = somma(acquistati, (b) => b.e) + scorta;
    const ivaSpesa = somma(acquistati, (b) => b.e * b.iva) + scorta * aliquota(eco.ivaScorta);

    const int = m > 1 ? debito * r : 0;
    const quota = m > pre + 1 && debito > 0.005 ? Math.min(debito, rata - int) : 0;
    debito -= quota;

    // IVA: liquidazione del periodo, versamento e acconto di dicembre.
    const solare = ((primoMese + m - 1) % 12) + 1,
      ivaMese = ivaVendite - ivaVariabili - ivaFissi - ivaSpesa;
    saldoIva += ivaMese;
    let intIva = 0;
    if (conIva && (eco.iva == 'mese' || solare % 3 == 0)) {
      const dovuta = Math.max(0, saldoIva);
      saldoIva = Math.min(0, saldoIva);
      const attesa = eco.iva == 'mese' ? 1 : ATTESA_TRIMESTRE[solare];
      let acconto = 0;
      if (solare == 12) {
        if (m > 12) acconto = ACCONTO_DICEMBRE * Math.min(dovuta, dicembre);
        dicembre = dovuta;
      }
      if (eco.iva == 'trim') intIva = (dovuta - acconto) * INTERESSI_TRIMESTRALI;
      versamenti[m] += acconto;
      versamenti[m + attesa] += dovuta + intIva - acconto;
    }
    const ivaVersata = versamenti[m];
    posizione += ivaMese + intIva - ivaVersata;

    const mol = ric - vr - com - pers - fissi,
      ebt = mol - amm - int - intIva;

    incassi.push(ric + ivaVendite);
    acquisti.push(vr + ivaVariabili);
    const cr = saldo(incassi, m - 1, n(eco.gcli) + n(s.gg)),
      de = saldo(acquisti, m - 1, n(eco.gfor));
    const gestione =
      mol + ivaVendite - ivaVariabili - ivaFissi - (cr - crediti) + (de - debiti) - ivaSpesa - ivaVersata;
    crediti = cr;
    debiti = de;

    righe.push({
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
      intIva,
      oneri: int + intIva,
      quota,
      ebt,
      tax: 0,
      spesa,
      ivaVersata,
      posizioneIva: posizione, // positiva se devi versare, negativa se sei a credito
      ore,
      oreDisp,
      gestione,
      debito,
    });
  }

  // Imposte dell'anno: registrate a fine anno, pagate con saldo l'anno dopo e due acconti in corso d'anno.
  const imposte = [0, 1, 2].map((y) => {
    const anno = righe.slice(y * 12, y * 12 + 12);
    const utile = somma(anno, (x) => x.ebt),
      ebit = somma(anno, (x) => x.mol - x.amm);
    const imponibile = Math.max(0, utile - perdite);
    perdite = Math.max(0, perdite - utile);
    return (anno[11].tax =
      eco.regime == 'unica'
        ? (imponibile * n(eco.unica)) / 100
        : (imponibile * n(eco.ires) + Math.max(0, ebit) * n(eco.irap)) / 100);
  });
  const acconti = imposte.map((x, y) => (y ? (n(eco.acc) / 100) * Math.min(imposte[y - 1], x) : 0));

  let cassa = cap + fin,
    senzaFondi = 0;
  for (const x of righe) {
    const y = Math.floor((x.m - 1) / 12),
      mese = x.m - y * 12;
    let pagate = 0;
    if (y && mese == (n(eco.mtax) || 6)) pagate += imposte[y - 1] - acconti[y - 1] + acconti[y] * PRIMA_RATA;
    if (y && mese == MESE_SECONDA_RATA) pagate += acconti[y] * (1 - PRIMA_RATA);
    const flusso = x.gestione - pagate - x.spesa;
    senzaFondi += flusso;
    cassa += flusso - x.int - x.quota;
    // Se ti fermi qui: capitale versato, debito residuo e IVA da versare, meno la cassa rimasta.
    const perdita = cap + x.debito + Math.max(0, x.posizioneIva) - cassa;
    Object.assign(x, { pagate, netto: x.ebt - x.tax, cassa, senzaFondi, perdita });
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
    'oneri',
    'ebt',
    'tax',
    'netto',
    'quota',
    'ivaVersata',
    'pagate',
  ];
  const anni = [0, 1, 2].map((y) => {
    const a = righe.slice(y * 12, y * 12 + 12);
    const o = Object.fromEntries(voci.map((c) => [c, somma(a, (x) => x[c])]));
    const margine = o.ric ? (o.ric - o.vr - o.com) / o.ric : 0;
    o.pareggio = margine > 0 ? (o.pers + o.fissi + o.amm + o.oneri) / margine : null;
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
    creditoIva: Math.max(0, ...righe.map((x) => -x.posizioneIva)), // il più alto nei 36 mesi
    finale: righe[MESI - 1].cassa,
    perdita: Math.max(0, ...righe.map((x) => x.perdita)), // la più alta nei 36 mesi
    fabbisogno: Math.max(0, -Math.min(...righe.map((x) => x.senzaFondi))),
    picco: Math.max(...righe.map((x) => x.vol)),
  };
}
