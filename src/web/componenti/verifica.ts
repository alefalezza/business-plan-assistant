/* Riquadro di una verifica per proseguire: criteri aggiornati dal vivo, scelta e motivo. */
import { html, nothing } from 'lit-html';
import type { ChiaveVerifica } from '../../shared/dominio/verifiche.ts';
import { SCELTE_VERIFICA } from '../../shared/schema/piano.ts';
import { opzioni } from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';
import { campiDelPiano } from './campi.ts';
import { criteri } from './comuni.ts';

export const riquadroVerifica = (app: App, chiave: ChiaveVerifica, campiPrima: unknown = nothing) => {
  const verifica = app.store.verifiche.find((v) => v.chiave === chiave);
  if (!verifica) return nothing;
  const campi = campiDelPiano(app);
  const { seNonRegge } = verifica;
  return html`<section class="gate">
    <div class="riquadro">
      <h3>${verifica.titolo}</h3>
      ${criteri(verifica.criteri)}
      <p>
        ${
          verifica.superata
            ? 'Criteri superati: puoi proseguire.'
            : html`Non ancora superata. Completa ciò che manca, oppure
                <a href="#${seNonRegge.passo}">${seNonRegge.testo}</a>.`
        }
      </p>
    </div>
    <div class="g2">
      ${campiPrima}
      ${campi.scelta(`ver.${chiave}.d`, 'La tua scelta', opzioni(...SCELTE_VERIFICA), 'full')}
      ${campi.area(`ver.${chiave}.q`, 'Perché', 'Il motivo della scelta, soprattutto se vai avanti senza aver superato la verifica.')}
    </div>
  </section>`;
};
