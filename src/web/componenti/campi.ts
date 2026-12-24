/* Campi del piano: leggono il valore dal piano aperto e lo riscrivono a ogni modifica. */
import { html, nothing, type TemplateResult } from 'lit-html';
import { live } from 'lit-html/directives/live.js';
import { leggiPercorso, scriviPercorso } from '../../shared/schema/piano.ts';
import type { Campo, Opzione } from '../../shared/schema/sezioni.ts';
import { numeroONull } from '../../shared/schema/valori.ts';
import type { App } from '../app.ts';
import { valoreCampo } from './valoreCampo.ts';

export interface Aspetto {
  aiuto?: string;
  classe?: string;
}
/** Dove si legge e si scrive un valore. */
export interface Legame {
  id: string;
  valore: unknown;
  scrivi: (valore: string | number | null) => void;
  propostaIa?: boolean;
}

export const idCampo = (percorso: string) => `f-${percorso.replaceAll('.', '-')}`;
export const segnoIa = html`<em class="ia">proposta IA, da verificare</em>`;

export const legaPercorso = ({ store }: App, percorso: string): Legame => {
  const { piano } = store;
  return {
    id: idCampo(percorso),
    valore: leggiPercorso(piano, percorso),
    propostaIa: !!piano.ia[percorso],
    scrivi: (valore) =>
      store.modifica(piano, () => {
        scriviPercorso(piano, percorso, valore);
        delete piano.ia[percorso]; // valore riscritto a mano
      }),
  };
};

const etichettato = (legame: Legame, etichetta: string, aspetto: Aspetto, controllo: TemplateResult) =>
  html`<label class=${aspetto.classe ?? ''} for=${legame.id}
    >${etichetta}${legame.propostaIa ? segnoIa : nothing}${
      aspetto.aiuto ? html`<small>${aspetto.aiuto}</small>` : nothing
    }${controllo}</label
  >`;

type Controllo = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
const alTesto = (legame: Legame) => (e: Event) => legame.scrivi((e.target as Controllo).value);
const alNumero = (legame: Legame) => (e: Event) => legame.scrivi(numeroONull((e.target as Controllo).value));

export const controlloNumero = (legame: Legame, etichettaNascosta?: string) =>
  html`<input
    id=${legame.id}
    type="number"
    step="any"
    inputmode="decimal"
    aria-label=${etichettaNascosta ?? nothing}
    ${valoreCampo(legame.valore)}
    @input=${alNumero(legame)}
  />`;

export const campoTesto = (legame: Legame, etichetta: string, aspetto: Aspetto = {}) =>
  etichettato(
    legame,
    etichetta,
    aspetto,
    html`<input id=${legame.id} autocomplete="off" ${valoreCampo(legame.valore)} @input=${alTesto(legame)} />`,
  );
export const campoArea = (legame: Legame, etichetta: string, aspetto: Aspetto = {}, breve = false) =>
  etichettato(
    legame,
    etichetta,
    { classe: 'full', ...aspetto },
    html`<textarea
      class=${breve ? 'breve' : ''}
      id=${legame.id}
      ${valoreCampo(legame.valore)}
      @input=${alTesto(legame)}
    ></textarea>`,
  );
export const campoNumero = (legame: Legame, etichetta: string, aspetto: Aspetto = {}) =>
  etichettato(legame, etichetta, aspetto, controlloNumero(legame));
export const campoData = (
  legame: Legame,
  etichetta: string,
  aspetto: Aspetto = {},
  tipo: 'date' | 'month' = 'date',
) =>
  etichettato(
    legame,
    etichetta,
    aspetto,
    html`<input id=${legame.id} type=${tipo} ${valoreCampo(legame.valore)} @input=${alTesto(legame)} />`,
  );
export const campoScelta = (
  legame: Legame,
  etichetta: string,
  opzioni: readonly Opzione[],
  aspetto: Aspetto = {},
) =>
  etichettato(
    legame,
    etichetta,
    aspetto,
    html`<select id=${legame.id} @change=${alTesto(legame)}>
      ${opzioni.map(
        (o) =>
          html`<option value=${o.valore} .selected=${live(o.valore === legame.valore)}>${o.etichetta}</option>`,
      )}
    </select>`,
  );

/** Il controllo giusto per un campo descritto nello schema delle sezioni. */
export const campoDaSchema = (legame: Legame, campo: Campo, classe: string) => {
  const aspetto = { classe };
  switch (campo.tipo) {
    case 'numero':
      return campoNumero(legame, campo.etichetta, aspetto);
    case 'data':
      return campoData(legame, campo.etichetta, aspetto);
    case 'scelta':
      return campoScelta(legame, campo.etichetta, campo.opzioni, aspetto);
    case 'testoLungo':
      return campoArea(legame, campo.etichetta, aspetto, true);
    case 'testo':
      return campoTesto(legame, campo.etichetta, aspetto);
  }
};

/** Campi legati a un percorso del piano aperto. */
export const campiDelPiano = (app: App) => {
  const lega = (percorso: string) => legaPercorso(app, percorso);
  return {
    testo: (percorso: string, etichetta: string, aiuto?: string) =>
      campoTesto(lega(percorso), etichetta, { ...(aiuto && { aiuto }) }),
    area: (percorso: string, etichetta: string, aiuto: string) =>
      campoArea(lega(percorso), etichetta, { aiuto }),
    numero: (percorso: string, etichetta: string, aiuto?: string, classe?: string) =>
      campoNumero(lega(percorso), etichetta, { ...(aiuto && { aiuto }), ...(classe && { classe }) }),
    data: (percorso: string, etichetta: string) => campoData(lega(percorso), etichetta),
    mese: (percorso: string, etichetta: string) => campoData(lega(percorso), etichetta, {}, 'month'),
    scelta: (percorso: string, etichetta: string, opzioni: readonly Opzione[], classe?: string) =>
      campoScelta(lega(percorso), etichetta, opzioni, { ...(classe && { classe }) }),
  };
};
