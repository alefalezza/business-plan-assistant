/* Elenco di voci del piano: ognuna si apre per modificarla, chiusa mostra una riga di sintesi. */
import { html, nothing } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { repeat } from 'lit-html/directives/repeat.js';
import { euro, formattaDecimale, numero } from '../../shared/formati.ts';
import { MAX_VOCI, percorsoSezione, priorita, vociDi } from '../../shared/schema/piano.ts';
import {
  campiDi,
  eEconomica,
  nuovaVoce,
  SEZIONI,
  type Sezione,
  type Voce,
} from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';
import { verificaVoce } from '../azioniPiano.ts';
import { campoDaSchema, idCampo, type Legame, segnoIa } from './campi.ts';
import { LARGHEZZE } from './larghezze.ts';

/** Voci aperte o chiuse dalla persona; le altre sono aperte solo se non hanno ancora un nome. */
const aperte = new WeakMap<object, boolean>();

const SINTESI: { [S in Sezione]: (voce: Voce<S>) => string } = {
  comp: (x) => x.c,
  asset: (x) => `${x.c}, ${x.s.toLowerCase()}`,
  opp: (x) => `priorità ${priorita(x)}`,
  risk: (x) => `peso ${priorita(x)}${x.q.trim() ? '' : ', senza contromisura'}`,
  dec: (x) => x.s,
  hyp: (x) => `${x.e.toLowerCase()}, ${x.s.toLowerCase()}`,
  crit: (x) => (x.q.trim() ? `risposta: ${x.e.toLowerCase()}` : 'senza risposta'),
  mob: (x) => x.s,
  linee: (x) => (numero(x.p) ? `${formattaDecimale(numero(x.p))} €` : 'prezzo mancante'),
  fissi: (x) => `${euro(numero(x.e))} al mese`,
  pers: (x) => `${euro(numero(x.l))} lordi l’anno`,
  inv: (x) => `${euro(numero(x.e))}, mese ${numero(x.da)}`,
};

const legaVoce = <S extends Sezione>(
  { store }: App,
  voce: Voce<S>,
  chiave: string,
  percorso: string,
): Legame => {
  const { piano } = store;
  const riga = voce as Record<string, unknown>;
  return {
    id: idCampo(`${percorso}.${chiave}`),
    valore: riga[chiave],
    scrivi: (valore) =>
      store.modifica(piano, () => {
        riga[chiave] = valore;
      }),
  };
};

const elimina = <S extends Sezione>({ store, avvisi }: App, sezione: S, voce: Voce<S>) => {
  const { piano } = store;
  const indice = vociDi(piano, sezione).indexOf(voce);
  store.modifica(piano, () => vociDi(piano, sezione).splice(indice, 1));
  avvisi.mostra('Voce eliminata.', () =>
    store.modifica(piano, () => vociDi(piano, sezione).splice(indice, 0, voce)),
  );
};

const aggiungi = ({ store }: App, sezione: Sezione) => {
  const { piano } = store;
  const voce = nuovaVoce(sezione);
  aperte.set(voce, true);
  store.modifica(piano, () => vociDi(piano, sezione).push(voce));
  const nome = document.getElementById(
    idCampo(`${percorsoSezione(sezione)}.${vociDi(piano, sezione).length - 1}.n`),
  );
  nome?.focus();
  nome?.scrollIntoView({ block: 'center' });
};

const vistaVoce = <S extends Sezione>(app: App, sezione: S, voce: Voce<S>, indice: number) => {
  const percorso = `${percorsoSezione(sezione)}.${indice}`;
  const larghezze: Record<string, string> = LARGHEZZE[sezione];
  return html`<details
    class="voce"
    .open=${live(aperte.get(voce) ?? !voce.n)}
    @toggle=${(e: Event) => aperte.set(voce, (e.currentTarget as HTMLDetailsElement).open)}
  >
    <summary>
      <b>${voce.n || 'Senza nome'}</b><span>${SINTESI[sezione](voce)}</span>${voce.ia ? segnoIa : nothing}
    </summary>
    <div class="item">
      ${campiDi(sezione).map(([chiave, campo]) =>
        campoDaSchema(legaVoce(app, voce, chiave, percorso), campo, larghezze[chiave] ?? 's6'),
      )}
      <div class="azioni">
        ${
          voce.ia
            ? html`<button class="btn" @click=${() => verificaVoce(app, voce)}>Ho verificato</button>`
            : nothing
        }
        ${
          app.conversazione.attiva && !eEconomica(sezione)
            ? html`<button class="btn" @click=${() => app.conversazione.approfondisci(sezione, voce.n)}>
                Approfondisci con l’IA
              </button>`
            : nothing
        }
        <button class="btn del" @click=${() => elimina(app, sezione, voce)}>Elimina</button>
      </div>
    </div>
  </details>`;
};

export const elenco = (app: App, sezione: Sezione) => {
  const voci = vociDi(app.store.piano, sezione);
  return html`<div class="voci">
      ${
        voci.length
          ? repeat(
              voci,
              (voce) => voce,
              (voce, i) => vistaVoce(app, sezione, voce, i),
            )
          : html`<p class="lead">Ancora vuoto.</p>`
      }
    </div>
    <button
      class="btn pri"
      ?disabled=${voci.length >= MAX_VOCI}
      @click=${() => aggiungi(app, sezione)}
    >
      Aggiungi ${SEZIONI[sezione].nome}
    </button>`;
};
