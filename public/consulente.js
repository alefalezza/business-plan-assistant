/* Pannello del consulente IA: conversazione, azioni guidate e proposte da accettare. */
import { ECO, ETICHETTE, NOME, SCH, STEPS, giorno } from './dati.js';
import { esc } from './formati.js';

/** Azioni per passo: [etichetta, richiesta, cerca sul web] */
const AZIONI = {
  idea: [
    [
      'Intervistami sull’idea',
      'Intervistami per mettere a fuoco l’idea. Fai una sola domanda alla volta, partendo da ciò che nel piano è vuoto o vago. Quando una mia risposta basta, proponi il testo per il campo corrispondente e passa alla domanda successiva.',
    ],
    [
      'Trova i punti deboli',
      'Quali sono i tre punti più deboli dell’idea? Per ognuno spiega perché e cosa potrei fare.',
    ],
    [
      'Proponi varianti',
      'Proponi tre varianti concrete dell’idea adatte a un piccolo business, con vantaggi e svantaggi di ognuna.',
    ],
  ],
  mercato: [
    [
      'Prepara le interviste',
      'Prepara una traccia di sette domande per parlare con i potenziali clienti. Chiedi cosa hanno fatto e speso finora, non se l’idea piace. Poi proponi una prova economica della domanda e la soglia da raggiungere, da fissare prima di iniziare.',
    ],
    [
      'Cerca concorrenti',
      'Cerca sul web concorrenti reali della mia attività, partendo dalla zona indicata nel piano. Per ognuno indica prezzi, punti di forza e punti deboli solo se li trovi, e proponili come concorrenti da aggiungere.',
      true,
    ],
    [
      'Confrontami con i concorrenti',
      'Confronta la mia offerta con i concorrenti elencati. Dove sono più debole? Completa le voci dei concorrenti in cui manca il motivo per scegliere me.',
    ],
    [
      'Come verifico la domanda?',
      'Proponi tre verifiche economiche della domanda, fattibili in due settimane, con un risultato misurabile per proseguire e uno per fermarsi, costo, scadenza e spesa che sbloccano. Aggiungile come ipotesi da verificare.',
    ],
  ],
  asset: [
    [
      'Trova asset che non vedo',
      'Aiutami a trovare asset che potrei avere e non ho elencato: competenze, relazioni, strumenti, dati. Fammi prima due o tre domande, poi proponi le voci.',
    ],
    [
      'Quali strumenti e competenze servono?',
      'Quali strumenti e competenze mancano per partire? Proponili come asset da ottenere, dal più importante, dicendo come procurarseli spendendo poco.',
    ],
    [
      'Come ottengo ciò che manca?',
      'Per ogni asset ancora da ottenere proponi il modo più semplice ed economico per averlo e aggiorna la voce.',
    ],
  ],
  opportunita: [
    [
      'Trova opportunità',
      'Proponi cinque opportunità non ancora elencate, collegandole ai miei asset. Dai la priorità a quelle che richiedono poco capitale.',
    ],
    [
      'Cerca bandi e tendenze',
      'Cerca sul web bandi, contributi e tendenze di settore attuali e utili alla mia attività. Indica scadenze e requisiti solo se li trovi.',
      true,
    ],
    [
      'Come colgo le principali?',
      'Per le opportunità con priorità più alta proponi un primo passo concreto e completa le voci in cui manca.',
    ],
  ],
  rischi: [
    [
      'Trova rischi che mi sfuggono',
      'Proponi cinque rischi specifici della mia attività non ancora elencati, con impatto, probabilità, una contromisura e un segnale d’allarme misurabile.',
    ],
    [
      'Proponi soluzioni',
      'Per i rischi più pesanti, e per quelli senza contromisura, proponi soluzioni concrete con costo indicativo e, dove manca, un segnale d’allarme misurabile. Aggiorna le voci.',
    ],
    [
      'Immagina il fallimento',
      'Immagina che tra due anni l’attività sia fallita. Racconta le tre cause più probabili guardando il piano e cosa avrei dovuto fare prima.',
    ],
  ],
  economico: [
    [
      'Trova costi dimenticati',
      'Quali costi ho probabilmente dimenticato o sottostimato? Proponili come spese, persone o investimenti da aggiungere e segnala che gli importi sono stime. Indica l’aliquota IVA di ciascuna.',
    ],
    [
      'Cerca prezzi e costi tipici',
      'Cerca sul web prezzi e costi tipici per attività come la mia e confrontali con i miei numeri. Indica le fonti.',
      true,
    ],
    [
      'Migliora il risultato',
      'Quali tre leve migliorano di più cassa e utile? Spiega l’effetto usando solo i numeri del piano.',
    ],
    [
      'Cosa faccio e cosa compro?',
      'Quali attività che non sono il cuore del business mi conviene fare in casa e quali affidare a un fornitore? Proponile nella sezione mob con costi stimati per entrambe le opzioni, segnalando che sono stime, e lascia la scelta da decidere.',
    ],
  ],
  scenari: [
    [
      'Rendi realistici gli scenari',
      'Guarda i punti di rottura nei risultati e dimmi quali sono plausibili nel mio settore. Poi valuta se le variazioni di worst e best case sono realistiche per il mio settore e proponi valori diversi dove serve, spiegando perché.',
    ],
    [
      'Piano per il worst case',
      'Prepara un piano d’azione se si avvicina il worst case: tre segnali da controllare nei primi mesi, con una soglia, e cosa fare per ognuno. Tieni conto della perdita massima e della soglia di cassa per fermarsi (sc.fermo), se ci sono. Proponi il testo per il campo sc.piano e aggiungi le scelte come decisioni da prendere.',
    ],
  ],
  decisioni: [
    [
      'Cosa devo decidere?',
      'Quali decisioni importanti devo ancora prendere guardando il piano? Proponile in ordine di urgenza.',
    ],
    [
      'Confronta le alternative',
      'Per la decisione aperta più urgente confronta le alternative con vantaggi, svantaggi e costi. Dimmi quale sceglieresti e perché.',
    ],
  ],
  validazione: [
    [
      'Fammi le domande scomode',
      'Leggi il piano come farebbero una banca, un esperto del settore e uno scettico. Proponi le cinque critiche più difficili come voci della sezione crit, senza scrivere la risposta al posto mio.',
    ],
    [
      'Trova ipotesi nascoste',
      'Quali cose sto dando per scontate? Proponi le ipotesi da verificare da cui dipende il piano, con una prova economica, i risultati per proseguire e per fermarsi, il costo, la scadenza e la spesa che la prova sblocca.',
    ],
    [
      'Da dove comincio?',
      'Metti in ordine i punti aperti e dimmi i primi tre da affrontare questa settimana, con il primo passo di ognuno.',
    ],
  ],
  riepilogo: [
    [
      'Scrivi la richiesta',
      'Proponi una frase per la richiesta: che cosa chiedo, per farne che cosa e che cosa offro in cambio, usando solo i numeri del piano.',
    ],
    [
      'Parere da finanziatore',
      'Leggi tutto il piano come un finanziatore prudente: cosa convince, cosa no, cosa vorresti vedere prima di dare soldi.',
    ],
    ['Prossime tre mosse', 'Quali sono le tre mosse più urgenti? Sii concreto.'],
  ],
};

const numero = (v) => {
  const t = String(v).replace(/[€%\s]/g, '');
  const x = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t);
  return t !== '' && isFinite(x) ? x : null;
};

/** Controlla una proposta del modello: ritorna una versione sicura oppure null. */
export function verifica(p) {
  const campi = (Array.isArray(p?.campi) ? p.campi : []).filter((c) => typeof c?.campo == 'string');
  const base = {
    azione: p?.azione,
    sezione: p?.sezione,
    riferimento: String(p?.riferimento ?? ''),
    perche: String(p?.perche ?? ''),
  };
  if (p?.sezione == 'campo') {
    if (!Object.hasOwn(ETICHETTE, base.riferimento) || !campi.length) return null;
    const testo = /^f\.|^m\.(prov[ae]|sblocca)$|^sc\.piano$/.test(base.riferimento);
    const valore = testo ? String(campi[0].valore) : numero(campi[0].valore);
    return valore === null ? null : { ...base, azione: 'modifica', voce: { valore } };
  }
  if (!Object.hasOwn(SCH, p?.sezione) || !['aggiungi', 'modifica'].includes(p.azione)) return null;
  const voce = {};
  for (const [c, , t] of SCH[p.sezione]) {
    const x = campi.find((y) => y.campo == c);
    if (!x) continue;
    const v = t == 'x' ? numero(x.valore) : t == 'd' ? giorno(String(x.valore)) || null : String(x.valore);
    if (v === null || (Array.isArray(t) && !t.some((o) => o[0] == v))) continue;
    voce[c] = v;
  }
  // Ciò che arriva dall'IA resta un'ipotesi finché la persona non lo verifica.
  if (p.sezione == 'hyp' || p.sezione == 'crit') {
    delete voce.e;
    if (voce.s == 'Confermata') delete voce.s;
    if (Object.keys(voce).length && (p.azione == 'aggiungi' || voce.n || voce.f || voce.q))
      voce.e = 'Ipotesi';
    if (p.sezione == 'crit' && p.azione == 'aggiungi') voce.c = 'Simulazione IA';
  }
  if (p.azione == 'aggiungi' ? !voce.n?.trim() : !base.riferimento || !Object.keys(voce).length) return null;
  return { ...base, voce };
}

export function creaConsulente({ piano, passo, aperti, risultati, applica, salva, avvisa }) {
  const $ = (i) => document.getElementById(i);
  let attivo = false,
    modello = '',
    aperto = false,
    invio = null; // { piano, controllo, testo, fase }

  const descrivi = (p) => {
    const voci =
      p.sezione == 'campo'
        ? [[ETICHETTE[p.riferimento], p.voce.valore]]
        : SCH[p.sezione]
            .filter(([c]) => c in p.voce && !(c == 'n' && p.azione == 'aggiungi'))
            .map(([c, l, t]) => [l, Array.isArray(t) ? t.find((o) => o[0] == p.voce[c])[1] : p.voce[c]])
            .filter(([, v]) => v !== '');
    const titolo =
      p.sezione == 'campo'
        ? 'Compila un campo'
        : p.azione == 'aggiungi'
          ? `Aggiungi ${NOME[p.sezione]}: ${p.voce.n}`
          : `Aggiorna ${NOME[p.sezione]}: ${p.riferimento}`;
    return `<b>${esc(titolo)}</b><dl>${voci.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${p.perche ? `<p>${esc(p.perche)}</p>` : ''}`;
  };
  const proposte = (msg, i) => {
    const buone = msg.prop.map((p, j) => [p, j]).filter(([p]) => verificaSalvata(p));
    if (!buone.length) return '';
    const attesa = buone.filter(([p]) => !p.st);
    return `<div class="prop">${buone.map(([p, j]) => `<div class="card${p.st ? ' fatta' : ''}">${descrivi(p)}${p.st ? `<span class="sev">${p.st == 'ok' ? 'Inserita nel piano' : 'Scartata'}</span>` : `<div class="chips"><button class="btn pri" data-ok="${i}.${j}">Inserisci</button><button class="btn" data-no="${i}.${j}">Scarta</button></div>`}</div>`).join('')}${attesa.length > 1 ? `<button class="btn" data-tutte="${i}">Inserisci tutte (${attesa.length})</button>` : ''}</div>`;
  };
  // Le proposte salvate possono arrivare da un file caricato: si ricontrollano prima di mostrarle.
  const verificaSalvata = (p) =>
    p?.voce &&
    (p.sezione == 'campo'
      ? Object.hasOwn(ETICHETTE, p.riferimento ?? '')
      : Object.hasOwn(SCH, p.sezione ?? '') &&
        SCH[p.sezione].every(
          ([c, , t]) => !(c in p.voce) || !Array.isArray(t) || t.some((o) => o[0] == p.voce[c]),
        ));
  const fonti = (f) =>
    f?.length
      ? `<p class="fonti">Fonti: ${f
          .filter((x) => /^https?:\/\//.test(x.url))
          .map(
            (x) =>
              `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.titolo || x.url)}</a>`,
          )
          .join(', ')}</p>`
      : '';

  const disegna = () => {
    document.body.classList.toggle('chat', aperto);
    $('consulente').hidden = !aperto;
    if (!aperto) return;
    const P = piano(),
      mio = invio?.piano == P;
    $('conv').innerHTML = !attivo
      ? `<p><b>Il consulente IA non è ancora attivo.</b></p><p>Serve una chiave API di Anthropic. Scrivila nel file <code>.env</code> alla voce <code>ANTHROPIC_API_KEY</code>, poi esegui <code>docker compose up -d</code>. Tutto il resto dell’app funziona anche senza.</p>`
      : (P.chat
          .map((m, i) =>
            m.r == 'u'
              ? `<div class="io">${esc(m.t)}</div>`
              : `<div class="lui">${m.t ? `<div class="testo">${esc(m.t)}</div>` : ''}${fonti(m.fonti)}${proposte(m, i)}</div>`,
          )
          .join('') ||
          '<p>Chiedi un consiglio, fatti intervistare o fatti proporre rischi, soluzioni e opportunità. Nulla entra nel piano senza il tuo sì.</p>') +
        (mio
          ? `<div class="lui"><div class="testo" id="flusso"></div><p class="sev" id="fase"></p></div>`
          : '');
    $('azioni-ia').innerHTML =
      attivo && !invio
        ? AZIONI[passo()]
            .map(([l], i) => `<button class="btn" data-azione="${i}">${esc(l)}</button>`)
            .join('')
        : '';
    $('scrivi').hidden = !attivo;
    $('invia').hidden = !!invio;
    $('ferma').hidden = !invio;
    if (mio) aggiornaFlusso();
    $('conv').scrollTop = $('conv').scrollHeight;
  };
  const aggiornaFlusso = () => {
    if (!$('flusso')) return;
    const c = $('conv'),
      giu = c.scrollHeight - c.scrollTop - c.clientHeight < 80;
    $('flusso').textContent = invio.testo;
    $('fase').textContent = invio.fase;
    if (giu) c.scrollTop = c.scrollHeight;
  };

  const chiedi = async (testo, web = false) => {
    if (invio || !testo.trim()) return;
    const P = piano();
    P.chat.push({ r: 'u', t: testo.trim(), prop: [], fonti: [] });
    const mio = (invio = {
      piano: P,
      controllo: new AbortController(),
      testo: '',
      fase: 'Sto leggendo il piano.',
    });
    const msg = { r: 'a', t: '', prop: [], fonti: [] };
    aperto = true;
    salva();
    disegna();
    let errore = '';
    try {
      const { chat, ...resto } = P;
      const r = await fetch('/api/consulente', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: mio.controllo.signal,
        body: JSON.stringify({
          web,
          passo: STEPS.find((s) => s[0] == passo())[1],
          piano: resto,
          risultati: risultati(),
          aperti: aperti(),
          messaggi: chat.slice(-20).map((m) => ({
            ruolo: m.r == 'u' ? 'user' : 'assistant',
            testo:
              m.t +
              (m.prop.length
                ? `\n[Proposte: ${m.prop.map((p) => `${p.azione} ${p.sezione} ${p.voce?.n || p.riferimento} (${p.st == 'ok' ? 'accettata' : p.st == 'no' ? 'scartata' : 'in attesa'})`).join('; ')}]`
                : ''),
          })),
        }),
      });
      if (!r.ok) throw new Error();
      const lettore = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let resto2 = '';
      for (;;) {
        const { done, value } = await lettore.read();
        if (done) break;
        const righe = (resto2 + value).split('\n');
        resto2 = righe.pop();
        for (const riga of righe) {
          if (!riga) continue;
          const e = JSON.parse(riga);
          if (e.tipo == 'testo') {
            mio.testo += e.dato;
            mio.fase = '';
          } else if (e.tipo == 'fase') mio.fase = e.dato;
          else if (e.tipo == 'proposte') msg.prop.push(...e.dato.map(verifica).filter(Boolean));
          else if (e.tipo == 'fonte') {
            if (!msg.fonti.some((f) => f.url == e.dato.url)) msg.fonti.push(e.dato);
          } else if (e.tipo == 'errore') errore = e.dato;
        }
        if (piano() == P) aggiornaFlusso();
      }
    } catch {
      if (!mio.controllo.signal.aborted)
        errore = 'Il consulente non ha risposto. Controlla la connessione e riprova.';
    }
    msg.t = mio.testo.trim();
    invio = null;
    if (msg.t || msg.prop.length) P.chat.push(msg);
    else if (errore || mio.controllo.signal.aborted) {
      P.chat.pop(); // domanda senza risposta: torna nel campo di testo
      if (!$('testo').value) $('testo').value = testo;
    }
    P.chat = P.chat.slice(-60);
    if (piano() == P) salva();
    if (errore) avvisa(errore);
    disegna();
  };

  const accetta = (p) => {
    const annulla = applica(p);
    if (!annulla) {
      avvisa('La voce da aggiornare non esiste più nel piano.');
      return null;
    }
    p.st = 'ok';
    return () => {
      p.st = undefined;
      annulla();
      disegna();
    };
  };

  $('apri-ia').onclick = () => {
    aperto = !aperto;
    disegna();
    if (aperto && attivo) $('testo').focus();
  };
  $('chiudi-ia').onclick = () => {
    aperto = false;
    disegna();
    $('apri-ia').focus();
  };
  $('scrivi').onsubmit = (e) => {
    e.preventDefault();
    const t = $('testo').value;
    if (invio || !t.trim()) return;
    $('testo').value = '';
    chiedi(t, $('web').checked);
  };
  $('testo').onkeydown = (e) => {
    if (e.key == 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      $('scrivi').requestSubmit();
    }
  };
  $('ferma').onclick = () => invio?.controllo.abort();
  $('svuota').onclick = () => {
    if (invio) return;
    const P = piano(),
      prima = P.chat;
    if (!prima.length) return;
    P.chat = [];
    salva();
    disegna();
    avvisa('Conversazione cancellata.', () => {
      P.chat = prima;
      salva();
      disegna();
    });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const { azione, ok, no, tutte } = b.dataset,
      P = piano();
    if (azione) {
      const [, t, web] = AZIONI[passo()][azione];
      chiedi(t, !!web || $('web').checked);
    } else if (ok || no) {
      const [i, j] = (ok || no).split('.'),
        p = P.chat[i].prop[j];
      if (no) p.st = 'no';
      const annulla = ok && accetta(p);
      salva();
      disegna();
      if (annulla) avvisa('Inserita nel piano.', annulla);
    } else if (tutte) {
      const fatte = P.chat[tutte].prop
        .filter((p) => !p.st && verificaSalvata(p))
        .map(accetta)
        .filter(Boolean);
      salva();
      disegna();
      if (fatte.length)
        avvisa(`${fatte.length} proposte inserite nel piano.`, () => fatte.reverse().forEach((f) => f()));
    }
  });

  return {
    get attivo() {
      return attivo;
    },
    async avvia() {
      const s = await (await fetch('/api/stato')).json();
      attivo = s.ia;
      modello = s.modello;
      $('modello').textContent = attivo
        ? `Modello ${modello}. I dati del piano vengono inviati ad Anthropic quando fai una domanda.`
        : '';
    },
    /** Pulsanti mostrati in cima al passo. */
    azioni: () =>
      attivo
        ? `<div class="chips guida" aria-label="Azioni del consulente IA">${AZIONI[passo()].map(([l], i) => `<button class="btn" data-azione="${i}">${esc(l)}</button>`).join('')}</div>`
        : '',
    ridisegna: disegna,
    approfondisci(k, x) {
      const domanda = {
        comp: 'Analizza a fondo questo concorrente: cosa fa meglio di me, dove è vulnerabile e come posso differenziarmi.',
        asset: 'Come posso sfruttare meglio questo asset, o ottenerlo se mi manca? Quali limiti ha?',
        opp: 'Quanto è solida questa opportunità? Cosa serve per coglierla, quanto costa provarci e qual è il primo passo?',
        risk: 'Quali sono le cause, i segnali che lo anticipano e due o tre soluzioni con costo indicativo?',
        dec: 'Confronta le alternative con vantaggi, svantaggi e costi, poi dimmi quale sceglieresti.',
        hyp: 'Come posso verificarla in modo rapido ed economico, e quale risultato la confermerebbe?',
        crit: 'Quanto è fondata questa critica e quale fatto o calcolo mi serve per rispondere?',
      }[k];
      chiedi(
        `Approfondiamo “${x.n || 'senza nome'}” (${NOME[k]}). ${domanda} Alla fine proponi come aggiornare la voce.`,
        $('web').checked,
      );
    },
  };
}
