/* Archivio dei piani su file SQLite. Un piano è un documento JSON con id e data di modifica. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function creaArchivio(cartella) {
  mkdirSync(cartella, { recursive: true });
  const db = new DatabaseSync(join(cartella, 'piani.sqlite'));
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('CREATE TABLE IF NOT EXISTS piani (id TEXT PRIMARY KEY, upd INTEGER NOT NULL, dati TEXT NOT NULL)');
  const tutti = db.prepare('SELECT dati FROM piani ORDER BY upd DESC');
  // Una copia più vecchia, per esempio da un'altra scheda, non sostituisce quella più recente.
  const salva = db.prepare(
    'INSERT INTO piani (id, upd, dati) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET upd = excluded.upd, dati = excluded.dati WHERE excluded.upd >= piani.upd',
  );
  const elimina = db.prepare('DELETE FROM piani WHERE id = ?');
  return {
    tutti: () => tutti.all().map((r) => JSON.parse(r.dati)),
    salva: (id, piano) => salva.run(id, Math.trunc(Number(piano.upd) || 0), JSON.stringify(piano)),
    elimina: (id) => elimina.run(id),
    chiudi: () => db.close(),
  };
}
