/* Chiamate al server per i piani salvati. */
import type { Piano } from '../../shared/schema/piano.ts';

/** Un piano come arriva dal server, ancora da controllare. */
export interface PianoRemoto {
  piano: unknown;
  versione: number;
}
export class ErroreConflitto extends Error {
  readonly attuale: PianoRemoto;
  constructor(attuale: PianoRemoto) {
    super('Il piano è stato modificato altrove');
    this.attuale = attuale;
  }
}

/** I browser rifiutano richieste più grandi (64 KB) quando la pagina si chiude. */
const MAX_ALLA_CHIUSURA = 60_000;

const chiama = async (metodo: string, id = '', corpo?: string, allaChiusura = false) => {
  const risposta = await fetch(`/api/piani${id && `/${id}`}`, {
    method: metodo,
    keepalive: allaChiusura,
    ...(corpo !== undefined && { headers: { 'content-type': 'application/json' }, body: corpo }),
  });
  if (risposta.status === 409) throw new ErroreConflitto(await risposta.json());
  if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
  return risposta.json();
};
const corpoDi = (piano: Piano, versione: number) => JSON.stringify({ piano, versione });

export const caricaPiani = (): Promise<PianoRemoto[]> => chiama('GET');

export const apiPiani = {
  async salva(piano: Piano, versione: number, allaChiusura = false): Promise<number> {
    const esito = await chiama('PUT', piano.id, corpoDi(piano, versione), allaChiusura);
    return esito.versione;
  },
  async elimina(id: string, allaChiusura = false) {
    await chiama('DELETE', id, undefined, allaChiusura);
  },
  /** Falso se il piano è troppo grande per essere inviato mentre la pagina si chiude. */
  inviabileAllaChiusura: (piano: Piano) =>
    new TextEncoder().encode(corpoDi(piano, 0)).length < MAX_ALLA_CHIUSURA,
};
export type TrasportoPiani = typeof apiPiani;
