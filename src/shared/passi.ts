/* I passi del percorso, nell'ordine in cui si compilano. */
export const PASSI = [
  { chiave: 'idea', nome: 'Idea' },
  { chiave: 'mercato', nome: 'Clienti e mercato' },
  { chiave: 'asset', nome: 'Asset' },
  { chiave: 'opportunita', nome: 'Opportunità' },
  { chiave: 'rischi', nome: 'Rischi' },
  { chiave: 'economico', nome: 'Piano economico' },
  { chiave: 'scenari', nome: 'Worst e best case' },
  { chiave: 'decisioni', nome: 'Decisioni' },
  { chiave: 'validazione', nome: 'Validazione' },
  { chiave: 'riepilogo', nome: 'Riepilogo' },
] as const;
export type Passo = (typeof PASSI)[number]['chiave'];

export const ePasso = (x: string): x is Passo => PASSI.some((p) => p.chiave === x);
export const nomePasso = (passo: Passo) => PASSI.find((p) => p.chiave === passo)?.nome ?? passo;
