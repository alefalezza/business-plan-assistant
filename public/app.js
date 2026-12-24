import { risultati } from './analisi.js';
import { MESI, costoAlternativa, indifferenza } from './modello.js';
import {
  CAT,
  DEF,
  ECO,
  ETICHETTE,
  IVA,
  NOME,
  RCAT,
  SCH,
  SCELTE,
  STEPS,
  SUG,
  TIPI,
  VENDE,
  blank,
  clean,
  elenco,
  example,
  norm,
} from './dati.js';
import { data, ec, esc, eur, n1, nf, num, segno as conSegno } from './formati.js';
import { controlli, daVerificare } from './controlli.js';
import { imprevistiFatali, uscita, verifiche } from './verifiche.js';
import { creaConsulente } from './consulente.js';

const $ = (i) => document.getElementById(i);

/* STATO: P piano aperto, R risultati dei tre scenari, F esito dei controlli */
let plans = {},
  cur = 'esempio',
  step = 'idea',
  P,
  R,
  F,
  mode = 'salvato',
  timer = null,
  coda = Promise.resolve();
const aperte = new WeakSet(); // voci degli elenchi mostrate aperte
const latest = () => Object.values(plans).sort((a, b) => b.upd - a.upd)[0]?.id;
const ricorda = () => {
  try {
    localStorage.setItem('bpa-ultimo', cur);
  } catch {}
};

/* ARCHIVIO: ogni modifica viene salvata dal server locale */
const api = async (metodo, id, corpo, keepalive = false) => {
  const r = await fetch('/api/piani' + (id ? '/' + id : ''), {
    method: metodo,
    headers: corpo ? { 'content-type': 'application/json' } : {},
    body: corpo && JSON.stringify(corpo),
    keepalive,
  });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.status == 204 ? null : r.json();
};
const push = (p) => {
  coda = coda
    .then(() => plans[p.id] && api('PUT', p.id, p))
    .then(() => {
      if (!timer) mode = 'salvato';
    })
    .catch(() => {
      mode = 'errore';
      if (!timer) timer = setTimeout(flush, 5000);
    })
    .then(status);
};
const flush = () => {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  push(P);
};
const dirty = () => {
  P.upd = Date.now();
  mode = 'salvo';
  clearTimeout(timer);
  timer = setTimeout(flush, 600);
  status();
};
const status = () => {
  const s = {
    salvato: 'Salvato su questo computer.',
    salvo: 'Salvataggio in corso.',
    errore: 'Salvataggio non riuscito: controlla che l’app sia avviata. Riprovo tra poco.',
  }[mode];
  $('status').textContent =
    (P.esempio ? 'Esempio inventato: numeri, clienti e prove non sono reali. ' : '') +
    (P.upd ? s : 'Crea un nuovo piano per usare i tuoi dati.');
};

const compute = () => {
  P = plans[cur];
  R = risultati(P);
  F = controlli(P, R);
};
const open = (s) => F.filter((x) => !x.ok && (!s || x.s == s)).sort((a, b) => b.g - a.g);
const verdict = () => {
  const { base: B, worst: W } = R;
  if (!R.ok) return 'Mancano ancora i numeri: compila il piano economico per vedere se regge.';
  if (B.min < 0)
    return `Nel caso base la cassa va sotto zero al mese ${B.neg}: servono altri ${eur(B.manca)}.`;
  if (!B.utile) return 'Nel caso base la cassa basta, ma l’attività non arriva in utile entro 36 mesi.';
  if (W.min < 0)
    return `${imprevistiFatali(R).length ? 'Regge nel caso base, ma basta un solo imprevisto a finire la cassa.' : 'Regge nel caso base e a ogni imprevisto preso da solo.'} Se va male tutto insieme la cassa finisce al mese ${W.neg}.`;
  return `Regge anche nel worst case: la cassa non scende sotto ${eur(W.min)}.`;
};

/* CAMPI */
const get = (p) => p.split('.').reduce((x, k) => x?.[k], P),
  fid = (p) => 'f-' + p.replace(/\./g, '-'),
  segno = (p) => (P.ia[p] ? '<em class="ia">proposta IA, da verificare</em>' : '');
const inp = (p, l, h = '', cls = '') =>
  `<label class="${cls}" for="${fid(p)}">${l}${segno(p)}${h ? `<small>${h}</small>` : ''}<input id="${fid(p)}" data-p="${p}" value="${esc(get(p))}" autocomplete="off"></label>`;
const area = (p, l, h) =>
  `<label class="full" for="${fid(p)}">${l}${segno(p)}<small>${h}</small><textarea id="${fid(p)}" data-p="${p}">${esc(get(p))}</textarea></label>`;
const nin = (p, l, h = '', cls = '') =>
  `<label class="${cls}" for="${fid(p)}">${l}${segno(p)}${h ? `<small>${h}</small>` : ''}<input id="${fid(p)}" data-p="${p}" data-n type="number" step="any" inputmode="decimal" value="${get(p) ?? ''}"></label>`;
const dat = (p, l, h = '', cls = '') =>
  `<label class="${cls}" for="${fid(p)}">${l}${h ? `<small>${h}</small>` : ''}<input id="${fid(p)}" data-p="${p}" type="date" value="${esc(get(p))}"></label>`;
const sel = (p, l, op, cls = '') =>
  `<label class="${cls}" for="${fid(p)}">${l}<select id="${fid(p)}" data-p="${p}">${op.map(([v, t]) => `<option value="${esc(v)}"${get(p) == v ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const campo = (k, i, [c, l, t, w]) => {
  const p = `${ECO.includes(k) ? 'eco.' : ''}${k}.${i}.${c}`;
  if (Array.isArray(t)) return sel(p, l, t, w);
  if (t == 'x') return nin(p, l, '', w);
  if (t == 'd') return dat(p, l, '', w);
  if (t == 'a')
    return `<label class="${w}" for="${fid(p)}">${l}<textarea class="breve" id="${fid(p)}" data-p="${p}">${esc(get(p))}</textarea></label>`;
  return inp(p, l, '', w);
};
/** Riga di sintesi mostrata quando la voce è chiusa. */
const sintesi = {
  comp: (x) => x.c,
  asset: (x) => `${x.c}, ${x.s.toLowerCase()}`,
  opp: (x) => `priorità ${x.i * x.p}`,
  risk: (x) => `peso ${x.i * x.p}${x.q.trim() ? '' : ', senza contromisura'}`,
  dec: (x) => x.s,
  hyp: (x) => `${x.e.toLowerCase()}, ${x.s.toLowerCase()}`,
  crit: (x) => (x.q.trim() ? `risposta: ${x.e.toLowerCase()}` : 'senza risposta'),
  mob: (x) => x.s,
  linee: (x) => (num(x.p) ? `${n1.format(x.p)} €` : 'prezzo mancante'),
  fissi: (x) => `${eur(num(x.e))} al mese`,
  pers: (x) => `${eur(num(x.l))} lordi l’anno`,
  inv: (x) => `${eur(num(x.e))}, mese ${num(x.da)}`,
};
const titolo = (k, x) =>
  `<b>${esc(x.n || 'Senza nome')}</b><span>${esc(sintesi[k](x))}</span>${x.ia ? '<em class="ia">proposta IA, da verificare</em>' : ''}`;
const items = (k) =>
  `<div class="voci">${
    elenco(P, k)
      .map(
        (x, i) =>
          `<details class="voce" data-v="${k}.${i}"${aperte.has(x) || !x.n ? ' open' : ''}><summary id="t-${k}-${i}">${titolo(k, x)}</summary><div class="item">${SCH[k].map((f) => campo(k, i, f)).join('')}<div class="azioni">${x.ia ? `<button class="btn" data-ver="${k}.${i}">Ho verificato</button>` : ''}${consulente.attivo && !ECO.includes(k) ? `<button class="btn" data-approfondisci="${k}.${i}">Approfondisci con l’IA</button>` : ''}<button class="btn del" data-del="${k}.${i}">Elimina</button></div></div></details>`,
      )
      .join('') || '<p class="lead">Ancora vuoto.</p>'
  }</div><button class="btn pri" data-add="${k}">Aggiungi ${NOME[k]}</button>`;
const quick = (k) => {
  const u = [...SUG[k][P.tipo], ...SUG[k]._]
    .map((x) => [].concat(x))
    .filter((x) => !P[k].some((y) => y.n == x[0]));
  return u.length
    ? `<h3>Suggerimenti per ${esc(TIPI[P.tipo].toLowerCase())}</h3><p class="lead" style="margin:0">Aggiungi solo ciò che vale per te, poi completa i dettagli.</p><div class="chips">${u.map((x) => `<button class="btn" data-q="${k}" data-v="${esc(x[0])}" data-c="${x[1] ?? ''}">+ ${esc(x[0])}</button>`).join('')}</div>`
    : '';
};
const z = (n) => `<div data-z="${n}"></div>`;
/** Riquadro di una verifica per proseguire: criteri aggiornati dal vivo, scelta e motivo. */
const gate = (k, prima = '') =>
  `<section class="gate">${z('gate-' + k)}<div class="g2">${prima}${sel(
    `ver.${k}.d`,
    'La tua scelta',
    SCELTE.map((x) => [x, x]),
    'full',
  )}${area(`ver.${k}.q`, 'Perché', 'Il motivo della scelta, soprattutto se vai avanti senza aver superato la verifica.')}</div></section>`;
const criteri = (v) =>
  `<ul class="criteri">${v.criteri.map(([ok, t]) => `<li class="${ok ? 'si' : ''}"><b>${ok ? 'Sì' : 'No'}</b><span>${esc(t)}</span></li>`).join('')}</ul>`;
const zGate = (k) => () => {
  const v = verifiche(P, R).find((x) => x.k == k);
  return `<h3>${v.t}</h3>${criteri(v)}<p>${v.ok ? 'Criteri superati: puoi proseguire.' : `Non ancora superata. Completa ciò che manca, oppure <a href="#${v.no[0]}">${v.no[1]}</a>.`}</p>`;
};

const MESE = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
let extra = false;
const VIEW = {
  idea: () =>
    `<h2>Qual è l’idea?</h2><p class="lead">Scrivi come lo spiegheresti a un cliente. Le frasi vaghe finiscono tra i punti da rivedere.</p><div class="g2">${inp('f.nome', 'Nome del progetto')}${sel('tipo', 'Tipo di attività', Object.entries(TIPI))}${sel('f.vende', 'Che cosa vendi', VENDE, 'full')}${area('f.idea', 'L’idea in una frase', 'Cosa offri, a chi e dove.')}${area('f.problema', 'Problema', 'Quale difficoltà concreta ha oggi il cliente?')}${area('f.soluzione', 'Soluzione', 'Cosa riceve e perché risolve il problema?')}${area('f.differenza', 'Perché te', 'Cosa fai meglio delle alternative e perché è difficile da copiare?')}${area('f.ricavo', 'Come guadagni', 'Chi paga, per cosa e con quale frequenza?')}</div><h3>I tuoi obiettivi e limiti</h3><div class="g2">${nin('ob.reddito', 'Reddito mensile che vuoi (€)', 'Netto, quando l’attività è a regime.')}${nin('ob.ore', 'Ore a settimana che puoi dedicare')}${nin('ob.perdita', 'Perdita massima che accetti (€)', 'La somma che puoi perdere senza metterti in difficoltà. L’app la confronta con il worst case.', 'full')}</div>`,
  mercato: () =>
    `<h2>Chi compra, e come lo sai?</h2><p class="lead">Qui contano le prove: conversazioni, preordini e vendite valgono più delle stime.</p><div class="g2">${area('f.cliente', 'Cliente tipo', 'Chi è, dove si trova, cosa usa oggi al posto della tua offerta.')}${nin('m.potenziali', 'Clienti potenziali', 'Quanti ce ne sono nella tua area.')}${nin('m.freq', 'Acquisti al mese per cliente', 'Per esempio 4 se compra ogni settimana, 0,1 se compra circa una volta l’anno.')}${nin('m.prezzoConc', 'Prezzo tipico dei concorrenti (€)', 'Per un acquisto simile al tuo.')}</div><h3>Concorrenti e alternative</h3>${items('comp')}<h3>Prove raccolte</h3><div class="g2">${area('m.prova', 'Prova economica della domanda', 'Per esempio un campione, un servizio pilota, una pagina di prenotazione o un preventivo reale.')}${nin('m.soglia', 'Risultato per proseguire', 'Fissalo prima di iniziare: quanti sì ti servono?')}${nin('m.stop', 'Risultato per fermarsi', 'Da qui in giù non spendi altro su questa idea.')}${nin('m.costo', 'Costo della prova (€)')}${dat('m.entro', 'Scadenza')}${inp('m.sblocca', 'Spesa che sblocca', 'Che cosa compri solo se la prova riesce?')}${nin('m.esito', 'Risultato ottenuto', 'Nella stessa unità delle soglie.')}${nin('m.interviste', 'Potenziali clienti ascoltati')}${nin('m.paganti', 'Clienti che hanno già pagato o prenotato')}${area('m.prove', 'Cosa hai imparato', 'Fatti e numeri, con la fonte.')}</div>${z('quota')}${gate('domanda')}`,
  asset: () =>
    `<h2>Su cosa puoi contare?</h2><p class="lead">Elenca ciò che hai già e ciò che devi procurarti. Le aree bordate in arancione sono scoperte.</p>${z('cover')}${items('asset')}${quick('asset')}`,
  opportunita: () =>
    `<h2>Dove puoi crescere?</h2><p class="lead">La priorità è impatto per probabilità, da 1 a 25.</p>${z('oppbars')}${items('opp')}${quick('opp')}`,
  rischi: () =>
    `<h2>Cosa può andare storto?</h2><p class="lead">I rischi in alto a destra pesano di più e vogliono una contromisura e un segnale d’allarme.</p>${z('matrix')}<div style="height:24px"></div>${items('risk')}${quick('risk')}`,
  economico: () =>
    `<h2>I conti tornano?</h2><p class="lead">Questo è il caso base, mese per mese per 36 mesi. Scrivi gli importi senza IVA: la calcola l’app e la conta nella cassa.</p>${z('kpi')}
<h3>Cosa vendi</h3>${items('linee')}
<h3>Personale</h3>${items('pers')}
<h3>Spese fisse</h3>${items('fissi')}
<h3>Investimenti e avvio</h3>${items('inv')}
<h3>Fare o comprare</h3><p class="lead" style="margin-top:0">Per le attività che non sono il cuore del business, confronta farle in casa o affidarle a un fornitore. Nei conti entra solo l’opzione scelta.</p>${z('mob')}${items('mob')}
<h3>IVA e imposte</h3><div class="g2">${sel('eco.iva', 'IVA', IVA, 'full')}</div><p class="note">Le aliquote di ogni voce partono dal 22%: sono una stima da confermare con il commercialista. Se non applichi l’IVA, scrivi i costi IVA inclusa.</p>${z('fisco')}
<h3>Tempi e capitale</h3><div class="g2"><label for="f-eco-data">Primo mese del piano<input id="f-eco-data" data-p="eco.data" type="month" value="${esc(P.eco.data)}"></label>${nin('eco.open', 'Mese in cui inizi a vendere', '1 = subito.')}${nin('eco.cap', 'Capitale proprio (€)')}${nin('eco.fin', 'Finanziamento (€)')}${nin('eco.tasso', 'Tasso annuo (%)')}${nin('eco.mesi', 'Durata del prestito (mesi)')}</div>
<details class="voce extra"${extra ? ' open' : ''} id="extra"><summary><b>Impostazioni avanzate</b><span>incassi, aliquote, stagionalità</span></summary><div class="g2" style="padding:18px 0">${nin('eco.pre', 'Mesi iniziali di soli interessi')}${nin('eco.gcli', 'Giorni per incassare', 'Quanto aspetti i clienti, da 0 a 90.')}${nin('eco.gfor', 'Giorni per pagare i fornitori', 'Da 0 a 90.')}${nin('eco.comm', 'Commissioni sulle vendite (%)')}${nin('eco.scorta', 'Scorta iniziale (€)')}${nin('eco.ivaScorta', 'IVA sulla scorta (%)')}${nin('eco.infp', 'Aumento annuo dei prezzi (%)')}${nin('eco.infc', 'Aumento annuo dei costi (%)')}${sel(
      'eco.regime',
      'Imposte',
      [
        ['societa', 'Società di capitali: IRES e IRAP'],
        ['unica', 'Aliquota unica'],
      ],
    )}${nin('eco.ires', 'IRES (%)')}${nin('eco.irap', 'IRAP (%)', 'Varia per regione e settore.')}${nin('eco.unica', 'Aliquota unica (%)', 'Ditta individuale o forfettario: chiedi al commercialista.')}${nin('eco.acc', 'Acconti delle imposte (%)', 'Di solito 100: anticipi le imposte dell’anno in corso.')}</div><p>Peso delle vendite per mese dell’anno. 100 è un mese normale.</p><div class="mesi">${MESE.map((m, i) => nin(`eco.stag.${i}`, m)).join('')}</div></details>
<h3>Conto economico e cassa</h3>${z('anni')}<details style="margin-top:24px"><summary>Come vengono fatti i conti</summary><p class="lead">I volumi crescono ogni mese fino al massimo indicato. Le imposte di un anno si pagano al mese 6 di quello dopo. Dal secondo anno si aggiungono due acconti, ai mesi 6 e 11, calcolati sull’imposta più bassa tra l’anno prima e quello in corso. Le perdite riducono gli utili successivi. La prima rata del prestito è nel mese 2. L’IVA si versa il mese dopo, oppure a maggio, agosto, novembre e marzo con l’1% di interessi. A dicembre si versa un acconto dell’88%. Un credito IVA si porta avanti senza chiederlo a rimborso.</p></details>`,
  scenari: () => {
    const row = [
      ['p', 'Prezzo (%)'],
      ['v', 'Volumi (%)'],
      ['g', 'Velocità di crescita (%)'],
      ['cv', 'Costi variabili (%)'],
      ['f', 'Spese fisse e personale (%)'],
      ['i', 'Investimenti (%)'],
      ['d', 'Ritardo dell’avvio (mesi)'],
      ['gg', 'Giorni in più per incassare'],
    ];
    return `<h2>E se va male? E se va bene?</h2><p class="lead">Ogni scenario cambia le ipotesi del caso base. Nel worst case peggiora tutto insieme: serve a decidere quando fermarti, non è la somma da avere in banca. I valori iniziali sono una proposta: adattali alla tua attività.</p><div class="leg"><span style="--c:var(--w)">Worst case</span><span style="--c:var(--b)">Caso base</span><span style="--c:var(--g)">Best case</span></div><div class="chart" id="chart"></div><h3>Confronto</h3>${z('cmp')}<h3>Variazioni rispetto al caso base</h3><div class="scroll"><table><thead><tr><th>Ipotesi</th><th>Worst</th><th>Best</th></tr></thead><tbody>${row.map(([k, l]) => `<tr><td>${l}</td>${['worst', 'best'].map((s) => `<td><input id="${fid(`sc.${s}.${k}`)}" aria-label="${l}, ${s} case" data-p="sc.${s}.${k}" data-n type="number" step="any" value="${P.sc[s][k] ?? ''}"></td>`).join('')}</tr>`).join('')}</tbody></table></div><h3>Dove si rompe il piano</h3><p class="lead" style="margin-top:0">Per ogni voce, il primo peggioramento che da solo porta la cassa sotto zero. In alto quelle con meno margine rispetto al tuo worst case. Chiediti quanto è plausibile ciascuna.</p>${z('rotture')}<h3>Quale leva pesa di più</h3><p class="lead" style="margin-top:0">Quanto scende la cassa minima se una sola voce peggiora del 10%. Dedica il tempo alle prime due o tre.</p>${z('sens')}<h3>Quando ti fermi</h3>${z('perdita')}<div class="g2">${nin('sc.fermo', 'Cassa sotto la quale ti fermi (€)', 'Decidila ora: a metà strada è molto più difficile.', 'full')}${area('sc.piano', 'Cosa fai se si avvicina il worst case', 'Cosa tagli, cosa rinvii, a chi chiedi denaro e come chiudi se raggiungi la soglia.')}</div>${gate('conti')}`;
  },
  decisioni: () =>
    `<h2>Cosa hai deciso, e perché?</h2><p class="lead">Registra le scelte, le alternative scartate e cosa ti farebbe cambiare idea. Così le ritrovi quando le condizioni cambiano.</p>${items('dec')}`,
  validazione: () =>
    `<h2>Cosa devi ancora dimostrare?</h2><p class="lead">Il registro raccoglie le affermazioni da cui dipende il piano. È un fatto se hai una prova, una stima se hai un calcolo, un’ipotesi se è solo un’idea tua o dell’IA. Verifica per prime quelle decisive e poco costose da provare.</p>${z('registro')}${z('ordine')}${items('hyp')}${z('ia')}<h3>Critiche ricevute</h3><p class="lead" style="margin-top:0">Fai leggere il <a href="#riepilogo">riepilogo</a> ad almeno tre persone: un esperto del settore, un commercialista e uno scettico. Le critiche simulate dall’IA aiutano a prepararti, ma non contano come lettori.</p>${items('crit')}${gate('critiche', nin('ver.critiche.n', 'Persone che hanno criticato il piano', '', 'full') + area('f.richiesta', 'La richiesta in una frase', 'Che cosa chiedi, per farne che cosa e che cosa offri in cambio.'))}<h3>Tutti i punti da rivedere</h3>${z('all')}`,
  riepilogo: () =>
    `<h2>Il piano in una pagina</h2><p class="lead">Si aggiorna da solo con quello che scrivi nei passi precedenti.</p><div class="chips" style="margin-bottom:28px"><button class="btn pri" data-x="stampa">Stampa o salva in PDF</button><button class="btn" data-x="csv">Scarica i conti mensili</button><button class="btn" data-x="json">Scarica una copia del piano</button><button class="btn" data-x="copy">Copia il testo</button><span><input type="file" id="imp" class="vh" accept=".json,application/json"><label for="imp" class="btn">Carica una copia</label></span></div>${z('doc')}`,
};

const yr = (t, f) =>
  `<tr${t[1] ? ' class="t"' : ''}><td>${t[0]}</td>${f.map((x) => `<td>${x}</td>`).join('')}</tr>`;
const annual = () =>
  `<div class="scroll"><table><thead><tr><th>Caso base</th><th>Anno 1</th><th>Anno 2</th><th>Anno 3</th></tr></thead><tbody>${[
    ['Ricavi', 0, 'ric', 1],
    ['Costi variabili', 0, 'vr', -1],
    ['Commissioni', 0, 'com', -1],
    ['Personale', 0, 'pers', -1],
    ['Spese fisse', 0, 'fissi', -1],
    ['Margine operativo lordo', 1, 'mol', 1],
    ['Ammortamenti', 0, 'amm', -1],
    ['Interessi', 0, 'oneri', -1],
    ['Imposte', 0, 'tax', -1],
    ['Utile netto', 1, 'netto', 1],
    ['Rimborso del prestito', 0, 'quota', -1],
    ['Imposte pagate, acconti compresi', 0, 'pagate', -1],
    ['IVA versata', 0, 'ivaVersata', -1],
    ['Cassa a fine anno', 1, 'cassa', 1],
  ]
    .map(([l, b, k, s]) =>
      yr(
        [l, b],
        R.base.anni.map((a) => ec(a[k] * s)),
      ),
    )
    .join('')}</tbody></table></div>`;
const cmp = () => {
  const S = [R.worst, R.base, R.best],
    m = (x) => (x ? 'anno ' + x : 'nessuno');
  return `<div class="scroll"><table><thead><tr><th></th><th>Worst</th><th>Base</th><th>Best</th></tr></thead><tbody>${yr(
    ['Ricavi anno 1'],
    S.map((s) => eur(s.anni[0].ric)),
  )}${yr(
    ['Ricavi anno 3'],
    S.map((s) => eur(s.anni[2].ric)),
  )}${yr(
    ['Utile netto anno 3'],
    S.map((s) => ec(s.anni[2].netto)),
  )}${yr(
    ['Ricavi di pareggio anno 3'],
    S.map((s) => eur(s.anni[2].pareggio)),
  )}${yr(
    ['Primo anno in utile'],
    S.map((s) => m(s.utile)),
  )}${yr(
    ['Cassa minima'],
    S.map((s) => ec(s.min)),
  )}${yr(
    ['Capitale che manca', 1],
    S.map((s) => eur(s.manca)),
  )}${yr(
    ['Cassa dopo 36 mesi', 1],
    S.map((s) => ec(s.finale)),
  )}</tbody></table></div>`;
};
const no = '<p class="lead">Compila prezzo e volumi nel piano economico per vedere i risultati.</p>';
const flist = (a) =>
  a
    .map(
      (x) =>
        `<li><span class="sev ${x.g ? 'g' : ''}">${x.g ? 'Critico' : 'Da chiarire'}</span><b>${esc(x.t)}</b>${esc(x.d)}</li>`,
    )
    .join('');
const SCENARI = [
  ['Worst', 'worst'],
  ['Base', 'base'],
  ['Best', 'best'],
];
/** Tabella dei punti di rottura, dalla leva con meno margine. */
const rotture = () => {
  if (R.base.min < 0) return '<p>La cassa finisce già nel caso base: prima sistema quello.</p>';
  const uso = (x) => (x.valore === null ? -1 : num(P.sc.worst[x.k]) / x.valore),
    u = (v, x) => `${conSegno(v)}${Math.abs(v) == 1 && x.unita == ' mesi' ? ' mese' : x.unita}`;
  return `<div class="scroll"><table><thead><tr><th>Se cambia solo questo</th><th>La cassa finisce con</th><th>Nel tuo worst case</th><th>Regge?</th></tr></thead><tbody>${[
    ...R.rotture,
  ]
    .sort((a, b) => uso(b) - uso(a))
    .map((x) => {
      const s = R.singoli.find((y) => y.k == x.k);
      return `<tr><td>${x.nome}</td><td>${x.valore === null ? 'non si rompe' : u(x.valore, x)}</td><td>${s ? u(s.valore, x) : 'nessuna variazione'}</td><td>${!s ? '' : s.min < 0 ? '<span class="neg">no</span>' : 'sì'}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
};
/** Costo economico delle due alternative di una voce fare o comprare. */
const confronto = (x, scenario) =>
  ['Interno', 'Esterno'].map((s) => costoAlternativa(P.eco, x, s, P.sc[scenario]).economico);
const migliore = (i, e) => (Math.abs(i - e) < 1 ? 'pari' : i < e ? 'interno' : 'esterno');
const Z = {
  'gate-domanda': zGate('domanda'),
  'gate-conti': zGate('conti'),
  'gate-critiche': zGate('critiche'),
  perdita: () => {
    if (!R.ok) return no;
    const max = P.ob.perdita;
    return `<p class="lead" style="margin-top:0">Capitale versato, debito da restituire e IVA da versare, meno la cassa rimasta, nel mese peggiore. Non conta quanto ricaveresti dai beni usati, i crediti da incassare, l’IVA a credito e le fatture o imposte ancora da pagare.</p><div class="figs">${SCENARI.map(([l, k]) => `<div>${l}<strong>${eur(R[k].perdita)}</strong></div>`).join('')}<div>La tua perdita massima<strong>${max === null ? 'da indicare' : eur(max)}</strong></div></div><p>${esc(uscita(P, R).testo)}</p>`;
  },
  registro: () => {
    const a = P.hyp.filter((x) => x.n.trim()),
      n = (e) => a.filter((x) => x.e == e).length;
    return a.length
      ? `<div class="figs">${[
          ['Fatti', 'Fatto'],
          ['Stime', 'Stima'],
          ['Ipotesi', 'Ipotesi'],
        ]
          .map(([l, e]) => `<div>${l}<strong>${n(e)}</strong></div>`)
          .join('')}</div>`
      : '';
  },
  ordine: () => {
    const a = P.hyp
      .filter((x) => x.n.trim() && x.i != '1' && (x.s == 'Da verificare' || x.s == 'In corso'))
      .sort((x, y) => y.i - x.i || (x.co ?? Infinity) - (y.co ?? Infinity) || 0);
    return a.length
      ? `<h3>Da provare per prime</h3><ol class="ordine">${a.map((x) => `<li><b>${esc(x.n)}</b>${[x.co === null ? 'costo da indicare' : `costo ${eur(x.co)}`, x.da ? `entro il ${data(x.da)}` : 'scadenza da indicare', x.sb.trim() || x.se !== null ? `sblocca: ${esc(x.sb.trim())}${x.se === null ? '' : ` ${eur(x.se)}`}` : ''].filter(Boolean).join(', ')}</li>`).join('')}</ol>`
      : '';
  },
  ia: () => {
    const a = daVerificare(P);
    return a.length
      ? `<h3>Proposte dell’IA da verificare</h3><p class="lead" style="margin-top:0">Sono nel piano, ma restano ipotesi. Controlla la fonte o il calcolo, poi confermale.</p><ul class="daver">${a
          .map(([k, i]) =>
            i === undefined
              ? `<li><span><b>${esc(ETICHETTE[k])}</b>${esc(get(k))}</span><button class="btn" data-ver="${k}">Ho verificato</button></li>`
              : `<li><span><b>${esc(elenco(P, k)[i].n || 'Senza nome')}</b>${esc(NOME[k])}</span><button class="btn" data-ver="${k}.${i}">Ho verificato</button></li>`,
          )
          .join('')}</ul>`
      : '';
  },
  quota: () => {
    const m = P.m;
    return R.ok && num(m.potenziali) && num(m.freq)
      ? `<h3>Quanto mercato ti serve</h3><p>Nel mese migliore il piano richiede circa ${nf.format(R.base.picco / m.freq)} clienti attivi, il ${n1.format((R.base.picco / m.freq / m.potenziali) * 100)}% di quelli potenziali.</p>`
      : '';
  },
  cover: () =>
    `<div class="cover">${CAT.map((c) => {
      const a = P.asset.filter((x) => x.c == c && x.n.trim());
      return `<div class="${a.length ? '' : 'no'}"><b>${c}</b>${a.map((x) => `<span>${esc(x.n)}${x.s == 'Disponibile' ? '' : ' (da ottenere)'}</span>`).join('') || 'Nessun asset'}</div>`;
    }).join('')}</div>`,
  oppbars: () => {
    const a = P.opp.filter((x) => x.n.trim()).sort((a, b) => b.i * b.p - a.i * a.p);
    return a.length
      ? `<div class="bars">${a.map((x) => `<div><span>${esc(x.n)}</span><span><u style="width:${x.i * x.p * 4}%"></u></span><span>${x.i * x.p}</span></div>`).join('')}</div>`
      : '';
  },
  matrix: () => {
    let h = '';
    for (let i = 5; i; i--) {
      h += `<div class="ax">${i}</div>`;
      for (let p = 1; p < 6; p++) {
        const r = P.risk.map((x, j) => [x, j + 1]).filter(([x]) => x.i == i && x.p == p && x.n.trim());
        h += `<div class="${i * p >= 12 ? 'h' : i * p >= 6 ? 'm' : ''}">${r.map(([x, j]) => `<b title="${esc(x.n)}">${j}</b>`).join('')}</div>`;
      }
    }
    return `<p class="note" style="margin:0 0 6px">In verticale l’impatto, in orizzontale la probabilità. I numeri seguono l’ordine dell’elenco.</p><div class="mx">${h}<div class="ax"></div>${[1, 2, 3, 4, 5].map((p) => `<div class="ax">${p}</div>`).join('')}</div><ol style="padding-left:22px;font-size:15px">${P.risk.map((x) => `<li>${esc(x.n || 'Senza nome')}: ${x.i * x.p} su 25</li>`).join('')}</ol>`;
  },
  mob: () => {
    const a = P.eco.mob.filter((x) => x.n.trim());
    if (!a.length || !R.ok) return '';
    return `<div class="scroll"><table class="mob"><thead><tr><th>Costo in 36 mesi</th><th>Interno</th><th>Esterno</th><th>Conviene</th></tr></thead>${a
      .map((x) => {
        const q = num(x.qt) ? indifferenza(x) : null;
        return `<tbody><tr class="t"><td colspan="4">${esc(x.n)}${q ? `<small>Pari costo a ${nf.format(q)} unità al mese</small>` : ''}</td></tr>${SCENARI.map(
          ([l, k]) => {
            const [i, e] = confronto(x, k);
            return `<tr><td>${l}</td><td>${eur(i)}</td><td>${eur(e)}</td><td>${migliore(i, e)}</td></tr>`;
          },
        ).join('')}</tbody>`;
      })
      .join(
        '',
      )}</table></div><p class="note" style="margin-bottom:16px">Costo di gestione più ammortamento, senza imposte e interessi. Valuta anche qualità, controllo e dipendenza dal fornitore.</p>`;
  },
  kpi: () =>
    R.ok
      ? `<div class="figs">${[
          ['Ricavi di pareggio, anno 3', eur(R.base.anni[2].pareggio)],
          ['Primo anno in utile', R.base.utile ? 'anno ' + R.base.utile : 'nessuno'],
          [`Cassa minima, mese ${R.base.minM}`, ec(R.base.min)],
        ]
          .map((x) => `<div>${x[0]}<strong>${x[1]}</strong></div>`)
          .join('')}</div>`
      : no,
  anni: () => (R.ok ? annual() : no),
  fisco: () => {
    if (!R.ok || !P.eco.iva || P.eco.iva == 'no') return '';
    const B = R.base,
      mese = B.righe.find((x) => -x.posizioneIva >= B.creditoIva - 0.5)?.m,
      oggi = B.righe[MESI - 1].posizioneIva;
    return `<p>${B.creditoIva >= 1 ? `Nel caso base anticipi fino a ${eur(B.creditoIva)} di IVA, al mese ${mese}. ` : ''}Dopo 36 mesi ${oggi < -0.5 ? `hai un credito IVA di ${eur(-oggi)}: è denaro tuo, ma non è in cassa` : oggi > 0.5 ? `devi ancora versare ${eur(oggi)} di IVA` : 'l’IVA è in pari'}.</p>`;
  },
  cmp: () => (R.ok ? cmp() : no),
  sens: () => {
    if (!R.ok) return no;
    const M = Math.max(1, R.peso[0].perdita);
    return `<div class="bars">${R.peso.map((x) => `<div><span>${x.nome}</span><span><u style="width:${Math.max(0, (x.perdita / M) * 100)}%;background:var(--w)"></u></span><span>${eur(-x.perdita)}</span></div>`).join('')}</div>`;
  },
  rotture: () => (R.ok ? rotture() : no),
  all: () => {
    const a = open();
    return a.length
      ? STEPS.map(([k, l]) => {
          const s = a.filter((x) => x.s == k);
          return s.length
            ? `<p style="margin-top:20px"><a href="#${k}" style="color:inherit;font-weight:600">${l}</a></p><ul class="find">${flist(s)}</ul>`
            : '';
        }).join('')
      : '<p>Nessun punto aperto. Fai rileggere il piano a qualcuno che non conosce l’idea.</p>';
  },
  doc: () => report(),
};
const report = () => {
  const f = P.f,
    m = P.m,
    dl = (a) =>
      `<dl>${a.map(([t, d]) => `<dt>${t}</dt><dd>${esc(d || 'Da completare')}</dd>`).join('')}</dl>`,
    ul = (a, g) =>
      a.length ? `<ul>${a.map((x) => `<li>${g(x)}</li>`).join('')}</ul>` : '<p>Da completare.</p>',
    nn = (a) => a.filter((x) => x.n.trim()),
    by = (a) => nn(a).sort((x, y) => y.i * y.p - x.i * x.p),
    o = open();
  return `<article class="doc" id="report"><h2>${esc(f.nome || 'Piano senza nome')}</h2>${P.esempio ? '<p>Esempio inventato: i dati non sono reali.</p>' : ''}<p style="font-size:18px;margin-top:10px">${esc(verdict())}</p>
<h3>Idea</h3>${dl([
    ['In una frase', f.idea],
    ['Che cosa vende', f.vende && VENDE.find(([v]) => v == f.vende)[1]],
    ['Problema', f.problema],
    ['Soluzione', f.soluzione],
    ['Perché noi', f.differenza],
    ['Ricavi', f.ricavo],
    ['Richiesta', f.richiesta],
  ])}
<h3>Obiettivi e limiti</h3>${dl([
    ['Reddito desiderato', P.ob.reddito === null ? '' : `${eur(P.ob.reddito)} netti al mese`],
    ['Tempo disponibile', P.ob.ore === null ? '' : `${n1.format(P.ob.ore)} ore a settimana`],
    [
      'Perdita massima',
      P.ob.perdita === null
        ? ''
        : `${eur(P.ob.perdita)}${R.ok ? `. Perdita possibile nel worst case: ${eur(R.worst.perdita)}` : ''}`,
    ],
  ])}
<h3>Verifiche per proseguire</h3>${verifiche(P, R)
    .map(
      (v) =>
        `<p><b>${v.t}</b> ${v.ok ? 'Criteri superati.' : 'Non ancora superata.'} Scelta: ${v.d.toLowerCase()}${v.q ? `. ${esc(v.q)}` : ''}</p>${criteri(v)}`,
    )
    .join('')}
<h3>Clienti e mercato</h3>${dl([
    ['Cliente tipo', f.cliente],
    ['Clienti potenziali', m.potenziali != null ? nf.format(m.potenziali) : ''],
    [
      'Prove',
      [
        m.prova,
        m.soglia != null
          ? `Soglia della prova: ${n1.format(m.soglia)} per proseguire${m.stop == null ? '' : `, ${n1.format(m.stop)} per fermarsi`}. Risultato: ${m.esito == null ? 'da inserire' : n1.format(m.esito)}`
          : '',
        [
          m.costo == null ? '' : `costo ${eur(m.costo)}`,
          m.entro ? `scadenza ${data(m.entro)}` : '',
          m.sblocca ? `sblocca: ${m.sblocca}` : '',
        ]
          .filter(Boolean)
          .join(', '),
        m.interviste != null ? `${m.interviste} potenziali clienti ascoltati` : '',
        m.paganti != null ? `${m.paganti} hanno pagato o prenotato` : '',
        m.prove,
      ]
        .filter(Boolean)
        .join('\n'),
    ],
  ])}
<h3>Concorrenti e alternative</h3>${ul(nn(P.comp), (x) => `<b>${esc(x.n)}</b>${x.pr ? ', prezzi: ' + esc(x.pr) : ''}${x.d ? '. Punti deboli: ' + esc(x.d) : ''}. ${x.q ? 'Perché noi: ' + esc(x.q) : 'Confronto da completare'}`)}
<h3>Asset</h3>${ul(nn(P.asset), (x) => `<b>${esc(x.n)}</b> (${esc(x.s.toLowerCase())})${x.q ? ': ' + esc(x.q) : ''}`)}
<h3>Opportunità</h3>${ul(by(P.opp), (x) => `<b>${esc(x.n)}</b>, priorità ${x.i * x.p} su 25, prova: ${esc(x.e.toLowerCase())}${x.q ? '. ' + esc(x.q) : ''}`)}
<h3>Rischi</h3>${ul(by(P.risk), (x) => `<b>${esc(x.n)}</b>, peso ${x.i * x.p} su 25. ${x.q ? 'Contromisura: ' + esc(x.q) : 'Contromisura da definire'}${x.a ? '. Segnale d’allarme: ' + esc(x.a) : ''}`)}
<h3>Piano economico</h3>${R.ok ? annual() : no}<h3>Worst, base e best case</h3>${
    R.ok
      ? cmp() +
        `<p style="margin-top:12px;font-size:14px">Variazioni sul caso base, worst e best: ${[
          ['prezzo', 'p', '%'],
          ['volumi', 'v', '%'],
          ['crescita', 'g', '%'],
          ['costi variabili', 'cv', '%'],
          ['spese fisse e personale', 'f', '%'],
          ['investimenti', 'i', '%'],
          ['ritardo', 'd', ' mesi'],
          ['incassi', 'gg', ' giorni'],
        ]
          .map(([l, k, u]) => `${l} ${num(P.sc.worst[k])}${u} e ${num(P.sc.best[k])}${u}`)
          .join(', ')}.</p>`
      : no
  }
<h3>Punti di rottura</h3>${R.ok ? rotture() : no}
<h3>Quando fermarsi</h3><p>${esc(uscita(P, R).testo)}</p><p>${esc(P.sc.piano || 'Piano da completare.')}</p>
<h3>Fare o comprare</h3>${ul(nn(P.eco.mob), (x) => `<b>${esc(x.n)}</b>: ${esc(x.s.toLowerCase())}${R.ok ? `. Conviene: ${SCENARI.map(([l, k]) => `${migliore(...confronto(x, k))} nel ${l.toLowerCase()}`).join(', ')}` : ''}${x.q ? '. ' + esc(x.q) : ''}`)}
<h3>Decisioni</h3>${ul(nn(P.dec), (x) => `<b>${esc(x.n)}</b> (${esc(x.s.toLowerCase())}${x.d ? ', ' + esc(x.d) : ''})${x.q ? '. Motivo: ' + esc(x.q) : ''}${x.a ? '. Alternative scartate: ' + esc(x.a) : ''}`)}
<h3>Registro delle ipotesi</h3>${ul(nn(P.hyp), (x) => `<b>${esc(x.n)}</b> (${esc(x.e.toLowerCase())}, ${esc(x.s.toLowerCase())})${x.f ? '. Fonte: ' + esc(x.f) : ''}${x.q ? '. Prova: ' + esc(x.q) : ''}${x.k ? '. Per proseguire: ' + esc(x.k) : ''}${x.x ? '. Per fermarsi: ' + esc(x.x) : ''}${x.co === null ? '' : '. Costo: ' + eur(x.co)}${x.da ? '. Scadenza: ' + data(x.da) : ''}${x.sb.trim() || x.se !== null ? `. Sblocca: ${esc(x.sb.trim())}${x.se === null ? '' : ` ${eur(x.se)}`}` : ''}`)}
<h3>Critiche e risposte</h3>${ul(nn(P.crit), (x) => `<b>${esc(x.n)}</b> (${esc(x.c.toLowerCase())}). ${x.q ? `Risposta, ${esc(x.e.toLowerCase())}: ${esc(x.q)}` : 'Risposta da scrivere'}`)}${daVerificare(P).length ? `<p>Il piano contiene ${daVerificare(P).length} proposte dell’IA non ancora verificate.</p>` : ''}
<h3>Punti da rivedere</h3>${o.length ? `<ul class="find">${flist(o)}</ul>` : '<p>Nessun punto aperto.</p>'}</article>`;
};

/* GRAFICO */
let hov = null;
const chart = () => {
  const c = $('chart');
  if (!c) return;
  if (!R.ok) {
    c.innerHTML = no;
    return;
  }
  const w = c.clientWidth,
    h = 330,
    l = 78,
    r = 16,
    t = 14,
    b = 30,
    S = [
      ['worst', '--w', 'Worst'],
      ['base', '--b', 'Base'],
      ['best', '--g', 'Best'],
    ],
    V = S.map(([k]) => [R[k].start, ...R[k].righe.map((x) => x.cassa)]),
    al = V.flat();
  let lo = Math.min(0, ...al),
    hi = Math.max(1, ...al);
  const raw = (hi - lo) / 5,
    pw = 10 ** Math.floor(Math.log10(raw)),
    st = [1, 2, 2.5, 5, 10].map((x) => x * pw).find((x) => x >= raw);
  lo = Math.floor(lo / st) * st;
  hi = Math.ceil(hi / st) * st;
  const X = (i) => l + ((w - l - r) * i) / MESI,
    Y = (v) => t + ((h - t - b) * (hi - v)) / (hi - lo);
  let s = '';
  for (let v = lo; v <= hi + st / 2; v += st)
    s += `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(${Math.abs(v) < 1 ? '--ink' : '--line'})"/><text x="${l - 8}" y="${Y(v) + 4}" text-anchor="end">${Math.abs(st) >= 1000 ? n1.format(v / 1000) + ' mila' : nf.format(v)}</text>`;
  for (const m of [0, 6, 12, 18, 24, 30, 36])
    s += `<text x="${X(m)}" y="${h - 8}" text-anchor="${m == 36 ? 'end' : 'middle'}">${m == 0 ? 'Avvio' : m}</text>`;
  V.forEach((v, j) => {
    s += `<path fill="none" stroke="var(${S[j][1]})" stroke-width="2" stroke-linejoin="round" d="M${v.map((y, i) => X(i).toFixed(1) + ' ' + Y(y).toFixed(1)).join('L')}"/><circle cx="${X(36)}" cy="${Y(v[36])}" r="4.5" fill="var(${S[j][1]})" stroke="var(--bg)" stroke-width="2"/>`;
  });
  c.innerHTML = `<p class="note" style="margin:0 0 4px">Denaro in cassa (€), mese per mese</p><svg viewBox="0 0 ${w} ${h}" role="img" tabindex="0" aria-label="Cassa nei tre scenari su 36 mesi. Usa le frecce per leggere i mesi.">${s}<line id="cx" y1="${t}" y2="${h - b}" stroke="var(--mut)" visibility="hidden"/></svg><div class="tip" hidden></div>`;
  const g = c.querySelector('svg'),
    tp = c.querySelector('.tip'),
    cx = c.querySelector('#cx');
  const show = (i) => {
    hov = i;
    if (i == null) {
      tp.hidden = true;
      cx.setAttribute('visibility', 'hidden');
      return;
    }
    cx.setAttribute('x1', X(i));
    cx.setAttribute('x2', X(i));
    cx.setAttribute('visibility', 'visible');
    tp.hidden = false;
    tp.innerHTML = `${i ? 'Mese ' + i : 'Avvio'}<br>Best ${eur(V[2][i])}<br>Base ${eur(V[1][i])}<br>Worst ${eur(V[0][i])}`;
    tp.style.left = (X(i) > w / 2 ? X(i) - tp.offsetWidth - 10 : X(i) + 10) + 'px';
  };
  g.onpointermove = (e) => {
    const x = e.clientX - g.getBoundingClientRect().left;
    show(Math.max(0, Math.min(36, Math.round(((x - l) / (w - l - r)) * 36))));
  };
  g.onpointerleave = () => show(null);
  g.onblur = () => show(null);
  g.onkeydown = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      show(Math.max(0, Math.min(36, (hov ?? 0) + d)));
    }
  };
};
const ro = new ResizeObserver(() => chart());

/* DISEGNO */
const live = () => {
  compute();
  $('name').textContent = P.f.nome || 'Piano senza nome';
  $('verdict').textContent = verdict();
  $('figs').innerHTML = R.ok
    ? [
        ['Worst', 'worst'],
        ['Base', 'base'],
        ['Best', 'best'],
      ]
        .map(([l, k]) => `<div>${l}, cassa dopo 36 mesi<strong>${eur(R[k].finale)}</strong></div>`)
        .join('')
    : '';
  $('nav').innerHTML = STEPS.map(([k, l]) => {
    const n = open(k).length;
    return `<a href="#${k}"${k == step ? ' aria-current="step"' : ''}>${l}${k == 'riepilogo' ? '' : n ? `<i title="${n} da rivedere">${n}</i>` : '<i class="ok">fatto</i>'}</a>`;
  }).join('');
  const a = step == 'riepilogo' || step == 'validazione' ? open().filter((x) => x.g) : open(step),
    tot = F.length,
    ok = F.filter((x) => x.ok).length;
  $('aside').innerHTML =
    `<h3>${step == 'riepilogo' || step == 'validazione' ? 'Punti critici' : 'Da rivedere qui'}</h3><ul>${flist(a) || '<li>Nessun punto aperto in questo passo.</li>'}</ul><p class="note">${ok} controlli superati su ${tot} in tutto il piano. Sono regole pratiche, non una garanzia.</p>`;
  for (const e of document.querySelectorAll('[data-z]')) e.innerHTML = Z[e.dataset.z]();
  for (const e of document.querySelectorAll('details[data-v]')) {
    const [k, i] = e.dataset.v.split('.'),
      x = elenco(P, k)[i];
    if (x) e.firstElementChild.innerHTML = titolo(k, x);
  }
  const s = $('pick').options[$('pick').selectedIndex];
  if (s) s.textContent = label(P);
  status();
  chart();
};
const label = (p) => (p.f.nome || 'Piano senza nome') + (p.esempio ? ' (esempio)' : '');
const pick = () => {
  const l = Object.values(plans).sort((a, b) => b.upd - a.upd);
  $('pick').innerHTML =
    l
      .map((p) => `<option value="${p.id}"${p.id == cur ? ' selected' : ''}>${esc(label(p))}</option>`)
      .join('') + (plans.esempio ? '' : '<option value="+es">Apri l’esempio</option>');
};
const draw = (top) => {
  P = plans[cur];
  compute();
  ro.disconnect();
  const i = STEPS.findIndex((s) => s[0] == step),
    a = STEPS[i - 1],
    b = STEPS[i + 1];
  $('main').innerHTML =
    VIEW[step]().replace('</p>', () => '</p>' + consulente.azioni()) +
    `<div class="foot">${a ? `<a class="btn" href="#${a[0]}">Indietro: ${a[1]}</a>` : '<span></span>'}${b ? `<a class="btn pri" href="#${b[0]}">Avanti: ${b[1]}</a>` : ''}</div>`;
  pick();
  live();
  if ($('chart')) ro.observe($('chart'));
  consulente.ridisegna();
  if (top) {
    const n = $('nav'),
      c = n.querySelector('[aria-current]');
    if (c) n.scrollLeft = c.offsetLeft - 60;
    const y = document.querySelector('.lay').offsetTop;
    if (scrollY > y) scrollTo(0, y);
  }
};
const route = () => {
  const h = location.hash.slice(1);
  step = STEPS.some((s) => s[0] == h) ? h : 'idea';
  draw(true);
};
let tt;
const toast = (m, undo) => {
  const t = $('toast');
  t.textContent = '';
  const s = document.createElement('span');
  s.textContent = m;
  t.append(s);
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Annulla';
    b.onclick = () => {
      undo();
      t.hidden = true;
    };
    t.append(b);
  }
  t.hidden = false;
  clearTimeout(tt);
  tt = setTimeout(() => (t.hidden = true), 8000);
};

/* CONSULENTE IA */
const applica = (prop) => {
  // Ritorna una funzione per annullare, oppure null se la proposta non è più applicabile.
  const pl = P,
    prima = JSON.stringify({ ...P, chat: [] });
  if (prop.sezione == 'campo') {
    const parti = prop.riferimento.split('.'),
      ultimo = parti.pop();
    parti.reduce((x, y) => x[y], P)[ultimo] = prop.voce.valore;
    P.ia[prop.riferimento] = true;
  } else {
    // Registro e critiche hanno già la loro etichetta; le altre voci restano segnate finché non le verifichi.
    const a = elenco(P, prop.sezione),
      ia = !['hyp', 'crit'].includes(prop.sezione);
    if (prop.azione == 'aggiungi') {
      const vuota = a.findIndex((x) => !x.n.trim());
      if (vuota >= 0) a.splice(vuota, 1);
      a.push(clean(prop.sezione, { ...DEF[prop.sezione], ...prop.voce, ia }));
    } else {
      const x = a.find((y) => y.n.trim().toLowerCase() == prop.riferimento.trim().toLowerCase());
      if (!x) return null;
      Object.assign(x, clean(prop.sezione, { ...x, ...prop.voce, ia }));
    }
  }
  dirty();
  draw();
  return () => {
    const chat = pl.chat;
    Object.assign(pl, norm(JSON.parse(prima)), { chat, upd: Date.now() });
    if (P == pl) {
      dirty();
      draw();
    } else push(pl);
  };
};
const consulente = creaConsulente({
  piano: () => P,
  passo: () => step,
  aperti: () => open().map((x) => x.t),
  risultati: () => {
    const s = (x) => ({
      ricaviAnnui: x.anni.map((y) => Math.round(y.ric)),
      utileNettoAnnuo: x.anni.map((y) => Math.round(y.netto)),
      cassaMinima: Math.round(x.min),
      meseCassaMinima: x.minM,
      primoAnnoInUtile: x.utile,
      cassaDopo36Mesi: Math.round(x.finale),
      creditoIvaMassimo: Math.round(x.creditoIva),
      perditaPossibile: Math.round(x.perdita),
    });
    const leve = (a, f) => Object.fromEntries(a.map((x) => [x.nome, f(x)]));
    return R.ok
      ? {
          worst: s(R.worst),
          base: s(R.base),
          best: s(R.best),
          puntiDiRottura: leve(R.rotture, (x) =>
            x.valore === null ? 'nessuno' : conSegno(x.valore) + x.unita,
          ),
          cassaMinimaPersaSePeggioraDel10: leve(R.peso, (x) => Math.round(x.perdita)),
          cassaMinimaConUnSoloImprevisto: leve(R.singoli, (x) => Math.round(x.min)),
        }
      : null;
  },
  applica,
  salva: () => dirty(),
  avvisa: (...a) => toast(...a),
});

/* FILE */
const slug = () =>
  (P.f.nome || 'piano')
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 50);
const scarica = (est, tipo, dati) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([dati], { type: tipo }));
  a.download = `business-plan-${slug()}.${est}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};
const COLONNE = [
  ['Unità', 'vol'],
  ['Ricavi', 'ric'],
  ['Costi variabili', 'vr'],
  ['Commissioni', 'com'],
  ['Personale', 'pers'],
  ['Spese fisse', 'fissi'],
  ['Ammortamenti', 'amm'],
  ['Interessi', 'oneri'],
  ['Rimborso prestito', 'quota'],
  ['Investimenti e scorta', 'spesa'],
  ['Imposte di competenza', 'tax'],
  ['Imposte pagate', 'pagate'],
  ['IVA versata', 'ivaVersata'],
  ['Posizione IVA', 'posizioneIva'],
  ['Utile netto', 'netto'],
  ['Cassa', 'cassa'],
];
const OUT = {
  stampa: () => print(),
  json: () => scarica('json', 'application/json', JSON.stringify(P, null, 2)),
  csv: () => {
    const f = (x) => String(Math.round(x * 100) / 100).replace('.', ',');
    const righe = Object.entries({ Worst: R.worst, Base: R.base, Best: R.best }).flatMap(([l, s]) =>
      s.righe.map((x) => [l, x.m, ...COLONNE.map(([, k]) => f(x[k]))].join(';')),
    );
    const testa = ['Scenario', 'Mese', ...COLONNE.map((c) => c[0])].join(';');
    scarica('csv', 'text/csv', '\ufeff' + [testa, ...righe].join('\r\n'));
  },
  copy: async () => {
    try {
      await navigator.clipboard.writeText($('report').innerText);
      toast('Testo copiato.');
    } catch {
      toast('Il browser non permette la copia: seleziona il testo a mano.');
    }
  },
};

/* EVENTI */
document.addEventListener('input', (e) => {
  const t = e.target,
    p = t.dataset?.p;
  if (!p) return;
  const k = p.split('.'),
    ultimo = k.pop();
  k.reduce((x, y) => x[y], P)[ultimo] =
    'n' in t.dataset ? (t.value === '' || !isFinite(t.value) ? null : Number(t.value)) : t.value;
  if (P.ia[p]) {
    delete P.ia[p]; // valore riscritto a mano
    t.closest('label')?.querySelector('.ia')?.remove();
  }
  dirty();
  live();
});
document.addEventListener('change', (e) => {
  if (e.target.dataset?.p == 'tipo') draw();
  if (e.target.id != 'imp') return;
  const f = e.target.files[0];
  if (!f) return;
  f.text()
    .then((x) => {
      const o = JSON.parse(x);
      if (!o?.f || !o?.eco) throw new Error('formato');
      flush();
      const p = norm(o);
      p.id = blank().id;
      apri(p);
      dirty();
      toast('Piano caricato.');
    })
    .catch(() => toast('Questo file non è una copia di un piano.'));
  e.target.value = '';
});
document.addEventListener(
  'toggle',
  (e) => {
    if (e.target.id == 'extra') extra = e.target.open;
    const v = e.target.dataset?.v;
    if (!v) return;
    const [k, i] = v.split('.'),
      x = elenco(P, k)[i];
    if (x) aperte[e.target.open ? 'add' : 'delete'](x);
  },
  true,
);
const apri = (p) => {
  plans[p.id] = p;
  cur = p.id;
  P = p;
  ricorda();
  draw();
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.add) {
    const a = elenco(P, d.add),
      x = { ...DEF[d.add] };
    a.push(x);
    aperte.add(x);
    dirty();
    draw();
    const c = $(fid(`${ECO.includes(d.add) ? 'eco.' : ''}${d.add}.${a.length - 1}.n`));
    c.focus();
    c.scrollIntoView({ block: 'center' });
  } else if (d.del) {
    const [k, i] = d.del.split('.'),
      pl = P,
      a = elenco(P, k),
      [x] = a.splice(+i, 1);
    dirty();
    draw();
    toast('Voce eliminata.', () => {
      a.splice(+i, 0, x);
      if (P == pl) {
        dirty();
        draw();
      } else {
        pl.upd = Date.now();
        push(pl);
      }
    });
  } else if (d.q) {
    const x = { ...DEF[d.q], n: d.v };
    if (d.c !== '') x.c = (d.q == 'asset' ? CAT : RCAT)[d.c];
    P[d.q].push(x);
    dirty();
    draw();
    toast('Aggiunto. Apri la voce per completare i dettagli.');
  } else if (d.ver) {
    const pl = P,
      [k, i] = d.ver.split('.'),
      voce = Object.hasOwn(SCH, k) && elenco(P, k)[i];
    const segna = (ia) => {
      if (voce) ia ? (voce.ia = true) : delete voce.ia;
      else if (ia) pl.ia[d.ver] = true;
      else delete pl.ia[d.ver];
      if (P == pl) {
        dirty();
        draw();
      } else {
        pl.upd = Date.now();
        push(pl);
      }
    };
    segna(false);
    toast('Segnata come verificata.', () => segna(true));
  } else if (d.approfondisci) {
    const [k, i] = d.approfondisci.split('.');
    consulente.approfondisci(k, P[k][i]);
  } else if (d.x) OUT[d.x]();
  else if (b.id == 'new') {
    $('nf').reset();
    $('dlg').showModal();
  } else if (b.id == 'nx') $('dlg').close();
  else if (b.id == 'delplan') {
    const p = P;
    flush();
    delete plans[p.id];
    if (p.upd) coda = coda.then(() => api('DELETE', p.id)).catch(() => {});
    apri(plans[latest()] || norm(example()));
    toast(`“${p.f.nome || 'Piano'}” eliminato.`, () => {
      apri(p);
      if (p.upd) dirty();
    });
  }
});
$('nf').onsubmit = (e) => {
  e.preventDefault();
  flush();
  const p = blank();
  p.f.nome = $('nn').value.trim();
  p.tipo = $('nt').value;
  $('dlg').close();
  step = 'idea';
  history.replaceState(null, '', '#idea');
  apri(p);
  dirty();
};
$('pick').onchange = (e) => {
  flush();
  apri(e.target.value == '+es' ? norm(example()) : plans[e.target.value]);
};
addEventListener('hashchange', route);
addEventListener('beforeunload', (e) => {
  if (!timer) return;
  api('PUT', P.id, P, true).catch(() => {});
  if (mode == 'errore') e.preventDefault();
});

/* AVVIO */
$('nt').innerHTML = Object.entries(TIPI)
  .map(([k, l]) => `<option value="${k}">${l}</option>`)
  .join('');
try {
  const [salvati] = await Promise.all([api('GET'), consulente.avvia()]);
  for (const x of salvati) {
    const p = norm(x);
    plans[p.id] = p;
  }
} catch {
  mode = 'errore';
}
let ultimo;
try {
  ultimo = localStorage.getItem('bpa-ultimo');
} catch {}
cur = plans[ultimo] ? ultimo : latest();
if (!cur) {
  plans.esempio = norm(example());
  cur = 'esempio';
}
route();
