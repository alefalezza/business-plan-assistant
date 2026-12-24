/*
 * Archivio dei piani su file SQLite. Un piano è un documento JSON con id e data di modifica.
 * La versione cresce a ogni salvataggio: chi salva partendo da una versione superata riceve un conflitto.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface Documento {
  id: string;
  upd?: number;
  [chiave: string]: unknown;
}
export interface PianoArchiviato {
  piano: Documento;
  versione: number;
}
export type EsitoSalvataggio =
  { esito: 'salvato'; versione: number } | { esito: 'conflitto'; attuale: PianoArchiviato };

const preparaTabella = (db: DatabaseSync) => {
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(
    'CREATE TABLE IF NOT EXISTS piani (id TEXT PRIMARY KEY, upd INTEGER NOT NULL, dati TEXT NOT NULL, versione INTEGER NOT NULL DEFAULT 1)',
  );
  // Archivi creati prima delle versioni.
  const colonne = db.prepare('PRAGMA table_info(piani)').all();
  if (!colonne.some((c) => c.name === 'versione'))
    db.exec('ALTER TABLE piani ADD COLUMN versione INTEGER NOT NULL DEFAULT 1');
};

export const creaArchivio = (cartella: string) => {
  mkdirSync(cartella, { recursive: true });
  const db = new DatabaseSync(join(cartella, 'piani.sqlite'));
  preparaTabella(db);
  const tutti = db.prepare('SELECT dati, versione FROM piani ORDER BY upd DESC');
  const uno = db.prepare('SELECT dati, versione FROM piani WHERE id = ?');
  const scrivi = db.prepare(
    'INSERT INTO piani (id, upd, dati, versione) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET upd = excluded.upd, dati = excluded.dati, versione = excluded.versione',
  );
  const elimina = db.prepare('DELETE FROM piani WHERE id = ?');

  return {
    tutti: (): PianoArchiviato[] =>
      tutti.all().map((r) => ({ piano: JSON.parse(String(r.dati)), versione: Number(r.versione) })),

    /** `versione`: quella da cui parte la modifica, zero per un piano nuovo. */
    salva(piano: Documento, versione: number): EsitoSalvataggio {
      const dati = JSON.stringify(piano);
      const riga = uno.get(piano.id);
      const attuale = riga ? Number(riga.versione) : versione;
      if (riga && attuale !== versione) {
        // Stesso contenuto: è un nuovo tentativo dopo una risposta andata persa.
        if (riga.dati === dati) return { esito: 'salvato', versione: attuale };
        return { esito: 'conflitto', attuale: { piano: JSON.parse(String(riga.dati)), versione: attuale } };
      }
      const nuova = attuale + 1;
      scrivi.run(piano.id, Math.trunc(Number(piano.upd) || 0), dati, nuova);
      return { esito: 'salvato', versione: nuova };
    },

    elimina(id: string) {
      elimina.run(id);
    },
    chiudi: () => db.close(),
  };
};
export type Archivio = ReturnType<typeof creaArchivio>;
