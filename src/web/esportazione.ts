/* File scaricati e caricati dalla persona. */
import type { Risultati } from '../shared/dominio/analisi.ts';
import { SCENARI } from '../shared/dominio/leve.ts';
import type { Mese } from '../shared/dominio/modello/tipi.ts';
import { leggiPiano, nuovoPiano, type Piano } from '../shared/schema/piano.ts';

const COLONNE: readonly (readonly [titolo: string, chiave: keyof Mese])[] = [
  ['Unità', 'unita'],
  ['Ricavi', 'ricavi'],
  ['Costi variabili', 'costiVariabili'],
  ['Commissioni', 'commissioni'],
  ['Personale', 'personale'],
  ['Spese fisse', 'speseFisse'],
  ['Ammortamenti', 'ammortamenti'],
  ['Interessi', 'oneriFinanziari'],
  ['Rimborso prestito', 'rimborsoPrestito'],
  ['Investimenti e scorta', 'investimenti'],
  ['Imposte di competenza', 'imposte'],
  ['Imposte pagate', 'impostePagate'],
  ['IVA versata', 'ivaVersata'],
  ['Posizione IVA', 'posizioneIva'],
  ['Utile netto', 'utileNetto'],
  ['Cassa', 'cassa'],
];
const ORDINE_BYTE = '\ufeff'; // fa riconoscere l'UTF-8 a Excel

const cifra = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');

/** Conti mensili dei tre scenari, nel formato CSV italiano. */
export const contiInCsv = (risultati: Risultati) => {
  const testata = ['Scenario', 'Mese', ...COLONNE.map(([titolo]) => titolo)];
  const righe = SCENARI.flatMap(({ chiave, nome }) =>
    risultati[chiave].mesi.map((m) => [nome, m.mese, ...COLONNE.map(([, k]) => cifra(m[k]))]),
  );
  return ORDINE_BYTE + [testata, ...righe].map((r) => r.join(';')).join('\r\n');
};

export const nomeFile = (nome: string) =>
  (nome || 'piano')
    .normalize('NFD')
    .replace(/[^\w]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
    .slice(0, 50);

export const scarica = (piano: Piano, estensione: string, tipo: string, contenuto: string) => {
  const collegamento = document.createElement('a');
  collegamento.href = URL.createObjectURL(new Blob([contenuto], { type: tipo }));
  collegamento.download = `business-plan-${nomeFile(piano.f.nome)}.${estensione}`;
  collegamento.click();
  setTimeout(() => URL.revokeObjectURL(collegamento.href), 10_000);
};

/** Legge una copia scaricata: diventa un piano nuovo e non sostituisce l'originale. */
export const importaPiano = (contenuto: string): Piano => {
  const dati = JSON.parse(contenuto);
  if (!dati?.f || !dati?.eco) throw new Error('Il file non contiene un piano');
  return leggiPiano({ ...dati, id: nuovoPiano().id });
};
