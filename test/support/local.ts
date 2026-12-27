/* Risposte finte di un programma locale compatibile con l'API di OpenAI. */
export const localStream = (chunks: object[]) =>
  `${chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join('')}data: [DONE]\n\n`;

export const textChunk = (content: string) => ({ choices: [{ delta: { content } }] });
export const callChunk = (args: string, index = 0) => ({
  choices: [{ delta: { tool_calls: [{ index, function: { arguments: args } }] } }],
});
export const endChunk = (reason = 'stop') => ({ choices: [{ delta: {}, finish_reason: reason }] });
export const usageChunk = (prompt_tokens: number) => ({ choices: [], usage: { prompt_tokens } });
