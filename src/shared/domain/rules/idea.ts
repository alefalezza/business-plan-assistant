import { hasText } from '../../formatting.ts';
import type { Rule } from './types.ts';

export const IDEA_RULES: Rule[] = [
  {
    id: 'idea-described',
    step: 'idea',
    severity: 'critical',
    title: 'Idea non descritta',
    passed: ({ plan }) => hasText(plan.idea.summary),
    advice: 'Spiegala in una frase: cosa offri, a chi, dove.',
  },
  {
    id: 'clear-problem',
    step: 'idea',
    severity: 'critical',
    title: 'Problema poco chiaro',
    passed: ({ plan }) => hasText(plan.idea.problem, 30),
    advice: 'Descrivi una situazione concreta che il cliente vive oggi.',
  },
  {
    id: 'precise-solution',
    step: 'idea',
    severity: 'warning',
    title: 'Soluzione da precisare',
    passed: ({ plan }) => hasText(plan.idea.solution, 30),
    advice: 'Scrivi cosa riceve il cliente e come risolve il problema.',
  },
  {
    id: 'differentiation',
    step: 'idea',
    severity: 'warning',
    title: 'Manca il motivo per scegliere te',
    passed: ({ plan }) => hasText(plan.idea.differentiation, 30),
    advice: 'Indica una differenza che un concorrente non può copiare subito.',
  },
  {
    id: 'revenue-model',
    step: 'idea',
    severity: 'warning',
    title: 'Modello di ricavo assente',
    passed: ({ plan }) => hasText(plan.idea.revenueModel),
    advice: 'Scrivi chi paga, per cosa e quando.',
  },
  {
    id: 'offering-type',
    step: 'idea',
    severity: 'warning',
    title: 'Prodotto, servizio o mix?',
    passed: ({ plan }) => plan.idea.offering !== '',
    advice: 'Indica che cosa vendi: cambiano costi e ore di lavoro.',
  },
  {
    id: 'max-loss',
    step: 'idea',
    severity: 'critical',
    title: 'Perdita massima non indicata',
    passed: ({ plan }) => plan.goals.maxLoss !== null,
    advice: 'Decidi ora, a mente fredda, quanto puoi perdere senza metterti in difficoltà.',
  },
  {
    id: 'personal-goals',
    step: 'idea',
    severity: 'warning',
    title: 'Obiettivi personali da completare',
    passed: ({ plan }) => plan.goals.monthlyIncome !== null && plan.goals.weeklyHours !== null,
    advice: 'Indica il reddito che vuoi e le ore che hai: il piano deve servire a te.',
  },
];
