/* Pannello del consulente IA: conversazione, azioni guidate e proposte da accettare. */
import { html, nothing } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { campoProponibile } from '../../shared/schema/campiProponibili.ts';
import type { Messaggio } from '../../shared/schema/piano.ts';
import type { Proposta } from '../../shared/schema/proposte.ts';
import { campiDi, SEZIONI } from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';
import { pulsantiAzioni } from '../componenti/comuni.ts';
import type { Conversazione } from './conversazione.ts';

const titoloProposta = (p: Proposta) => {
  if (p.sezione === 'campo') return 'Compila un campo';
  const { nome } = SEZIONI[p.sezione];
  return p.azione === 'aggiungi' ? `Aggiungi ${nome}: ${p.voce.n}` : `Aggiorna ${nome}: ${p.riferimento}`;
};

const valoriProposta = (p: Proposta) => {
  if (p.sezione === 'campo')
    return [{ etichetta: campoProponibile(p.riferimento)?.etichetta, valore: p.voce.valore }];
  return campiDi(p.sezione)
    .filter(([chiave]) => chiave in p.voce && !(chiave === 'n' && p.azione === 'aggiungi'))
    .map(([chiave, campo]) => {
      const valore = p.voce[chiave];
      const opzione = campo.tipo === 'scelta' && campo.opzioni.find((o) => o.valore === valore);
      return { etichetta: campo.etichetta, valore: opzione ? opzione.etichetta : valore };
    })
    .filter(({ valore }) => valore !== '');
};

const scheda = (conversazione: Conversazione, p: Proposta) =>
  html`<div class="card ${p.st ? 'fatta' : ''}">
    <b>${titoloProposta(p)}</b>
    <dl>
      ${valoriProposta(p).map(({ etichetta, valore }) => html`<dt>${etichetta}</dt><dd>${valore}</dd>`)}
    </dl>
    ${p.perche ? html`<p>${p.perche}</p>` : nothing}
    ${
      p.st
        ? html`<span class="sev">${p.st === 'ok' ? 'Inserita nel piano' : 'Scartata'}</span>`
        : html`<div class="chips">
            <button class="btn pri" @click=${() => conversazione.accetta([p])}>Inserisci</button>
            <button class="btn" @click=${() => conversazione.scarta(p)}>Scarta</button>
          </div>`
    }
  </div>`;

const proposte = (conversazione: Conversazione, { prop }: Messaggio) => {
  if (!prop.length) return nothing;
  const inAttesa = prop.filter((p) => !p.st);
  return html`<div class="prop">
    ${prop.map((p) => scheda(conversazione, p))}
    ${
      inAttesa.length > 1
        ? html`<button class="btn" @click=${() => conversazione.accetta(inAttesa)}>
            Inserisci tutte (${inAttesa.length})
          </button>`
        : nothing
    }
  </div>`;
};

const fonti = ({ fonti: elenco }: Messaggio) => {
  const sicure = elenco.filter((f) => /^https?:\/\//.test(f.url));
  if (!sicure.length) return nothing;
  return html`<p class="fonti">
    Fonti:
    ${sicure.map(
      (f, i) =>
        html`${i ? ', ' : ''}<a href=${f.url} target="_blank" rel="noopener noreferrer">${f.titolo || f.url}</a>`,
    )}
  </p>`;
};

const messaggio = (conversazione: Conversazione, m: Messaggio) =>
  m.r === 'u'
    ? html`<div class="io">${m.t}</div>`
    : html`<div class="lui">
        ${m.t ? html`<div class="testo">${m.t}</div>` : nothing}${fonti(m)}${proposte(conversazione, m)}
      </div>`;

const nonAttivo = html`<p><b>Il consulente IA non è ancora attivo.</b></p>
  <p>
    Serve una chiave API di Anthropic. Scrivila nel file <code>.env</code> alla voce
    <code>ANTHROPIC_API_KEY</code>, poi esegui <code>docker compose up -d</code>. Tutto il resto dell’app
    funziona anche senza.
  </p>`;

const contenuto = ({ store, conversazione }: App) => {
  if (!conversazione.attiva) return nonAttivo;
  const { chat } = store.piano;
  const { inArrivo } = conversazione;
  return html`${
    chat.length
      ? chat.map((m) => messaggio(conversazione, m))
      : html`<p>
          Chiedi un consiglio, fatti intervistare o fatti proporre rischi, soluzioni e opportunità. Nulla entra
          nel piano senza il tuo sì.
        </p>`
  }
  ${
    inArrivo
      ? html`<div class="lui">
          <div class="testo">${inArrivo.testo}</div>
          <p class="sev">${inArrivo.fase}</p>
        </div>`
      : nothing
  }`;
};

const modulo = (conversazione: Conversazione) => {
  const invia = (e: Event) => {
    e.preventDefault();
    conversazione.invia();
  };
  const allInvio = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) invia(e);
  };
  return html`<form id="scrivi" @submit=${invia}>
    <label for="testo"
      >Scrivi al consulente<textarea
        id="testo"
        rows="2"
        .value=${live(conversazione.bozza)}
        @input=${(e: Event) => conversazione.scrivi((e.target as HTMLTextAreaElement).value)}
        @keydown=${allInvio}
      ></textarea>
    </label>
    <div class="riga">
      <label class="spunta" for="web"
        ><input
          type="checkbox"
          id="web"
          .checked=${live(conversazione.cercaSulWeb)}
          @change=${(e: Event) => conversazione.impostaWeb((e.target as HTMLInputElement).checked)}
        />
        Cerca anche sul web</label
      >
      ${
        conversazione.occupata
          ? html`<button type="button" class="btn" id="ferma" @click=${conversazione.ferma}>Ferma</button>`
          : html`<button class="btn pri" id="invia">Invia</button>`
      }
    </div>
    <p id="modello">
      Modello ${conversazione.modello}. I dati del piano vengono inviati ad Anthropic quando fai una domanda.
    </p>
  </form>`;
};

export const pannelloConsulente = (app: App) => {
  const { conversazione } = app;
  const chiudi = () => {
    conversazione.mostra(false);
    document.getElementById('apri-ia')?.focus();
  };
  return html`<section id="consulente" aria-label="Consulente IA" ?hidden=${!conversazione.aperta}>
    <div class="testa">
      <h2>Consulente IA</h2>
      <button class="btn" id="svuota" @click=${conversazione.svuota}>Svuota</button>
      <button class="btn" id="chiudi-ia" @click=${chiudi}>Chiudi</button>
    </div>
    <div id="conv" aria-live="polite">${conversazione.aperta ? contenuto(app) : nothing}</div>
    <div id="azioni-ia" class="chips">
      ${conversazione.attiva && !conversazione.occupata ? pulsantiAzioni(app) : nothing}
    </div>
    ${conversazione.attiva ? modulo(conversazione) : nothing}
  </section>`;
};

const DISTANZA_DAL_FONDO = 80;
/** Dopo il disegno riporta la conversazione in fondo, se la persona non stava rileggendo più su. */
export const seguiConversazione = (disegna: () => void) => {
  const conversazione = () => document.getElementById('conv');
  const prima = conversazione();
  const inFondo = !prima || prima.scrollHeight - prima.scrollTop - prima.clientHeight < DISTANZA_DAL_FONDO;
  disegna();
  const dopo = conversazione();
  if (inFondo && dopo) dopo.scrollTop = dopo.scrollHeight;
};
