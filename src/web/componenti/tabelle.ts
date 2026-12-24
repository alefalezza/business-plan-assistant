/* Tabelle dei risultati, usate nei passi e nel riepilogo. */
import { html } from 'lit-html';
import type { Risultati } from '../../shared/dominio/analisi.ts';
import { type Leva, SCENARI } from '../../shared/dominio/leve.ts';
import { confrontaAlternative } from '../../shared/dominio/makeOrBuy.ts';
import type { Anno, EsitoScenario } from '../../shared/dominio/modello/tipi.ts';
import { conSegno, euro, numero } from '../../shared/formati.ts';
import type { Piano } from '../../shared/schema/piano.ts';
import type { Voce } from '../../shared/schema/sezioni.ts';
import { importo } from './comuni.ts';

const tabella = (intestazioni: readonly string[], righe: unknown) =>
  html`<div class="scroll">
    <table>
      <thead>
        <tr>
          ${intestazioni.map((x) => html`<th>${x}</th>`)}
        </tr>
      </thead>
      <tbody>
        ${righe}
      </tbody>
    </table>
  </div>`;
const riga = (etichetta: string, celle: readonly unknown[], evidenza = false) =>
  html`<tr class=${evidenza ? 't' : ''}>
    <td>${etichetta}</td>
    ${celle.map((x) => html`<td>${x}</td>`)}
  </tr>`;

interface VoceConto {
  etichetta: string;
  chiave: Exclude<keyof Anno, 'ricaviPareggio'>;
  /** I costi si mostrano con il segno meno. */
  costo?: true;
  evidenza?: true;
}
const CONTO_ECONOMICO: readonly VoceConto[] = [
  { etichetta: 'Ricavi', chiave: 'ricavi' },
  { etichetta: 'Costi variabili', chiave: 'costiVariabili', costo: true },
  { etichetta: 'Commissioni', chiave: 'commissioni', costo: true },
  { etichetta: 'Personale', chiave: 'personale', costo: true },
  { etichetta: 'Spese fisse', chiave: 'speseFisse', costo: true },
  { etichetta: 'Margine operativo lordo', chiave: 'margineOperativo', evidenza: true },
  { etichetta: 'Ammortamenti', chiave: 'ammortamenti', costo: true },
  { etichetta: 'Interessi', chiave: 'oneriFinanziari', costo: true },
  { etichetta: 'Imposte', chiave: 'imposte', costo: true },
  { etichetta: 'Utile netto', chiave: 'utileNetto', evidenza: true },
  { etichetta: 'Rimborso del prestito', chiave: 'rimborsoPrestito', costo: true },
  { etichetta: 'Imposte pagate, acconti compresi', chiave: 'impostePagate', costo: true },
  { etichetta: 'IVA versata', chiave: 'ivaVersata', costo: true },
  { etichetta: 'Cassa a fine anno', chiave: 'cassa', evidenza: true },
];

export const tabellaAnnuale = ({ base }: Risultati) =>
  tabella(
    ['Caso base', 'Anno 1', 'Anno 2', 'Anno 3'],
    CONTO_ECONOMICO.map(({ etichetta, chiave, costo, evidenza }) =>
      riga(
        etichetta,
        base.anni.map((anno) => importo(costo ? -anno[chiave] : anno[chiave])),
        evidenza,
      ),
    ),
  );

const CONFRONTO: readonly { etichetta: string; valore: (s: EsitoScenario) => unknown; evidenza?: true }[] = [
  { etichetta: 'Ricavi anno 1', valore: (s) => euro(s.anni[0]?.ricavi) },
  { etichetta: 'Ricavi anno 3', valore: (s) => euro(s.anni[2]?.ricavi) },
  { etichetta: 'Utile netto anno 3', valore: (s) => importo(s.anni[2]?.utileNetto ?? 0) },
  { etichetta: 'Ricavi di pareggio anno 3', valore: (s) => euro(s.anni[2]?.ricaviPareggio) },
  {
    etichetta: 'Primo anno in utile',
    valore: (s) => (s.primoAnnoInUtile ? `anno ${s.primoAnnoInUtile}` : 'nessuno'),
  },
  { etichetta: 'Cassa minima', valore: (s) => importo(s.cassaMinima) },
  { etichetta: 'Capitale che manca', valore: (s) => euro(s.capitaleMancante), evidenza: true },
  { etichetta: 'Cassa dopo 36 mesi', valore: (s) => importo(s.cassaFinale), evidenza: true },
];
export const tabellaConfronto = (risultati: Risultati) =>
  tabella(
    ['', ...SCENARI.map((s) => s.nome)],
    CONFRONTO.map(({ etichetta, valore, evidenza }) =>
      riga(
        etichetta,
        SCENARI.map((s) => valore(risultati[s.chiave])),
        evidenza,
      ),
    ),
  );

const conUnita = (valore: number, { unita }: Leva) =>
  conSegno(valore) + (Math.abs(valore) === 1 && unita === ' mesi' ? ' mese' : unita);

/** Punti di rottura, dalla leva con meno margine rispetto al worst case. */
export const tabellaRotture = ({ sc }: Piano, { base, rotture, imprevisti }: Risultati) => {
  if (base.cassaMinima < 0) return html`<p>La cassa finisce già nel caso base: prima sistema quello.</p>`;
  const consumo = ({ leva, valore }: (typeof rotture)[number]) =>
    valore === null ? -1 : numero(sc.worst[leva.chiave]) / valore;
  return tabella(
    ['Se cambia solo questo', 'La cassa finisce con', 'Nel tuo worst case', 'Regge?'],
    rotture
      .toSorted((a, b) => consumo(b) - consumo(a))
      .map(({ leva, valore }) => {
        const imprevisto = imprevisti.find((x) => x.leva === leva);
        const regge = imprevisto && imprevisto.cassaMinima >= 0;
        return riga(leva.nome, [
          valore === null ? 'non si rompe' : conUnita(valore, leva),
          imprevisto ? conUnita(imprevisto.valore, leva) : 'nessuna variazione',
          !imprevisto ? '' : regge ? 'sì' : html`<span class="neg">no</span>`,
        ]);
      }),
  );
};

/** Confronto fare o comprare di una voce nei tre scenari. */
export const confrontoMakeOrBuy = ({ eco, sc }: Piano, voce: Voce<'mob'>) =>
  SCENARI.map(({ chiave, nome }) => ({
    nome,
    ...confrontaAlternative(eco, voce, chiave === 'base' ? {} : sc[chiave]),
  }));
