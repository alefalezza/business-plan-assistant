/* Risposte finte nel formato dell'API di Claude, per i test unitari e nel browser. */

export type Block =
  { type: 'text'; text: string } | { type: 'tool_use'; id: string; name: string; input: object };
export interface Exchange {
  blocks: Block[];
  reason: string;
}

/** Risposta in streaming con i blocchi indicati. */
export const claudeStream = ({ blocks, reason }: Exchange) => {
  const event = (type: string, data: object) =>
    `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`;
  const usage = { input_tokens: 1, output_tokens: 1 };
  const message = { id: 'm', type: 'message', role: 'assistant', model: 'x', content: [], stop_reason: null };
  return [
    event('message_start', { message: { ...message, usage } }),
    ...blocks.flatMap((block, index) => [
      event('content_block_start', {
        index,
        content_block: block.type === 'text' ? { type: 'text', text: '' } : { ...block, input: {} },
      }),
      event('content_block_delta', {
        index,
        delta:
          block.type === 'text'
            ? { type: 'text_delta', text: block.text }
            : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) },
      }),
      event('content_block_stop', { index }),
    ]),
    event('message_delta', { delta: { stop_reason: reason, stop_sequence: null }, usage }),
    event('message_stop', {}),
  ].join('');
};

export const proposing = (text: string, proposals: object[]): Exchange => ({
  blocks: [
    { type: 'text', text },
    { type: 'tool_use', id: 't1', name: 'propose_changes', input: { proposals } },
  ],
  reason: 'tool_use',
});

export const REJECTED_KEY = '{"type":"error","error":{"type":"authentication_error","message":"no"}}';
