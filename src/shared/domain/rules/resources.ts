/* Regole sui passi Asset, Opportunità e Rischi. */
import { named, type Plan, priority } from '../../schema/plan.ts';
import { ASSET_CATEGORIES, type Option, RISK_CATEGORIES } from '../../schema/sections.ts';
import { HIGH_PRIORITY, MIN_ASSETS, MIN_OPPORTUNITIES, MIN_RISKS } from '../thresholds.ts';
import { names, type Rule } from './types.ts';

const TYPES_TO_ASSESS = RISK_CATEGORIES.filter((c) => c.value !== 'people');

const labels = (options: readonly Option[]) => options.map((o) => o.label.toLowerCase()).join(', ');
const uncoveredAreas = (plan: Plan) =>
  ASSET_CATEGORIES.filter((c) => !named(plan.assets).some((x) => x.category === c.value));
const essentialToObtain = (plan: Plan) =>
  named(plan.assets).filter((x) => x.importance === '3' && x.status !== 'available');
const importantWithoutEvidence = (plan: Plan) =>
  named(plan.opportunities).filter((x) => priority(x) >= HIGH_PRIORITY && x.evidence === 'none');
const withoutAction = (plan: Plan) => named(plan.opportunities).filter((x) => !x.action.trim());
const highRisks = (plan: Plan) => named(plan.risks).filter((x) => priority(x) >= HIGH_PRIORITY);
const withoutMitigation = (plan: Plan) => highRisks(plan).filter((x) => !x.mitigation.trim());
const withoutWarningSign = (plan: Plan) => highRisks(plan).filter((x) => !x.warningSign.trim());
const unassessedTypes = (plan: Plan) =>
  TYPES_TO_ASSESS.filter((t) => !named(plan.risks).some((x) => x.category === t.value));

export const RESOURCE_RULES: Rule[] = [
  {
    id: 'assets-listed',
    step: 'assets',
    severity: 'critical',
    title: 'Pochi asset elencati',
    passed: ({ plan }) => named(plan.assets).length >= MIN_ASSETS,
    advice: 'Indicane almeno tre: competenze, contatti, denaro, strumenti.',
  },
  {
    id: 'areas-covered',
    step: 'assets',
    severity: 'warning',
    title: 'Aree senza asset',
    passed: ({ plan }) => uncoveredAreas(plan).length <= 1,
    advice: ({ plan }) => `Non hai indicato nulla per: ${labels(uncoveredAreas(plan))}.`,
  },
  {
    id: 'essential-assets',
    step: 'assets',
    severity: 'warning',
    title: 'Asset indispensabili ancora da ottenere',
    passed: ({ plan }) => !essentialToObtain(plan).length,
    advice: ({ plan }) => `${names(essentialToObtain(plan))}. Stabilisci costo e data.`,
  },
  {
    id: 'opportunities-listed',
    step: 'opportunities',
    severity: 'warning',
    title: 'Poche opportunità',
    passed: ({ plan }) => named(plan.opportunities).length >= MIN_OPPORTUNITIES,
    advice: 'Elencane almeno due per poter scegliere la priorità.',
  },
  {
    id: 'opportunities-with-evidence',
    step: 'opportunities',
    severity: 'warning',
    title: 'Opportunità senza prove',
    passed: ({ plan }) => named(plan.opportunities).some((x) => x.evidence !== 'none'),
    advice: 'Cerca almeno un indizio per la più importante.',
  },
  {
    id: 'important-opportunities-with-evidence',
    step: 'opportunities',
    severity: 'warning',
    title: 'Opportunità importante senza prove',
    passed: ({ plan }) => !importantWithoutEvidence(plan).length,
    advice: ({ plan }) => names(importantWithoutEvidence(plan)),
  },
  {
    id: 'opportunities-with-action',
    step: 'opportunities',
    severity: 'warning',
    title: 'Opportunità senza un’azione',
    passed: ({ plan }) => !withoutAction(plan).length,
    advice: ({ plan }) => `${names(withoutAction(plan))}. Scrivi come la cogli.`,
  },
  {
    id: 'risks-listed',
    step: 'risks',
    severity: 'critical',
    title: 'Pochi rischi elencati',
    passed: ({ plan }) => named(plan.risks).length >= MIN_RISKS,
    advice: 'Un piano con meno di tre rischi è incompleto.',
  },
  {
    id: 'high-risks-with-mitigation',
    step: 'risks',
    severity: 'critical',
    title: 'Rischio alto senza contromisura',
    passed: ({ plan }) => !withoutMitigation(plan).length,
    advice: ({ plan }) => names(withoutMitigation(plan)),
  },
  {
    id: 'risk-types',
    step: 'risks',
    severity: 'warning',
    title: 'Tipi di rischio non valutati',
    passed: ({ plan }) => !unassessedTypes(plan).length,
    advice: ({ plan }) => `Controlla anche: ${labels(unassessedTypes(plan))}.`,
  },
  {
    id: 'high-risks-with-warning-sign',
    step: 'risks',
    severity: 'warning',
    title: 'Rischio alto senza segnale d’allarme',
    passed: ({ plan }) => !withoutWarningSign(plan).length,
    advice: ({ plan }) =>
      `${names(withoutWarningSign(plan))}. Scrivi quale numero o fatto ti avvisa in tempo.`,
  },
];
