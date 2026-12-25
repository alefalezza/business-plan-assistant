/*
 * Archivio dei piani su file SQLite. Un piano è un documento JSON con id e data di modifica.
 * La versione cresce a ogni salvataggio: chi salva partendo da una versione superata riceve un conflitto.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export interface PlanDocument {
  id: string;
  updatedAt?: number;
  [key: string]: unknown;
}
export interface StoredPlan {
  plan: PlanDocument;
  version: number;
}
export type SaveOutcome =
  { outcome: 'saved'; version: number } | { outcome: 'conflict'; current: StoredPlan };

const prepareTable = (db: DatabaseSync) => {
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(
    'CREATE TABLE IF NOT EXISTS plans (id TEXT PRIMARY KEY, updated_at INTEGER NOT NULL, data TEXT NOT NULL, version INTEGER NOT NULL)',
  );
};

export const createPlanStore = (folder: string) => {
  mkdirSync(folder, { recursive: true });
  const db = new DatabaseSync(join(folder, 'plans.sqlite'));
  prepareTable(db);
  const all = db.prepare('SELECT data, version FROM plans ORDER BY updated_at DESC');
  const one = db.prepare('SELECT data, version FROM plans WHERE id = ?');
  const write = db.prepare(
    'INSERT INTO plans (id, updated_at, data, version) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at, data = excluded.data, version = excluded.version',
  );
  const remove = db.prepare('DELETE FROM plans WHERE id = ?');

  return {
    all: (): StoredPlan[] =>
      all.all().map((r) => ({ plan: JSON.parse(String(r.data)), version: Number(r.version) })),

    /** `version`: quella da cui parte la modifica, zero per un piano nuovo. */
    save(plan: PlanDocument, version: number): SaveOutcome {
      const data = JSON.stringify(plan);
      const row = one.get(plan.id);
      const current = row ? Number(row.version) : version;
      if (row && current !== version) {
        // Stesso contenuto: è un nuovo tentativo dopo una risposta andata persa.
        if (row.data === data) return { outcome: 'saved', version: current };
        return { outcome: 'conflict', current: { plan: JSON.parse(String(row.data)), version: current } };
      }
      const created = current + 1;
      write.run(plan.id, Math.trunc(Number(plan.updatedAt) || 0), data, created);
      return { outcome: 'saved', version: created };
    },

    remove(id: string) {
      remove.run(id);
    },
    close: () => db.close(),
  };
};
export type PlanStore = ReturnType<typeof createPlanStore>;
