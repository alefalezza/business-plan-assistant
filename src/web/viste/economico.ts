import { html, nothing } from 'lit-html';
import { quantitaDiPariCosto } from '../../shared/dominio/makeOrBuy.ts';
import { euro, formattaIntero, numero as valore } from '../../shared/formati.ts';
import { conNome, REGIMI_IMPOSTE, REGIMI_IVA } from '../../shared/schema/piano.ts';
import type { App } from '../app.ts';
import { campiDelPiano } from '../componenti/campi.ts';
import { cifre, importo, intestazione, senzaNumeri } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { confrontoMakeOrBuy, tabellaAnnuale } from '../componenti/tabelle.ts';

const MESI_DELL_ANNO = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

const indicatori = ({ store }: App) => {
  const { calcolabili, base } = store.risultati;
  if (!calcolabili) return senzaNumeri;
  return cifre([
    { etichetta: 'Ricavi di pareggio, anno 3', valore: euro(base.anni[2]?.ricaviPareggio) },
    {
      etichetta: 'Primo anno in utile',
      valore: base.primoAnnoInUtile ? `anno ${base.primoAnnoInUtile}` : 'nessuno',
    },
    { etichetta: `Cassa minima, mese ${base.meseCassaMinima}`, valore: importo(base.cassaMinima) },
  ]);
};

const confrontoFornitori = ({ store }: App) => {
  const { piano, risultati } = store;
  const voci = conNome(piano.eco.mob);
  if (!voci.length || !risultati.calcolabili) return nothing;
  return html`<div class="scroll">
      <table class="mob">
        <thead>
          <tr>
            <th>Costo in 36 mesi</th>
            <th>Interno</th>
            <th>Esterno</th>
            <th>Conviene</th>
          </tr>
        </thead>
        ${voci.map((voce) => {
          const pariCosto = valore(voce.qt) ? quantitaDiPariCosto(voce) : null;
          return html`<tbody>
            <tr class="t">
              <td colspan="4">
                ${voce.n}${
                  pariCosto
                    ? html`<small>Pari costo a ${formattaIntero(pariCosto)} unità al mese</small>`
                    : nothing
                }
              </td>
            </tr>
            ${confrontoMakeOrBuy(piano, voce).map(
              (x) =>
                html`<tr>
                  <td>${x.nome}</td>
                  <td>${euro(x.interno)}</td>
                  <td>${euro(x.esterno)}</td>
                  <td>${x.conviene}</td>
                </tr>`,
            )}
          </tbody>`;
        })}
      </table>
    </div>
    <p class="note" style="margin-bottom:16px">
      Costo di gestione più ammortamento, senza imposte e interessi. Valuta anche qualità, controllo e
      dipendenza dal fornitore.
    </p>`;
};

const situazioneIva = ({ store }: App) => {
  const { piano, risultati } = store;
  if (!risultati.calcolabili || piano.eco.iva === '' || piano.eco.iva === 'no') return nothing;
  const { mesi, creditoIvaMassimo } = risultati.base;
  const mesePicco = mesi.find((m) => -m.posizioneIva >= creditoIvaMassimo - 0.5)?.mese;
  const finale = mesi.at(-1)?.posizioneIva ?? 0;
  const anticipo =
    creditoIvaMassimo >= 1
      ? `Nel caso base anticipi fino a ${euro(creditoIvaMassimo)} di IVA, al mese ${mesePicco}. `
      : '';
  const saldo =
    finale < -0.5
      ? `hai un credito IVA di ${euro(-finale)}: è denaro tuo, ma non è in cassa`
      : finale > 0.5
        ? `devi ancora versare ${euro(finale)} di IVA`
        : 'l’IVA è in pari';
  return html`<p>${anticipo}Dopo 36 mesi ${saldo}.</p>`;
};

export const creaVistaEconomico = () => {
  let avanzateAperte = false;

  const impostazioniAvanzate = (app: App) => {
    const { numero, scelta } = campiDelPiano(app);
    return html`<details
      class="voce extra"
      id="extra"
      ?open=${avanzateAperte}
      @toggle=${(e: Event) => {
        avanzateAperte = (e.currentTarget as HTMLDetailsElement).open;
      }}
    >
      <summary><b>Impostazioni avanzate</b><span>incassi, aliquote, stagionalità</span></summary>
      <div class="g2" style="padding:18px 0">
        ${numero('eco.pre', 'Mesi iniziali di soli interessi')}
        ${numero('eco.gcli', 'Giorni per incassare', 'Quanto aspetti i clienti, da 0 a 90.')}
        ${numero('eco.gfor', 'Giorni per pagare i fornitori', 'Da 0 a 90.')}
        ${numero('eco.comm', 'Commissioni sulle vendite (%)')} ${numero('eco.scorta', 'Scorta iniziale (€)')}
        ${numero('eco.ivaScorta', 'IVA sulla scorta (%)')} ${numero('eco.infp', 'Aumento annuo dei prezzi (%)')}
        ${numero('eco.infc', 'Aumento annuo dei costi (%)')}
        ${scelta('eco.regime', 'Imposte', REGIMI_IMPOSTE)} ${numero('eco.ires', 'IRES (%)')}
        ${numero('eco.irap', 'IRAP (%)', 'Varia per regione e settore.')}
        ${numero('eco.unica', 'Aliquota unica (%)', 'Ditta individuale o forfettario: chiedi al commercialista.')}
        ${numero('eco.acc', 'Acconti delle imposte (%)', 'Di solito 100: anticipi le imposte dell’anno in corso.')}
      </div>
      <p>Peso delle vendite per mese dell’anno. 100 è un mese normale.</p>
      <div class="mesi">${MESI_DELL_ANNO.map((mese, i) => numero(`eco.stag.${i}`, mese))}</div>
    </details>`;
  };

  return (app: App) => {
    const { numero, scelta, mese } = campiDelPiano(app);
    const { risultati } = app.store;
    return html`${intestazione(app, 'I conti tornano?', 'Questo è il caso base, mese per mese per 36 mesi. Scrivi gli importi senza IVA: la calcola l’app e la conta nella cassa.')}
      ${indicatori(app)}
      <h3>Cosa vendi</h3>
      ${elenco(app, 'linee')}
      <h3>Personale</h3>
      ${elenco(app, 'pers')}
      <h3>Spese fisse</h3>
      ${elenco(app, 'fissi')}
      <h3>Investimenti e avvio</h3>
      ${elenco(app, 'inv')}
      <h3>Fare o comprare</h3>
      <p class="lead" style="margin-top:0">
        Per le attività che non sono il cuore del business, confronta farle in casa o affidarle a un
        fornitore. Nei conti entra solo l’opzione scelta.
      </p>
      ${confrontoFornitori(app)} ${elenco(app, 'mob')}
      <h3>IVA e imposte</h3>
      <div class="g2">${scelta('eco.iva', 'IVA', REGIMI_IVA, 'full')}</div>
      <p class="note">
        Le aliquote di ogni voce partono dal 22%: sono una stima da confermare con il commercialista. Se non
        applichi l’IVA, scrivi i costi IVA inclusa.
      </p>
      ${situazioneIva(app)}
      <h3>Tempi e capitale</h3>
      <div class="g2">
        ${mese('eco.data', 'Primo mese del piano')}
        ${numero('eco.open', 'Mese in cui inizi a vendere', '1 = subito.')}
        ${numero('eco.cap', 'Capitale proprio (€)')} ${numero('eco.fin', 'Finanziamento (€)')}
        ${numero('eco.tasso', 'Tasso annuo (%)')} ${numero('eco.mesi', 'Durata del prestito (mesi)')}
      </div>
      ${impostazioniAvanzate(app)}
      <h3>Conto economico e cassa</h3>
      ${risultati.calcolabili ? tabellaAnnuale(risultati) : senzaNumeri}
      <details style="margin-top:24px">
        <summary>Come vengono fatti i conti</summary>
        <p class="lead">
          I volumi crescono ogni mese fino al massimo indicato. Le imposte di un anno si pagano al mese 6 di
          quello dopo. Dal secondo anno si aggiungono due acconti, ai mesi 6 e 11, calcolati sull’imposta più
          bassa tra l’anno prima e quello in corso. Le perdite riducono gli utili successivi. La prima rata
          del prestito è nel mese 2. L’IVA si versa il mese dopo, oppure a maggio, agosto, novembre e marzo
          con l’1% di interessi. A dicembre si versa un acconto dell’88%. Un credito IVA si porta avanti senza
          chiederlo a rimborso.
        </p>
      </details>`;
  };
};
