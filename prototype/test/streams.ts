/* Risposte finte in streaming nei tre protocolli: prima un testo o una chiamata a funzione, poi la fine. */
export type Reply = { text: string } | { call: string; input: object };
const sse = (events: object[], named = false) =>
  events
    .map((e) => `${named ? `event: ${(e as { type: string }).type}\n` : ''}data: ${JSON.stringify(e)}\n\n`)
    .join('');

const compatible = (reply: Reply) => {
  const chunk = (delta: object, finish_reason: string | null = null) => ({
    id: 'c',
    object: 'chat.completion.chunk',
    created: 1,
    model: 'm',
    choices: [{ index: 0, delta, finish_reason }],
  });
  const body =
    'text' in reply
      ? [chunk({ role: 'assistant', content: reply.text }), chunk({}, 'stop')]
      : [
          chunk({
            tool_calls: [
              {
                index: 0,
                id: 't1',
                type: 'function',
                function: { name: reply.call, arguments: JSON.stringify(reply.input) },
              },
            ],
          }),
          chunk({}, 'tool_calls'),
        ];
  return `${sse(body)}data: [DONE]\n\n`;
};

const anthropic = (reply: Reply) => {
  const usage = { input_tokens: 1, output_tokens: 1 };
  const isText = 'text' in reply;
  return sse(
    [
      {
        type: 'message_start',
        message: {
          id: 'm',
          type: 'message',
          role: 'assistant',
          model: 'm',
          content: [],
          stop_reason: null,
          usage,
        },
      },
      {
        type: 'content_block_start',
        index: 0,
        content_block: isText
          ? { type: 'text', text: '' }
          : { type: 'tool_use', id: 't1', name: reply.call, input: {} },
      },
      {
        type: 'content_block_delta',
        index: 0,
        delta: isText
          ? { type: 'text_delta', text: reply.text }
          : { type: 'input_json_delta', partial_json: JSON.stringify(reply.input) },
      },
      { type: 'content_block_stop', index: 0 },
      {
        type: 'message_delta',
        delta: { stop_reason: isText ? 'end_turn' : 'tool_use', stop_sequence: null },
        usage,
      },
      { type: 'message_stop' },
    ],
    true,
  );
};

const openai = (reply: Reply) => {
  const base = { id: 'r', object: 'response', created_at: 1, model: 'm' };
  const usage = {
    input_tokens: 1,
    output_tokens: 1,
    total_tokens: 2,
    input_tokens_details: { cached_tokens: 0 },
    output_tokens_details: { reasoning_tokens: 0 },
  };
  const middle =
    'text' in reply
      ? [
          {
            type: 'response.output_item.added',
            output_index: 0,
            item: { type: 'message', id: 'i', role: 'assistant', status: 'in_progress', content: [] },
          },
          {
            type: 'response.output_text.delta',
            item_id: 'i',
            output_index: 0,
            content_index: 0,
            delta: reply.text,
          },
          {
            type: 'response.output_item.done',
            output_index: 0,
            item: {
              type: 'message',
              id: 'i',
              role: 'assistant',
              status: 'completed',
              content: [{ type: 'output_text', text: reply.text, annotations: [] }],
            },
          },
        ]
      : ['added', 'done'].map((step) => ({
          type: `response.output_item.${step}`,
          output_index: 0,
          item: {
            type: 'function_call',
            id: 'f',
            call_id: 't1',
            name: reply.call,
            arguments: step === 'done' ? JSON.stringify(reply.input) : '',
            status: step === 'done' ? 'completed' : 'in_progress',
          },
        }));
  return sse([
    { type: 'response.created', response: base },
    ...middle,
    { type: 'response.completed', response: { ...base, status: 'completed', output: [], usage } },
  ]);
};

export const streams = { 'openai-compatible': compatible, anthropic, openai };
