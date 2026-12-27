/* Claude con la chiave API della persona. */
import type { AdvisorProvider } from '../protocol.ts';

export const CLAUDE_MODELS = [
  { id: 'claude-opus-5-6', label: 'Opus 5.6, consigliato' },
  { id: 'claude-sonnet-5-6', label: 'Sonnet 5.6, costa meno' },
  { id: 'claude-opus-5-5', label: 'Opus 5.5, per account senza conservazione dei dati' },
] as const;

interface Access {
  apiKey: string;
  model: string;
}
/** L'SDK pesa quanto il resto dell'app: chi non usa Claude non lo scarica. */
const api = () => import('./claudeApi.ts');

export const checkClaude = async (access: Access) => (await api()).checkClaude(access);

export const createClaude = (access: Access): AdvisorProvider => ({
  recipient: 'claude',
  model: access.model,
  destination: 'Piano, risultati e conversazione vanno ad Anthropic quando fai una domanda.',
  canSearchWeb: true,
  async *ask(request, signal) {
    const { askClaude } = await api();
    yield* askClaude(access, request, signal);
  },
});
