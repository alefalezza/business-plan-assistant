/*
 * Versioni del formato salvato. La migrazione numero N porta un piano dalla versione N alla N + 1.
 * I campi nuovi con un valore iniziale non ne hanno bisogno: li aggiunge lo schema.
 */
type Documento = Record<string, unknown>;

const eDocumento = (x: unknown): x is Documento => !!x && typeof x === 'object' && !Array.isArray(x);

const MIGRAZIONI: ((piano: Documento) => Documento)[] = [
  // 0 → 1: un piano nato prima dell'IVA resta senza regime finché la persona non lo sceglie.
  (piano) =>
    eDocumento(piano.eco) && piano.eco.iva === undefined
      ? { ...piano, eco: { ...piano.eco, iva: '' } }
      : piano,
];

export const VERSIONE_SCHEMA = MIGRAZIONI.length;

export const migra = (dati: unknown): Documento => {
  const piano = eDocumento(dati) ? dati : {};
  const versione = Number.isInteger(piano.schemaVersion) ? Math.max(0, piano.schemaVersion as number) : 0;
  return MIGRAZIONI.slice(versione).reduce((p, passo) => passo(p), piano);
};
