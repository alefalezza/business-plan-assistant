/* Ferma la build se il codice da scaricare per aprire l'app pesa troppo. */
import { gzipSync } from 'node:zlib';
import type { Plugin } from 'vite';

const LIMIT_KB = 175;

/** Parte di un file di codice che serve a sapere che cosa si scarica all'apertura. */
export interface Chunk {
  type: 'chunk';
  code: string;
  isEntry: boolean;
  /** Codice caricato subito; quello caricato al bisogno, come l'SDK di Claude, non è qui. */
  imports: string[];
}

/** Peso compresso, in kB, del codice scaricato all'apertura. */
export const initialWeight = (files: Record<string, Chunk | { type: 'asset' }>) => {
  const initial = new Set<string>();
  const add = (name: string) => {
    const file = files[name];
    if (file?.type !== 'chunk' || initial.has(name)) return;
    initial.add(name);
    for (const imported of file.imports) add(imported);
  };
  for (const [name, file] of Object.entries(files)) if (file.type === 'chunk' && file.isEntry) add(name);
  return [...initial].reduce((sum, name) => sum + gzipSync((files[name] as Chunk).code).length / 1000, 0);
};

export const weightLimit = (limit = LIMIT_KB): Plugin => ({
  name: 'weight-limit',
  apply: 'build',
  writeBundle(_, files) {
    const weight = initialWeight(files);
    if (weight > limit)
      this.error(`Il codice iniziale pesa ${weight.toFixed(1)} kB compressi: il limite è ${limit}.`);
  },
});
