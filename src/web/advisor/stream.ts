/* Dialogo con il server: invia la domanda e legge gli eventi, uno per riga, man mano che arrivano. */
import type { AdvisorEvent, AdvisorRequest } from '../../shared/protocol.ts';

/** Divide un flusso di testo in righe JSON, anche se una riga arriva a pezzi. */
export async function* readEvents(stream: ReadableStream<Uint8Array>): AsyncGenerator<AdvisorEvent> {
  const reader = stream.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>);
  let partial = '';
  for await (const chunk of iterateStream(reader)) {
    const rows = (partial + chunk).split('\n');
    partial = rows.pop() ?? '';
    for (const row of rows) if (row) yield JSON.parse(row);
  }
}

/** Safari non permette ancora `for await` direttamente sul flusso. */
async function* iterateStream<T>(stream: ReadableStream<T>) {
  const reader = stream.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

export async function* askAdvisor(request: AdvisorRequest, signal: AbortSignal) {
  const response = await fetch('/api/advisor', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal,
    body: JSON.stringify(request),
  });
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
  yield* readEvents(response.body);
}
