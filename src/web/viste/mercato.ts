import { html, nothing } from 'lit-html';
import { quotaDiMercato } from '../../shared/dominio/quotaDiMercato.ts';
import { formattaDecimale, formattaIntero } from '../../shared/formati.ts';
import type { App } from '../app.ts';
import { campiDelPiano } from '../componenti/campi.ts';
import { intestazione } from '../componenti/comuni.ts';
import { elenco } from '../componenti/elenco.ts';
import { riquadroVerifica } from '../componenti/verifica.ts';

const quota = ({ store }: App) => {
  const richiesta = quotaDiMercato(store.piano, store.risultati);
  return richiesta
    ? html`<h3>Quanto mercato ti serve</h3>
        <p>
          Nel mese migliore il piano richiede circa ${formattaIntero(richiesta.clienti)} clienti attivi, il
          ${formattaDecimale(richiesta.percentuale)}% di quelli potenziali.
        </p>`
    : nothing;
};

export const vistaMercato = (app: App) => {
  const { testo, area, numero, data } = campiDelPiano(app);
  return html`${intestazione(app, 'Chi compra, e come lo sai?', 'Qui contano le prove: conversazioni, preordini e vendite valgono più delle stime.')}
    <div class="g2">
      ${area('f.cliente', 'Cliente tipo', 'Chi è, dove si trova, cosa usa oggi al posto della tua offerta.')}
      ${numero('m.potenziali', 'Clienti potenziali', 'Quanti ce ne sono nella tua area.')}
      ${numero('m.freq', 'Acquisti al mese per cliente', 'Per esempio 4 se compra ogni settimana, 0,1 se compra circa una volta l’anno.')}
      ${numero('m.prezzoConc', 'Prezzo tipico dei concorrenti (€)', 'Per un acquisto simile al tuo.')}
    </div>
    <h3>Concorrenti e alternative</h3>
    ${elenco(app, 'comp')}
    <h3>Prove raccolte</h3>
    <div class="g2">
      ${area('m.prova', 'Prova economica della domanda', 'Per esempio un campione, un servizio pilota, una pagina di prenotazione o un preventivo reale.')}
      ${numero('m.soglia', 'Risultato per proseguire', 'Fissalo prima di iniziare: quanti sì ti servono?')}
      ${numero('m.stop', 'Risultato per fermarsi', 'Da qui in giù non spendi altro su questa idea.')}
      ${numero('m.costo', 'Costo della prova (€)')}
      ${data('m.entro', 'Scadenza')}
      ${testo('m.sblocca', 'Spesa che sblocca', 'Che cosa compri solo se la prova riesce?')}
      ${numero('m.esito', 'Risultato ottenuto', 'Nella stessa unità delle soglie.')}
      ${numero('m.interviste', 'Potenziali clienti ascoltati')}
      ${numero('m.paganti', 'Clienti che hanno già pagato o prenotato')}
      ${area('m.prove', 'Cosa hai imparato', 'Fatti e numeri, con la fonte.')}
    </div>
    ${quota(app)} ${riquadroVerifica(app, 'domanda')}`;
};
