/* Dialogo con il server: invia la domanda e legge gli eventi, uno per riga, man mano che arrivano. */
import type { EventoConsulente, RichiestaConsulente } from '../../shared/protocollo.ts';

/** Divide un flusso di testo in righe JSON, anche se una riga arriva a pezzi. */
export async function* leggiEventi(flusso: ReadableStream<Uint8Array>): AsyncGenerator<EventoConsulente> {
  const lettore = flusso.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>);
  let incompleta = '';
  for await (const pezzo of iteraFlusso(lettore)) {
    const righe = (incompleta + pezzo).split('\n');
    incompleta = righe.pop() ?? '';
    for (const riga of righe) if (riga) yield JSON.parse(riga);
  }
}

/** Safari non permette ancora `for await` direttamente sul flusso. */
async function* iteraFlusso<T>(flusso: ReadableStream<T>) {
  const lettore = flusso.getReader();
  try {
    for (;;) {
      const { done, value } = await lettore.read();
      if (done) return;
      yield value;
    }
  } finally {
    lettore.releaseLock();
  }
}

export async function* chiediAlConsulente(richiesta: RichiestaConsulente, signal: AbortSignal) {
  const risposta = await fetch('/api/consulente', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal,
    body: JSON.stringify(richiesta),
  });
  if (!risposta.ok || !risposta.body) throw new Error(`HTTP ${risposta.status}`);
  yield* leggiEventi(risposta.body);
}
