/* Struttura del piano, suggerimenti pronti ed esempio inventato. */
import { num } from './formati.js';
export const TIPI = {
  negozio: 'Negozio, bar o ristorante',
  servizi: 'Servizi e consulenza',
  online: 'Vendita online',
  produzione: 'Artigianato o produzione',
  abbonamento: 'Abbonamenti o software',
  altro: 'Altro',
};
export const STEPS = [
  ['idea', 'Idea'],
  ['mercato', 'Clienti e mercato'],
  ['asset', 'Asset'],
  ['opportunita', 'Opportunità'],
  ['rischi', 'Rischi'],
  ['economico', 'Piano economico'],
  ['scenari', 'Worst e best case'],
  ['decisioni', 'Decisioni'],
  ['validazione', 'Validazione'],
  ['riepilogo', 'Riepilogo'],
];
export const VENDE = [
  ['', 'Da scegliere'],
  ['Prodotto', 'Un prodotto'],
  ['Servizio', 'Un servizio'],
  ['Mix', 'Prodotti e servizi insieme'],
];
export const IVA = [
  ['', 'Da scegliere'],
  ['trim', 'Versamento ogni trimestre'],
  ['mese', 'Versamento ogni mese'],
  ['no', 'Non applico l’IVA, per esempio in regime forfettario'],
];
/** Che cosa sostiene un'affermazione del piano. */
export const PROVA = [
  ['Ipotesi', 'Ipotesi: un’idea da verificare'],
  ['Stima', 'Stima: c’è un calcolo'],
  ['Fatto', 'Fatto: c’è una prova'],
];
export const SCELTE = ['Da decidere', 'Proseguo', 'Correggo', 'Mi fermo'];
/** Campi del piano, fuori dagli elenchi, che il consulente può proporre di cambiare. */
export const ETICHETTE = {
  'f.idea': 'L’idea in una frase',
  'f.problema': 'Problema',
  'f.soluzione': 'Soluzione',
  'f.differenza': 'Perché te',
  'f.ricavo': 'Come guadagni',
  'f.cliente': 'Cliente tipo',
  'f.richiesta': 'La richiesta in una frase',
  'm.prova': 'Prova economica della domanda',
  'm.soglia': 'Risultato per proseguire',
  'm.stop': 'Risultato per fermarsi',
  'm.costo': 'Costo della prova (€)',
  'm.sblocca': 'Spesa che la prova sblocca',
  'sc.piano': 'Cosa fai se si avvicina il worst case',
  'm.prove': 'Cosa hai imparato',
  'm.potenziali': 'Clienti potenziali',
  'm.freq': 'Acquisti al mese per cliente',
  'm.prezzoConc': 'Prezzo tipico dei concorrenti (€)',
  'eco.open': 'Mese in cui inizi a vendere',
  'eco.cap': 'Capitale proprio (€)',
  'eco.fin': 'Finanziamento (€)',
  'eco.gcli': 'Giorni per incassare',
  'eco.gfor': 'Giorni per pagare i fornitori',
  'eco.comm': 'Commissioni sulle vendite (%)',
  'eco.scorta': 'Scorta iniziale (€)',
  'eco.ivaScorta': 'IVA sulla scorta (%)',
};
for (const s of ['worst', 'best'])
  for (const [k, l] of Object.entries({
    p: 'prezzo (%)',
    v: 'volumi (%)',
    g: 'velocità di crescita (%)',
    cv: 'costi variabili (%)',
    f: 'spese fisse e personale (%)',
    i: 'investimenti (%)',
    d: 'ritardo (mesi)',
    gg: 'giorni in più per incassare',
  }))
    ETICHETTE[`sc.${s}.${k}`] = `${s == 'worst' ? 'Worst' : 'Best'} case, ${l}`;

export const CAT = [
    'Competenze',
    'Persone',
    'Capitale',
    'Strumenti e tecnologia',
    'Relazioni e canali',
    'Marchio e dati',
  ],
  RCAT = ['Mercato', 'Operativo', 'Finanziario', 'Normativo', 'Persone'];
export const L5 = [
    ['1', '1, minimo'],
    ['2', '2'],
    ['3', '3, medio'],
    ['4', '4'],
    ['5', '5, massimo'],
  ],
  P5 = [
    ['1', '1, remota'],
    ['2', '2'],
    ['3', '3, possibile'],
    ['4', '4'],
    ['5', '5, quasi certa'],
  ],
  o = (a) => a.map((x) => [x, x]);
export const SCH = {
  asset: [
    ['n', 'Asset', 't', 's4'],
    ['c', 'Categoria', o(CAT), 's2'],
    ['s', 'Stato', o(['Disponibile', 'Da ottenere']), 's3 h'],
    [
      'i',
      'Importanza',
      [
        ['1', 'Utile'],
        ['2', 'Importante'],
        ['3', 'Indispensabile'],
      ],
      's3 h',
    ],
    ['q', 'Come lo usi, o come lo ottieni', 't', 's6'],
    ['z', 'Note e approfondimenti', 'a', 's6'],
  ],
  opp: [
    ['n', 'Opportunità', 't', 's6'],
    ['i', 'Impatto', L5, 's2 h'],
    ['p', 'Probabilità', P5, 's2 h'],
    ['e', 'Prova che esiste', o(['Nessuna', 'Indizio', 'Verificata']), 's2'],
    ['q', 'Come la cogli, con quale asset', 't', 's6'],
    ['z', 'Note e approfondimenti', 'a', 's6'],
  ],
  risk: [
    ['n', 'Rischio', 't', 's4'],
    ['c', 'Tipo', o(RCAT), 's2'],
    ['i', 'Impatto', L5, 's3 h'],
    ['p', 'Probabilità', P5, 's3 h'],
    ['q', 'Come lo riduci', 't', 's6'],
    ['a', 'Segnale d’allarme: cosa ti avvisa che sta succedendo', 't', 's6'],
    ['z', 'Note e approfondimenti', 'a', 's6'],
  ],
  comp: [
    ['n', 'Concorrente o alternativa', 't', 's4'],
    ['c', 'Tipo', o(['Diretto', 'Indiretto', 'Fai da te']), 's2'],
    ['pr', 'Prezzi', 't', 's6'],
    ['f', 'Punti di forza', 'a', 's3'],
    ['d', 'Punti deboli', 'a', 's3'],
    ['q', 'Perché un cliente sceglierebbe te', 't', 's6'],
    ['z', 'Note e approfondimenti', 'a', 's6'],
  ],
  dec: [
    ['n', 'Decisione', 't', 's6'],
    ['s', 'Stato', o(['Da prendere', 'Presa', 'Da rivedere']), 's3 h'],
    ['d', 'Data o scadenza', 't', 's3 h'],
    ['q', 'Perché questa scelta', 'a', 's6'],
    ['a', 'Alternative considerate e scartate', 'a', 's6'],
    ['k', 'Cosa ti farebbe cambiare idea', 't', 's6'],
  ],
  linee: [
    ['n', 'Prodotto o servizio', 't', 's4'],
    ['c', 'Tipo', o(['Prodotto', 'Servizio']), 's2'],
    ['p', 'Prezzo senza IVA (€)', 'x', 's2 h'],
    ['cv', 'Costo variabile unitario (€)', 'x', 's2 h'],
    ['v', 'Unità nel primo mese di vendita', 'x', 's2 h'],
    ['g', 'Crescita al mese (%)', 'x', 's2 h'],
    ['max', 'Massimo di unità al mese', 'x', 's2 h'],
    ['h', 'Ore di lavoro per unità', 'x', 's2 h'],
    ['iv', 'IVA sulle vendite (%)', 'x', 's3 h'],
    ['iq', 'IVA sui costi variabili (%)', 'x', 's3 h'],
  ],
  mob: [
    ['n', 'Attività da fare o comprare', 't', 's6'],
    ['c', 'È il cuore del business?', o(['No', 'Sì']), 's2 h'],
    ['da', 'Dal mese', 'x', 's2 h'],
    ['s', 'Scelta', o(['Da decidere', 'Interno', 'Esterno']), 's2'],
    [
      'col',
      'Collegata a',
      o(['Tutte', 'Prodotti', 'Servizi', 'Linea 1', 'Linea 2', 'Linea 3', 'Linea 4', 'Linea 5']),
      's3 h',
    ],
    ['qt', 'Quantità per unità venduta', 'x', 's3 h'],
    ['mi', 'Interno: investimento (€)', 'x', 's3 h'],
    ['an', 'Interno: anni di utilizzo', 'x', 's3 h'],
    ['mf', 'Interno: costo fisso al mese (€)', 'x', 's3 h'],
    ['mu', 'Interno: costo per unità (€)', 'x', 's3 h'],
    ['ba', 'Esterno: attivazione (€)', 'x', 's2 h'],
    ['bf', 'Esterno: canone al mese (€)', 'x', 's2 h'],
    ['bu', 'Esterno: costo per unità (€)', 'x', 's2 h'],
    ['im', 'IVA su costi interni correnti (%)', 'x', 's3 h'],
    ['ib', 'IVA su investimento e fornitore (%)', 'x', 's3 h'],
    ['q', 'Qualità, controllo, dipendenza dal fornitore', 'a', 's6'],
  ],
  fissi: [
    ['n', 'Spesa', 't', 's6'],
    ['e', 'Importo al mese (€)', 'x', 's2 h'],
    ['da', 'Dal mese', 'x', 's2 h'],
    ['iva', 'IVA (%)', 'x', 's2 h'],
  ],
  pers: [
    ['n', 'Ruolo', 't', 's6'],
    ['q', 'Quota di tempo (1 = pieno)', 'x', 's2 h'],
    ['l', 'Lordo annuo a tempo pieno (€)', 'x', 's2 h'],
    ['o', 'Oneri (%)', 'x', 's2 h'],
    ['da', 'Dal mese', 'x', 's3 h'],
    ['h', 'Ore al mese per clienti e produzione', 'x', 's3 h'],
  ],
  inv: [
    ['n', 'Bene o spesa di avvio', 't', 's6'],
    ['e', 'Importo (€)', 'x', 's3 h'],
    ['iva', 'IVA (%)', 'x', 's3 h'],
    ['da', 'Mese di acquisto', 'x', 's3 h'],
    ['an', 'Anni di utilizzo', 'x', 's3 h'],
  ],
  hyp: [
    ['n', 'Affermazione da cui dipende il piano', 't', 's6'],
    ['e', 'Che cos’è oggi', PROVA, 's3 h'],
    ['f', 'Fonte: documento, calcolo, persona o link', 't', 's3'],
    ['q', 'Come la verifichi', 't', 's3'],
    ['k', 'Risultato per proseguire', 't', 's3'],
    ['x', 'Risultato per fermarsi', 't', 's3'],
    ['da', 'Scadenza della prova', 'd', 's3'],
    ['co', 'Costo della prova (€)', 'x', 's2 h'],
    ['sb', 'Spesa che sblocca', 't', 's2 h'],
    ['se', 'Importo che sblocca (€)', 'x', 's2 h'],
    [
      'i',
      'Quanto è decisiva',
      [
        ['1', 'Poco'],
        ['2', 'Abbastanza'],
        ['3', 'Decisiva'],
      ],
      's3 h',
    ],
    ['s', 'Esito', o(['Da verificare', 'In corso', 'Confermata', 'Smentita']), 's3 h'],
  ],
  crit: [
    ['n', 'Critica o domanda scomoda', 't', 's6'],
    [
      'c',
      'Chi la fa',
      o([
        'Esperto del settore',
        'Commercialista',
        'Scettico',
        'Cliente',
        'Banca o investitore',
        'Altro',
        'Simulazione IA',
      ]),
      's3 h',
    ],
    ['e', 'Su cosa si basa la risposta', PROVA, 's3 h'],
    ['q', 'La tua risposta', 'a', 's6'],
  ],
};
export const DEF = {
  asset: { n: '', c: CAT[0], s: 'Disponibile', i: '2', q: '', z: '' },
  opp: { n: '', i: '3', p: '3', e: 'Nessuna', q: '', z: '' },
  risk: { n: '', c: RCAT[0], i: '3', p: '3', q: '', a: '', z: '' },
  comp: { n: '', c: 'Diretto', pr: '', f: '', d: '', q: '', z: '' },
  dec: { n: '', s: 'Da prendere', d: '', q: '', a: '', k: '' },
  hyp: {
    n: '',
    e: 'Ipotesi',
    f: '',
    q: '',
    k: '',
    x: '',
    da: '',
    co: null,
    sb: '',
    se: null,
    i: '2',
    s: 'Da verificare',
  },
  crit: { n: '', c: 'Esperto del settore', e: 'Ipotesi', q: '' },
  mob: {
    n: '',
    c: 'No',
    da: 1,
    s: 'Da decidere',
    col: 'Tutte',
    qt: 1,
    mi: null,
    an: 5,
    mf: null,
    mu: null,
    ba: null,
    bf: null,
    bu: null,
    im: 22,
    ib: 22,
    q: '',
  },
  linee: { n: '', c: 'Prodotto', p: null, cv: null, v: null, g: 0, max: null, h: null, iv: 22, iq: 22 },
  fissi: { n: '', e: null, da: 1, iva: 22 },
  pers: { n: '', q: 1, l: null, o: 38, da: 1, h: null },
  inv: { n: '', e: null, da: 1, an: 5, iva: 22 },
};
/** Elenchi che stanno dentro il piano economico. */
export const ECO = ['linee', 'fissi', 'pers', 'inv', 'mob'];
export const elenco = (P, k) => (ECO.includes(k) ? P.eco[k] : P[k]);
export const NOME = {
  mob: 'attività da fare o comprare',
  linee: 'prodotto o servizio',
  fissi: 'spesa fissa',
  pers: 'persona',
  inv: 'investimento',
  comp: 'concorrente',
  dec: 'decisione',
  asset: 'asset',
  opp: 'opportunità',
  risk: 'rischio',
  hyp: 'ipotesi',
  crit: 'critica',
};
/* Suggerimenti pronti: comuni + per tipo di attività */
export const SUG = {
  asset: {
    _: [
      ['Esperienza nel settore', 0],
      ['Risparmi da investire', 2],
      ['Rete di contatti locale', 4],
      ['Collaboratori o familiari disponibili', 1],
      ['Dominio, sito o profilo social già seguito', 5],
    ],
    negozio: [
      ['Locale in una zona di passaggio', 3],
      ['Fornitori con condizioni concordate', 4],
    ],
    servizi: [
      ['Primi clienti già seguiti', 4],
      ['Certificazioni o abilitazioni', 0],
    ],
    online: [
      ['Negozio online già impostato', 3],
      ['Lista di contatti email', 5],
    ],
    produzione: [
      ['Laboratorio e macchinari', 3],
      ['Tecnica o ricetta propria', 0],
    ],
    abbonamento: [
      ['Prototipo funzionante', 3],
      ['Dati di utilizzo dei primi utenti', 5],
    ],
    altro: [],
  },
  opp: {
    _: [
      'Clienti insoddisfatti delle alternative attuali',
      'Bandi o contributi per nuove imprese',
      'Collaborazioni con attività vicine o complementari',
      'Vendere altri prodotti agli stessi clienti',
    ],
    negozio: ['Consegna a domicilio e asporto', 'Eventi e stagionalità turistica'],
    servizi: ['Contratti ricorrenti al posto di lavori singoli', 'Pacchetti a prezzo fisso'],
    online: ['Vendita all’estero', 'Presenza sui marketplace'],
    produzione: ['Personalizzazione su richiesta', 'Fornitura ad altre aziende'],
    abbonamento: ['Piani annuali pagati in anticipo', 'Integrazione con strumenti già usati dai clienti'],
    altro: [],
  },
  risk: {
    _: [
      ['La domanda è più bassa del previsto', 0],
      ['La cassa finisce prima del pareggio', 2],
      ['I costi fissi crescono', 2],
      ['Il titolare si ammala o si ferma', 4],
      ['Permessi e obblighi non considerati', 3],
      ['Un concorrente abbassa i prezzi', 0],
    ],
    negozio: [
      ['Affitto non rinnovato o aumentato', 2],
      ['Calo di passaggio nella zona', 0],
    ],
    servizi: [
      ['Un solo cliente pesa troppo sui ricavi', 0],
      ['Pagamenti in ritardo', 2],
    ],
    online: [
      ['Il costo per acquisire clienti sale', 0],
      ['Resi e spedizioni erodono il margine', 1],
    ],
    produzione: [
      ['Aumento delle materie prime', 2],
      ['Fermo di un macchinario', 1],
    ],
    abbonamento: [
      ['Troppe disdette ogni mese', 0],
      ['Interruzione del servizio o perdita di dati', 1],
    ],
    altro: [],
  },
};
export const blank = () => ({
  id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  upd: 0,
  esempio: false,
  tipo: 'altro',
  f: {
    nome: '',
    idea: '',
    vende: '',
    problema: '',
    cliente: '',
    soluzione: '',
    differenza: '',
    ricavo: '',
    richiesta: '',
  },
  ob: { reddito: null, ore: null, perdita: null },
  m: {
    potenziali: null,
    freq: null,
    prezzoConc: null,
    interviste: null,
    prova: '',
    soglia: null,
    stop: null,
    costo: null,
    entro: '',
    sblocca: '',
    esito: null,
    paganti: null,
    prove: '',
  },
  comp: [],
  asset: [],
  opp: [],
  risk: [],
  dec: [],
  hyp: [],
  crit: [],
  // Le tre verifiche per proseguire: scelta, motivo e, per l'ultima, numero di lettori.
  ver: {
    domanda: { d: SCELTE[0], q: '' },
    conti: { d: SCELTE[0], q: '' },
    critiche: { d: SCELTE[0], q: '', n: null },
  },
  ia: {}, // campi compilati dall'IA e non ancora verificati
  chat: [],
  eco: {
    linee: [{ ...DEF.linee }],
    fissi: [],
    pers: [],
    inv: [],
    mob: [],
    data: new Date().getFullYear() + 1 + '-01',
    open: 3,
    infp: 2,
    infc: 2,
    comm: 0,
    gcli: 0,
    gfor: 0,
    scorta: 0,
    regime: 'societa',
    ires: 24,
    irap: 3.9,
    unica: 30,
    mtax: 6,
    acc: 100,
    iva: 'trim',
    ivaScorta: 22,
    cap: null,
    fin: null,
    tasso: null,
    mesi: 60,
    pre: 0,
    stag: Array(12).fill(100),
  },
  sc: {
    worst: { p: -5, v: -20, g: -30, cv: 10, f: 8, i: 15, d: 2, gg: 15 },
    best: { p: 3, v: 15, g: 20, cv: -4, f: -3, i: -5, d: 0, gg: 0 },
    fermo: null, // cassa sotto la quale ti fermi
    piano: '',
  },
});
export const example = () => {
  const p = blank(),
    prova = (a = ['', '', null, '', null]) => ({ x: a[0], da: a[1], co: a[2], sb: a[3], se: a[4] });
  p.sc.fermo = 17000;
  return Object.assign(p, {
    id: 'esempio',
    esempio: true,
    tipo: 'abbonamento',
    f: {
      nome: 'Orto in Cassetta',
      idea: 'Cassette settimanali di verdura locale, in abbonamento, consegnate a casa a Verona e dintorni.',
      vende: 'Mix',
      problema:
        'Chi lavora vuole verdura fresca e locale ma non ha tempo di andare al mercato, che è aperto solo la mattina.',
      cliente:
        'Famiglie con due stipendi e figli, tra 30 e 55 anni, che oggi comprano verdura al supermercato.',
      soluzione:
        'Una cassetta pronta ogni settimana, raccolta il giorno prima, con ricette e pausa libera dell’abbonamento.',
      differenza:
        'Consegna entro 24 ore dalla raccolta e fascia serale, che i concorrenti locali non offrono.',
      ricavo:
        'Abbonamento settimanale in due formati, cesti per aziende e una consulenza per orti aziendali.',
      richiesta:
        '40.000 € in cinque anni per avviamento e primi mesi, con 35.000 € di capitale mio già versato.',
    },
    ob: { reddito: 1800, ore: 45, perdita: 65000 },
    m: {
      potenziali: 6500,
      freq: 4,
      prezzoConc: 24,
      interviste: 14,
      prova: 'Cassetta di prova a pagamento per un mese, proposta a 20 famiglie.',
      soglia: 5,
      stop: 2,
      costo: 250,
      entro: '2026-11-30',
      sblocca: 'Acquisto della cella frigorifera, 9.000 €',
      esito: 6,
      paganti: 6,
      prove: 'Sei famiglie pagano da un mese una cassetta di prova. Quattordici interviste fatte al mercato.',
    },
    comp: [
      [
        'Supermercati con reparto bio',
        'Indiretto',
        'Circa 20 € per una spesa simile',
        'Comodi, sempre aperti',
        'Prodotti poco freschi, origine poco chiara',
        'Raccolta del giorno prima e consegna a casa',
      ],
      [
        'Servizi nazionali di cassette',
        'Diretto',
        'Circa 24 € a cassetta',
        'Marchio noto, sito curato',
        'Consegna in due giorni, produttori lontani',
        'Produttori vicini e fascia serale',
      ],
      [
        'Mercato di quartiere',
        'Indiretto',
        'Simili o più bassi',
        'Fiducia e contatto diretto',
        'Solo la mattina',
        '',
      ],
    ].map((a) => ({ n: a[0], c: a[1], pr: a[2], f: a[3], d: a[4], q: a[5], z: '' })),
    dec: [
      [
        'Partire solo da Verona e dai comuni confinanti',
        'Presa',
        'Novembre',
        'Giri brevi e costi di consegna sotto controllo',
        'Tutta la provincia',
        'Più di 60 richieste da un’altra zona',
      ],
      ['Offrire la consulenza anche fuori Verona', 'Da prendere', 'Entro febbraio', '', '', ''],
    ].map((a) => ({ n: a[0], s: a[1], d: a[2], q: a[3], a: a[4], k: a[5] })),
    asset: [
      [
        'Accordi con quattro aziende agricole',
        'Relazioni e canali',
        'Disponibile',
        '3',
        'Forniture settimanali a prezzo concordato per un anno',
      ],
      [
        'Otto anni di esperienza nella logistica',
        'Competenze',
        'Disponibile',
        '3',
        'Pianificazione dei giri di consegna',
      ],
      ['Risparmi personali', 'Capitale', 'Disponibile', '3', 'Coprono investimento e primi mesi'],
      [
        'Contratto con un corriere refrigerato',
        'Relazioni e canali',
        'Da ottenere',
        '3',
        'Chiedere tre preventivi per la fascia serale',
      ],
      [
        'Sito con abbonamenti e pagamenti',
        'Strumenti e tecnologia',
        'Da ottenere',
        '2',
        'Piattaforma pronta, canone nei costi fissi',
      ],
    ].map((a) => ({ n: a[0], c: a[1], s: a[2], i: a[3], q: a[4], z: '' })),
    opp: [
      ['Uffici e aziende come punto di ritiro', '4', '3', 'Indizio', 'Un giro solo serve venti clienti'],
      [
        'Prodotti extra: uova, pane, formaggi',
        '3',
        '4',
        'Verificata',
        'Aggiunte alla cassetta con gli stessi fornitori',
      ],
      ['Mense scolastiche della zona', '4', '2', 'Nessuna', ''],
    ].map((a) => ({ n: a[0], i: a[1], p: a[2], e: a[3], q: a[4], z: '' })),
    risk: [
      [
        'Molte disdette dopo i primi due mesi',
        'Mercato',
        '5',
        '3',
        'Pausa libera e scelta del contenuto',
        'Più di 3 disdette su 30 in un mese',
      ],
      ['Raccolto scarso per il maltempo', 'Operativo', '4', '3', ''],
      [
        'Il corriere aumenta le tariffe',
        'Finanziario',
        '2',
        '4',
        'Punti di ritiro e furgone proprio sopra una certa quantità',
        'Preventivo di rinnovo sopra 4,50 € a consegna',
      ],
      [
        'Consegne in ritardo del corriere',
        'Operativo',
        '4',
        '2',
        'Penale nel contratto e corriere di riserva',
      ],
    ].map((a) => ({ n: a[0], c: a[1], i: a[2], p: a[3], q: a[4], a: a[5] || '', z: '' })),
    hyp: [
      [
        'Le famiglie restano abbonate almeno sei mesi',
        'Seguire i primi 30 abbonati per tre mesi',
        'Meno di 3 disdette su 30 ogni mese',
        '3',
        'In corso',
        'Ipotesi',
        'Sei famiglie in prova da un mese: ancora poche',
        ['Più di 6 disdette su 30 in un mese', '2027-04-30', 400, 'Assunzione dell’addetto', 15000],
      ],
      [
        '27 € è un prezzo accettato per il formato famiglia',
        'Proporre due prezzi a due gruppi di 20 famiglie',
        'Almeno 6 iscritti su 20 al prezzo pieno',
        '3',
        'Da verificare',
        'Stima',
        'Costo della cassetta più margine, confrontato con tre concorrenti',
        ['Meno di 2 iscritti su 20', '2027-01-31', 300, '', null],
      ],
      [
        'Un corriere accetta 4 € a consegna la sera',
        'Tre preventivi scritti',
        'Almeno un’offerta entro 4 €',
        '2',
        'Confermata',
        'Fatto',
        'Preventivo scritto del corriere, novembre',
      ],
    ].map((a) => ({ n: a[0], q: a[1], k: a[2], i: a[3], s: a[4], e: a[5], f: a[6], ...prova(a[7]) })),
    crit: [
      {
        n: 'Perché non dovrebbero tornare al supermercato dopo un mese?',
        c: 'Scettico',
        e: 'Ipotesi',
        q: 'La pausa libera e la scelta del contenuto dovrebbero ridurre le disdette. Lo sto verificando.',
      },
      {
        n: 'Il margine regge se le verdure rincarano?',
        c: 'Commercialista',
        e: 'Stima',
        q: 'Il worst case prevede costi variabili più alti del 10%: senza ridurre le spese, la cassa non basta.',
      },
    ],
    ver: {
      domanda: { d: 'Proseguo', q: 'Sei famiglie su 20 hanno pagato: la soglia era cinque.' },
      conti: { d: 'Da decidere', q: '' },
      critiche: { d: 'Da decidere', q: '', n: 2 },
    },
    eco: {
      ...p.eco,
      linee: [
        {
          n: 'Cassetta piccola',
          c: 'Prodotto',
          p: 17,
          cv: 8,
          v: 120,
          g: 10,
          max: 700,
          h: 0.08,
          iv: 4,
          iq: 4,
        },
        {
          n: 'Cassetta famiglia',
          c: 'Prodotto',
          p: 27,
          cv: 13.5,
          v: 80,
          g: 10,
          max: 420,
          h: 0.08,
          iv: 4,
          iq: 4,
        },
        {
          n: 'Cesti per aziende',
          c: 'Prodotto',
          p: 45,
          cv: 23,
          v: 15,
          g: 8,
          max: 80,
          h: 0.2,
          iv: 10,
          iq: 10,
        },
        {
          n: 'Consulenza orto aziendale',
          c: 'Servizio',
          p: 180,
          cv: 10,
          v: 2,
          g: 8,
          max: 15,
          h: 3,
          iv: 22,
          iq: 22,
        },
      ],
      fissi: [
        { n: 'Magazzino e utenze', e: 900, da: 1, iva: 22 },
        { n: 'Affitto attrezzature', e: 350, da: 2, iva: 22 },
        { n: 'Marketing', e: 500, da: 2, iva: 22 },
        { n: 'Assicurazioni', e: 120, da: 1, iva: 0 },
        { n: 'Varie', e: 120, da: 1, iva: 22 },
      ],
      pers: [
        { n: 'Titolare', q: 1, l: 18000, o: 24, da: 1, h: 120 },
        { n: 'Addetto alla preparazione, mezza giornata', q: 0.5, l: 22000, o: 38, da: 9, h: 80 },
      ],
      inv: [
        { n: 'Cella frigorifera', e: 9000, da: 2, an: 8, iva: 22 },
        { n: 'Banchi e attrezzature', e: 3500, da: 2, an: 5, iva: 22 },
        { n: 'Pratiche di avvio', e: 2500, da: 1, an: 5, iva: 22 },
      ],
      mob: [
        {
          n: 'Consegne a domicilio',
          c: 'No',
          da: 3,
          s: 'Esterno',
          col: 'Prodotti',
          qt: 1,
          mi: 14000,
          an: 5,
          mf: 1750,
          mu: 0.3,
          ba: 300,
          bf: 0,
          bu: 4,
          im: 6,
          ib: 22,
          q: 'Il corriere costa meno all’inizio, ma non cura il rapporto con il cliente.',
        },
        {
          n: 'Sito e app ordini',
          c: 'No',
          da: 1,
          s: 'Esterno',
          col: 'Tutte',
          qt: 0,
          mi: 5000,
          an: 3,
          mf: 80,
          mu: 0,
          ba: 800,
          bf: 120,
          bu: 0,
          q: '',
        },
        {
          n: 'Contabilità',
          c: 'No',
          da: 1,
          s: 'Esterno',
          col: 'Tutte',
          qt: 0,
          mi: 0,
          an: 5,
          mf: 260,
          mu: 0,
          ba: 0,
          bf: 180,
          bu: 0,
          q: '',
        },
      ],
      data: '2027-01',
      comm: 2,
      gcli: 10,
      gfor: 30,
      scorta: 800,
      ivaScorta: 4,
      cap: 35000,
      fin: 40000,
      tasso: 6.5,
      mesi: 60,
      pre: 6,
      stag: [100, 100, 100, 100, 105, 105, 95, 60, 105, 110, 110, 110],
    },
  });
};
/** Data AAAA-MM-GG, oppure vuota. */
export const giorno = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? v : '');
/* Rende sicuro qualunque piano caricato da file o archivio */
export const norm = (x) => {
  const b = blank(),
    t = (v) => String(v ?? '').slice(0, 4000),
    q = (v) => (v === null || v === '' || v === undefined || !isFinite(v) ? null : Number(v));
  x = x && typeof x == 'object' ? x : {};
  if (/^[\w-]{1,60}$/.test(x.id || '')) b.id = x.id;
  b.upd = num(x.upd);
  b.esempio = !!x.esempio;
  if (Object.hasOwn(TIPI, x.tipo)) b.tipo = x.tipo;
  for (const k in b.f) b.f[k] = t(x.f?.[k]);
  for (const k in b.m) b.m[k] = typeof b.m[k] == 'string' ? t(x.m?.[k]) : q(x.m?.[k]);
  if (!VENDE.some(([v]) => v == b.f.vende)) b.f.vende = '';
  for (const k in b.ob) b.ob[k] = q(x.ob?.[k]);
  for (const k in b.ver) {
    const v = x.ver?.[k];
    if (SCELTE.includes(v?.d)) b.ver[k].d = v.d;
    b.ver[k].q = t(v?.q);
    if ('n' in b.ver[k]) b.ver[k].n = q(v?.n);
  }
  b.sc.piano = t(x.sc?.piano);
  b.sc.fermo = q(x.sc?.fermo);
  b.m.entro = giorno(b.m.entro);
  for (const k of Object.keys(x.ia && typeof x.ia == 'object' ? x.ia : {}).slice(0, 100))
    if (Object.hasOwn(ETICHETTE, k)) b.ia[k] = true;
  for (const k of Object.keys(SCH)) {
    const a = (ECO.includes(k) ? x.eco : x)?.[k];
    if (Array.isArray(a)) (ECO.includes(k) ? b.eco : b)[k] = a.slice(0, 100).map((r) => clean(k, r));
  }
  for (const k in b.eco)
    if (!ECO.includes(k) && !['data', 'regime', 'iva', 'stag'].includes(k) && x.eco && k in x.eco)
      b.eco[k] = q(x.eco[k]);
  if (/^\d{4}-\d{2}$/.test(x.eco?.data || '')) b.eco.data = x.eco.data;
  if (x.eco?.regime == 'unica') b.eco.regime = 'unica';
  // Un piano salvato prima dell'IVA resta senza finché la persona non sceglie il regime.
  if (x.eco) b.eco.iva = IVA.some(([v]) => v == x.eco.iva) ? x.eco.iva : '';
  if (Array.isArray(x.eco?.stag)) b.eco.stag = b.eco.stag.map((d, i) => q(x.eco.stag[i]) ?? d);
  for (const s of ['worst', 'best'])
    for (const k in b.sc[s]) if (x.sc?.[s] && k in x.sc[s]) b.sc[s][k] = q(x.sc[s][k]);
  b.chat = (Array.isArray(x.chat) ? x.chat : []).slice(-60).map((c) => ({
    r: c?.r == 'u' ? 'u' : 'a',
    t: String(c?.t ?? '').slice(0, 20000),
    prop: (Array.isArray(c?.prop) ? c.prop : []).slice(0, 20),
    fonti: (Array.isArray(c?.fonti) ? c.fonti : [])
      .slice(0, 20)
      .map((f) => ({ url: t(f?.url), titolo: t(f?.titolo) })),
  }));
  return b;
};
export const clean = (k, r) => {
  const d = { ...DEF[k] };
  for (const [c, , ty] of SCH[k]) {
    if (ty == 'x') {
      if (r && c in r) d[c] = r[c] === null || r[c] === '' || !isFinite(r[c]) ? null : Number(r[c]);
      continue;
    }
    const v = String(r?.[c] ?? '').slice(0, 4000);
    if (Array.isArray(ty)) {
      if (ty.some((z) => z[0] === v)) d[c] = v;
    } else d[c] = ty == 'd' ? giorno(v) : v;
  }
  if (r?.ia === true) d.ia = true; // proposta dall'IA e non ancora verificata
  return d;
};
