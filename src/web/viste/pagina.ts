/* Struttura della pagina: testata, navigazione, passo aperto, punti da rivedere e finestre. */
import { html, nothing, type TemplateResult } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { pianoDiEsempio } from '../../shared/contenuti/esempio.ts';
import { giudizio } from '../../shared/dominio/giudizio.ts';
import { SCENARI } from '../../shared/dominio/leve.ts';
import { euro } from '../../shared/formati.ts';
import { PASSI, type Passo } from '../../shared/passi.ts';
import { nuovoPiano, type Piano, TIPI_ATTIVITA, type TipoAttivita } from '../../shared/schema/piano.ts';
import type { App } from '../app.ts';
import { puntiDaRivedere } from '../componenti/comuni.ts';
import { pannelloConsulente } from '../consulente/pannello.ts';
import { vistaAsset } from './asset.ts';
import { vistaDecisioni } from './decisioni.ts';
import { creaVistaEconomico } from './economico.ts';
import { vistaIdea } from './idea.ts';
import { vistaMercato } from './mercato.ts';
import { vistaOpportunita } from './opportunita.ts';
import { vistaRiepilogo } from './riepilogo.ts';
import { vistaRischi } from './rischi.ts';
import { vistaScenari } from './scenari.ts';
import { vistaValidazione } from './validazione.ts';

const VISTE: Record<Passo, (app: App) => TemplateResult> = {
  idea: vistaIdea,
  mercato: vistaMercato,
  asset: vistaAsset,
  opportunita: vistaOpportunita,
  rischi: vistaRischi,
  economico: creaVistaEconomico(),
  scenari: vistaScenari,
  decisioni: vistaDecisioni,
  validazione: vistaValidazione,
  riepilogo: vistaRiepilogo,
};
const APRI_ESEMPIO = '+esempio';
/** Passi che riassumono tutto il piano: mostrano solo i punti critici, di ogni passo. */
const PASSI_DI_SINTESI: readonly Passo[] = ['validazione', 'riepilogo'];

const nomePiano = (piano: Piano) =>
  (piano.f.nome || 'Piano senza nome') + (piano.esempio ? ' (esempio)' : '');
const finestraNuovoPiano = () => document.getElementById('nuovo-piano') as HTMLDialogElement;

const sceltaPiano = ({ store }: App) => {
  const { piano, piani } = store;
  const apri = (e: Event) => {
    const id = (e.target as HTMLSelectElement).value;
    const scelto = id === APRI_ESEMPIO ? pianoDiEsempio() : piani.find((p) => p.id === id);
    if (scelto) store.apri(scelto);
  };
  return html`<select id="pick" aria-label="Piano aperto" @change=${apri}>
    ${piani.map((p) => html`<option value=${p.id} .selected=${live(p === piano)}>${nomePiano(p)}</option>`)}
    ${
      piani.some((p) => p.esempio && p.id === 'esempio')
        ? nothing
        : html`<option value=${APRI_ESEMPIO}>Apri l’esempio</option>`
    }
  </select>`;
};

const eliminaPiano = ({ store, avvisi }: App) => {
  const { nome } = store.piano.f;
  const annulla = store.elimina(pianoDiEsempio);
  avvisi.mostra(`“${nome || 'Piano'}” eliminato.`, annulla);
};

const statoSalvataggio = ({ store }: App) => {
  const { piano, salvataggio } = store;
  if (salvataggio === 'conflitto')
    return html`Questo piano è stato modificato in un’altra scheda. Quale copia vuoi tenere?
      <button class="btn" @click=${() => store.risolviConflitto('locale')}>Questa</button>
      <button class="btn" @click=${() => store.risolviConflitto('remoto')}>L’altra</button>`;
  const esempio = piano.esempio ? 'Esempio inventato: numeri, clienti e prove non sono reali. ' : '';
  if (salvataggio === 'errore')
    return `${esempio}Salvataggio non riuscito: controlla che l’app sia avviata. Riprovo tra poco.`;
  if (!piano.upd) return `${esempio}Crea un nuovo piano per usare i tuoi dati.`;
  return esempio + (salvataggio === 'salvato' ? 'Salvato su questo computer.' : 'Salvataggio in corso.');
};

const testata = (app: App) => {
  const { store, conversazione } = app;
  const { piano, risultati } = store;
  const alternaConsulente = () => {
    conversazione.mostra(!conversazione.aperta);
    if (conversazione.aperta) document.getElementById('testo')?.focus();
  };
  return html`<header class="band">
    <div class="wrap">
      <div class="top">
        <b>Assistente business plan</b>
        ${sceltaPiano(app)}
        <button class="btn" id="new" @click=${() => finestraNuovoPiano().showModal()}>Nuovo piano</button>
        <button class="btn" id="delplan" @click=${() => eliminaPiano(app)}>Elimina</button>
        <button class="btn ia" id="apri-ia" @click=${alternaConsulente}>Consulente IA</button>
      </div>
      <div class="head">
        <div>
          <h1 id="name">${piano.f.nome || 'Piano senza nome'}</h1>
          <p id="verdict">${giudizio(risultati)}</p>
        </div>
        <div class="figs" id="figs">
          ${
            risultati.calcolabili
              ? SCENARI.map(
                  (s) =>
                    html`<div>
                      ${s.nome}, cassa dopo 36 mesi<strong>${euro(risultati[s.chiave].cassaFinale)}</strong>
                    </div>`,
                )
              : nothing
          }
        </div>
      </div>
      <p class="note" id="status" role="status">${statoSalvataggio(app)}</p>
    </div>
  </header>`;
};

const navigazione = ({ store }: App) => {
  const stato = (passo: Passo) => {
    if (passo === 'riepilogo') return nothing;
    const aperti = store.puntiAperti(passo).length;
    return aperti ? html`<i title="${aperti} da rivedere">${aperti}</i>` : html`<i class="ok">fatto</i>`;
  };
  return html`<nav id="nav" aria-label="Passi del piano">
    ${PASSI.map(
      ({ chiave, nome }) =>
        html`<a href="#${chiave}" aria-current=${chiave === store.passo ? 'step' : nothing}
          >${nome}${stato(chiave)}</a
        >`,
    )}
  </nav>`;
};

const lateraleDaRivedere = ({ store }: App) => {
  const { passo, esiti } = store;
  const sintesi = PASSI_DI_SINTESI.includes(passo);
  const punti = sintesi
    ? store.puntiAperti().filter((e) => e.gravita === 'critico')
    : store.puntiAperti(passo);
  return html`<aside id="aside" aria-label="Punti da rivedere">
    <h3>${sintesi ? 'Punti critici' : 'Da rivedere qui'}</h3>
    <ul>
      ${punti.length ? puntiDaRivedere(punti) : html`<li>Nessun punto aperto in questo passo.</li>`}
    </ul>
    <p class="note">
      ${esiti.filter((e) => e.superata).length} controlli superati su ${esiti.length} in tutto il piano. Sono
      regole pratiche, non una garanzia.
    </p>
  </aside>`;
};

const passiVicini = (passo: Passo) => {
  const indice = PASSI.findIndex((p) => p.chiave === passo);
  const precedente = PASSI[indice - 1];
  const successivo = PASSI[indice + 1];
  return html`<div class="foot">
    ${
      precedente
        ? html`<a class="btn" href="#${precedente.chiave}">Indietro: ${precedente.nome}</a>`
        : html`<span></span>`
    }
    ${
      successivo
        ? html`<a class="btn pri" href="#${successivo.chiave}">Avanti: ${successivo.nome}</a>`
        : nothing
    }
  </div>`;
};

const nuovoPianoDaModulo = ({ store }: App, e: SubmitEvent) => {
  e.preventDefault();
  const modulo = e.target as HTMLFormElement;
  const dati = new FormData(modulo);
  const piano = nuovoPiano();
  piano.f.nome = String(dati.get('nome')).trim();
  piano.tipo = dati.get('tipo') as TipoAttivita;
  finestraNuovoPiano().close();
  modulo.reset();
  store.aggiungi(piano);
  location.hash = 'idea';
};

const finestraNuovo = (app: App) =>
  html`<dialog id="nuovo-piano" aria-labelledby="dlg-t">
    <h2 id="dlg-t">Nuovo piano</h2>
    <form @submit=${(e: SubmitEvent) => nuovoPianoDaModulo(app, e)}>
      <label for="nn"
        >Nome del progetto<input id="nn" name="nome" required maxlength="80" autocomplete="off"
      /></label>
      <label for="nt"
        >Tipo di attività<select id="nt" name="tipo">
          ${Object.entries(TIPI_ATTIVITA).map(([k, nome]) => html`<option value=${k}>${nome}</option>`)}
        </select></label
      >
      <p class="lead" style="margin: 0">
        Il tipo cambia i suggerimenti pronti di asset, opportunità e rischi. Puoi modificarlo quando vuoi.
      </p>
      <div class="foot" style="margin: 0">
        <button type="button" class="btn" @click=${() => finestraNuovoPiano().close()}>Annulla</button>
        <button class="btn pri">Crea il piano</button>
      </div>
    </form>
  </dialog>`;

const avviso = ({ avvisi }: App) => {
  const { corrente } = avvisi;
  const annulla = () => {
    corrente?.annulla?.();
    avvisi.chiudi();
  };
  return html`<div id="toast" role="status" ?hidden=${!corrente}>
    <span>${corrente?.testo}</span>
    ${corrente?.annulla ? html`<button @click=${annulla}>Annulla</button>` : nothing}
  </div>`;
};

export const pagina = (app: App) => {
  const { passo } = app.store;
  return html`${testata(app)}
    <div class="wrap lay">
      ${navigazione(app)}
      <main id="main">${VISTE[passo](app)} ${passiVicini(passo)}</main>
      ${lateraleDaRivedere(app)}
    </div>
    ${pannelloConsulente(app)} ${avviso(app)} ${finestraNuovo(app)}`;
};
