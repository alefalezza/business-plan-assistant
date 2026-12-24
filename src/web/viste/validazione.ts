import { html, nothing } from 'lit-html';
import { type DaVerificare, daVerificare } from '../../shared/dominio/daVerificare.ts';
import { dataItaliana, euro } from '../../shared/formati.ts';
import { PASSI } from '../../shared/passi.ts';
import { campoProponibile } from '../../shared/schema/campiProponibili.ts';
import { conNome, leggiPercorso, type Piano } from '../../shared/schema/piano.ts';
import { SEZIONI, type Voce } from '../../shared/schema/sezioni.ts';
import type { App } from '../app.ts';
import { verificaCampo, verificaVoce } from '../azioniPiano.ts';
import { campiDelPiano } from '../componenti/campi.ts';
import { cifre, intestazione, puntiDaRivedere } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { riquadroVerifica } from '../componenti/verifica.ts';

/** Che cosa si può comprare se la prova riesce: spesa, importo o entrambi. */
export const spesaSbloccata = ({ sb, se }: Voce<'hyp'>) =>
  [sb.trim(), se === null ? '' : euro(se)].filter(Boolean).join(' ');

const registro = ({ hyp }: Piano) => {
  const ipotesi = conNome(hyp);
  const quante = (base: string) => ipotesi.filter((x) => x.e === base).length;
  return ipotesi.length
    ? html`<div class="riquadro">
        ${cifre([
          { etichetta: 'Fatti', valore: quante('Fatto') },
          { etichetta: 'Stime', valore: quante('Stima') },
          { etichetta: 'Ipotesi', valore: quante('Ipotesi') },
        ])}
      </div>`
    : nothing;
};

const daProvarePerPrime = ({ hyp }: Piano) => {
  const costo = (x: Voce<'hyp'>) => x.co ?? Number.MAX_VALUE;
  const ipotesi = conNome(hyp)
    .filter((x) => x.i !== '1' && (x.s === 'Da verificare' || x.s === 'In corso'))
    .sort((a, b) => Number(b.i) - Number(a.i) || costo(a) - costo(b));
  if (!ipotesi.length) return nothing;
  const dettagli = (x: Voce<'hyp'>) =>
    [
      x.co === null ? 'costo da indicare' : `costo ${euro(x.co)}`,
      x.da ? `entro il ${dataItaliana(x.da)}` : 'scadenza da indicare',
      spesaSbloccata(x) && `sblocca: ${spesaSbloccata(x)}`,
    ]
      .filter(Boolean)
      .join(', ');
  return html`<h3>Da provare per prime</h3>
    <ol class="ordine">
      ${ipotesi.map((x) => html`<li><b>${x.n}</b>${dettagli(x)}</li>`)}
    </ol>`;
};

const proposteDaVerificare = (app: App) => {
  const { piano } = app.store;
  const proposte = daVerificare(piano);
  if (!proposte.length) return nothing;
  const descrivi = (x: DaVerificare) =>
    x.tipo === 'campo'
      ? {
          titolo: campoProponibile(x.percorso)?.etichetta,
          testo: leggiPercorso(piano, x.percorso),
          verifica: () => verificaCampo(app, x.percorso),
        }
      : {
          titolo: x.voce.n || 'Senza nome',
          testo: SEZIONI[x.sezione].nome,
          verifica: () => verificaVoce(app, x.voce),
        };
  return html`<h3>Proposte dell’IA da verificare</h3>
    <p class="lead" style="margin-top:0">
      Sono nel piano, ma restano ipotesi. Controlla la fonte o il calcolo, poi confermale.
    </p>
    <ul class="daver">
      ${proposte.map(descrivi).map(
        ({ titolo, testo, verifica }) =>
          html`<li>
            <span><b>${titolo}</b>${testo}</span
            ><button class="btn" @click=${verifica}>Ho verificato</button>
          </li>`,
      )}
    </ul>`;
};

const tuttiIPunti = ({ store }: App) => {
  const gruppi = PASSI.map((passo) => ({ ...passo, punti: store.puntiAperti(passo.chiave) })).filter(
    (g) => g.punti.length,
  );
  return gruppi.length
    ? gruppi.map(
        (g) =>
          html`<p style="margin-top:20px">
              <a href="#${g.chiave}" style="color:inherit;font-weight:600">${g.nome}</a>
            </p>
            <ul class="find">
              ${puntiDaRivedere(g.punti)}
            </ul>`,
      )
    : html`<p>Nessun punto aperto. Fai rileggere il piano a qualcuno che non conosce l’idea.</p>`;
};

export const vistaValidazione = (app: App) => {
  const { numero, area } = campiDelPiano(app);
  const { piano } = app.store;
  return html`${intestazione(app, 'Cosa devi ancora dimostrare?', 'Il registro raccoglie le affermazioni da cui dipende il piano. È un fatto se hai una prova, una stima se hai un calcolo, un’ipotesi se è solo un’idea tua o dell’IA. Verifica per prime quelle decisive e poco costose da provare.')}
    ${registro(piano)} ${daProvarePerPrime(piano)} ${elenco(app, 'hyp')} ${proposteDaVerificare(app)}
    <h3>Critiche ricevute</h3>
    <p class="lead" style="margin-top:0">
      Fai leggere il <a href="#riepilogo">riepilogo</a> ad almeno tre persone: un esperto del settore, un
      commercialista e uno scettico. Le critiche simulate dall’IA aiutano a prepararti, ma non contano come
      lettori.
    </p>
    ${elenco(app, 'crit')}
    ${riquadroVerifica(
      app,
      'critiche',
      html`${numero('ver.critiche.n', 'Persone che hanno criticato il piano', undefined, 'full')}
      ${area('f.richiesta', 'La richiesta in una frase', 'Che cosa chiedi, per farne che cosa e che cosa offri in cambio.')}`,
    )}
    <h3>Tutti i punti da rivedere</h3>
    ${tuttiIPunti(app)}`;
};
