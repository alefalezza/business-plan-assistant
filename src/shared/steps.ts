/* I passi del percorso, nell'ordine in cui si compilano. */
export const STEPS = [
  { key: 'idea', name: 'Idea' },
  { key: 'market', name: 'Clienti e mercato' },
  { key: 'assets', name: 'Asset' },
  { key: 'opportunities', name: 'Opportunità' },
  { key: 'risks', name: 'Rischi' },
  { key: 'economics', name: 'Piano economico' },
  { key: 'scenarios', name: 'Worst e best case' },
  { key: 'decisions', name: 'Decisioni' },
  { key: 'validation', name: 'Validazione' },
  { key: 'summary', name: 'Riepilogo' },
] as const;
export type Step = (typeof STEPS)[number]['key'];

export const isStep = (x: string): x is Step => STEPS.some((p) => p.key === x);
export const stepName = (step: Step) => STEPS.find((p) => p.key === step)?.name ?? step;
