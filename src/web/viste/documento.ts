/* Il piano in una pagina: documento da leggere, stampare o copiare. */
import { html, nothing } from 'lit-html';
import { daVerificare } from '../../shared/dominio/daVerificare.ts';
import { giudizio } from '../../shared/dominio/giudizio.ts';
import { LEVE } from '../../shared/dominio/leve.ts';
import { valutaUscita } from '../../shared/dominio/uscita.ts';
import { dataItaliana, euro, formattaDecimale, formattaIntero, numero } from '../../shared/formati.ts';
import { conNome, OPZIONI_VENDITA, type Piano, priorita } from '../../shared/schema/piano.ts';
import type { Voce } from '../../shared/schema/sezioni.ts';
import { criteri, puntiDaRivedere, senzaNumeri } from '../componenti/comuni.ts';
import {
  confrontoMakeOrBuy,
  tabellaAnnuale,
  tabellaConfronto,
  tabellaRotture,
} from '../componenti/tabelle.ts';
import type { Store } from '../stato/store.ts';
import { spesaSbloccata } from './validazione.ts';

const definizioni = (coppie: readonly (readonly [termine: string, testo: string | undefined])[]) =>
  html`<dl>
    ${coppie.map(([termine, testo]) => html`<dt>${termine}</dt><dd>${testo || 'Da completare'}</dd>`)}
  </dl>`;
const lista = <V extends { n: string }>(voci: readonly V[], descrivi: (voce: V) => unknown) =>
  conNome(voci).length
    ? html`<ul>
        ${conNome(voci).map((voce) => html`<li><b>${voce.n}</b>${descrivi(voce)}</li>`)}
      </ul>`
    : html`<p>Da completare.</p>`;
/** Unisce frasi facoltative: quelle vuote non lasciano segni. */
const frase = (...parti: (string | false)[]) => parti.filter(Boolean).join('');
const perPriorita = <V extends { i: string; p: string }>(voci: readonly V[]) =>
  voci.toSorted((a, b) => priorita(b) - priorita(a));
const unisci = (parti: (string | false)[], separatore: string) => parti.filter(Boolean).join(separatore);

const provaDellaDomanda = ({ m }: Piano) => {
  const { soglia, stop, esito, costo, interviste, paganti } = m;
  const soglie =
    soglia !== null &&
    `Soglia della prova: ${formattaDecimale(soglia)} per proseguire${stop === null ? '' : `, ${formattaDecimale(stop)} per fermarsi`}. Risultato: ${esito === null ? 'da inserire' : formattaDecimale(esito)}`;
  const dettagli = unisci(
    [
      costo !== null && `costo ${euro(costo)}`,
      m.entro && `scadenza ${dataItaliana(m.entro)}`,
      m.sblocca && `sblocca: ${m.sblocca}`,
    ],
    ', ',
  );
  return unisci(
    [
      m.prova,
      soglie,
      dettagli,
      interviste !== null && `${interviste} potenziali clienti ascoltati`,
      paganti !== null && `${paganti} hanno pagato o prenotato`,
      m.prove,
    ],
    '\n',
  );
};

const ipotesi = (x: Voce<'hyp'>) =>
  frase(
    ` (${x.e.toLowerCase()}, ${x.s.toLowerCase()})`,
    x.f && `. Fonte: ${x.f}`,
    x.q && `. Prova: ${x.q}`,
    x.k && `. Per proseguire: ${x.k}`,
    x.x && `. Per fermarsi: ${x.x}`,
    x.co !== null && `. Costo: ${euro(x.co)}`,
    x.da && `. Scadenza: ${dataItaliana(x.da)}`,
    spesaSbloccata(x) && `. Sblocca: ${spesaSbloccata(x)}`,
  );

const variazioniDegliScenari = ({ sc }: Piano) =>
  LEVE.map(
    ({ chiave, nomeBreve, unita }) =>
      `${nomeBreve} ${numero(sc.worst[chiave])}${unita} e ${numero(sc.best[chiave])}${unita}`,
  ).join(', ');

export const documento = (store: Store) => {
  const { piano, risultati, verifiche } = store;
  const { f, ob, m, eco, sc, ver } = piano;
  const { calcolabili } = risultati;
  const punti = store.puntiAperti();
  const daConfermare = daVerificare(piano).length;
  const conviene = (voce: Voce<'mob'>) =>
    confrontoMakeOrBuy(piano, voce)
      .map((x) => `${x.conviene} nel ${x.nome.toLowerCase()}`)
      .join(', ');

  return html`<article class="doc" id="report">
    <h2>${f.nome || 'Piano senza nome'}</h2>
    ${piano.esempio ? html`<p>Esempio inventato: i dati non sono reali.</p>` : nothing}
    <p style="font-size:18px;margin-top:10px">${giudizio(risultati)}</p>
    <h3>Idea</h3>
    ${definizioni([
      ['In una frase', f.idea],
      ['Che cosa vende', f.vende && OPZIONI_VENDITA.find((o) => o.valore === f.vende)?.etichetta],
      ['Problema', f.problema],
      ['Soluzione', f.soluzione],
      ['Perché noi', f.differenza],
      ['Ricavi', f.ricavo],
      ['Richiesta', f.richiesta],
    ])}
    <h3>Obiettivi e limiti</h3>
    ${definizioni([
      ['Reddito desiderato', ob.reddito === null ? '' : `${euro(ob.reddito)} netti al mese`],
      ['Tempo disponibile', ob.ore === null ? '' : `${formattaDecimale(ob.ore)} ore a settimana`],
      [
        'Perdita massima',
        ob.perdita === null
          ? ''
          : frase(
              euro(ob.perdita),
              calcolabili && `. Perdita possibile nel worst case: ${euro(risultati.worst.perditaMassima)}`,
            ),
      ],
    ])}
    <h3>Verifiche per proseguire</h3>
    ${verifiche.map((v) => {
      const { d: scelta, q: motivo } = ver[v.chiave];
      return html`<p>
          <b>${v.titolo}</b> ${v.superata ? 'Criteri superati.' : 'Non ancora superata.'} Scelta:
          ${scelta.toLowerCase()}${motivo ? `. ${motivo}` : ''}
        </p>
        ${criteri(v.criteri)}`;
    })}
    <h3>Clienti e mercato</h3>
    ${definizioni([
      ['Cliente tipo', f.cliente],
      ['Clienti potenziali', m.potenziali === null ? '' : formattaIntero(m.potenziali)],
      ['Prove', provaDellaDomanda(piano)],
    ])}
    <h3>Concorrenti e alternative</h3>
    ${lista(piano.comp, (x) =>
      frase(
        x.pr && `, prezzi: ${x.pr}`,
        x.d && `. Punti deboli: ${x.d}`,
        x.q ? `. Perché noi: ${x.q}` : '. Confronto da completare',
      ),
    )}
    <h3>Asset</h3>
    ${lista(piano.asset, (x) => frase(` (${x.s.toLowerCase()})`, x.q && `: ${x.q}`))}
    <h3>Opportunità</h3>
    ${lista(perPriorita(piano.opp), (x) =>
      frase(`, priorità ${priorita(x)} su 25, prova: ${x.e.toLowerCase()}`, x.q && `. ${x.q}`),
    )}
    <h3>Rischi</h3>
    ${lista(perPriorita(piano.risk), (x) =>
      frase(
        `, peso ${priorita(x)} su 25. `,
        x.q ? `Contromisura: ${x.q}` : 'Contromisura da definire',
        x.a && `. Segnale d’allarme: ${x.a}`,
      ),
    )}
    <h3>Piano economico</h3>
    ${calcolabili ? tabellaAnnuale(risultati) : senzaNumeri}
    <h3>Worst, base e best case</h3>
    ${
      calcolabili
        ? html`${tabellaConfronto(risultati)}
            <p style="margin-top:12px;font-size:14px">
              Variazioni sul caso base, worst e best: ${variazioniDegliScenari(piano)}.
            </p>`
        : senzaNumeri
    }
    <h3>Punti di rottura</h3>
    ${calcolabili ? tabellaRotture(piano, risultati) : senzaNumeri}
    <h3>Quando fermarsi</h3>
    <p>${valutaUscita(piano, risultati).testo}</p>
    <p>${sc.piano || 'Piano da completare.'}</p>
    <h3>Fare o comprare</h3>
    ${lista(eco.mob, (x) =>
      frase(`: ${x.s.toLowerCase()}`, calcolabili && `. Conviene: ${conviene(x)}`, x.q && `. ${x.q}`),
    )}
    <h3>Decisioni</h3>
    ${lista(piano.dec, (x) =>
      frase(
        ` (${x.s.toLowerCase()}${x.d ? `, ${x.d}` : ''})`,
        x.q && `. Motivo: ${x.q}`,
        x.a && `. Alternative scartate: ${x.a}`,
      ),
    )}
    <h3>Registro delle ipotesi</h3>
    ${lista(piano.hyp, ipotesi)}
    <h3>Critiche e risposte</h3>
    ${lista(piano.crit, (x) =>
      frase(
        ` (${x.c.toLowerCase()}). `,
        x.q ? `Risposta, ${x.e.toLowerCase()}: ${x.q}` : 'Risposta da scrivere',
      ),
    )}
    ${
      daConfermare
        ? html`<p>Il piano contiene ${daConfermare} proposte dell’IA non ancora verificate.</p>`
        : nothing
    }
    <h3>Punti da rivedere</h3>
    ${
      punti.length
        ? html`<ul class="find">
            ${puntiDaRivedere(punti)}
          </ul>`
        : html`<p>Nessun punto aperto.</p>`
    }
  </article>`;
};
