/* Lettura di una risposta che arriva a pezzi. */

/** Righe di testo complete, anche se arrivano spezzate. */
export async function* readLines(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const text = stream.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>);
  let partial = '';
  for await (const chunk of iterateStream(text)) {
    const lines = (partial + chunk).split(/\r?\n/);
    partial = lines.pop() ?? '';
    yield* lines;
  }
  if (partial) yield partial;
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
