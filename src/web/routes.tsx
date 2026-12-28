/* Indirizzi dell'app: la dashboard e un passo di un progetto. */
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import type { Step } from '../shared/steps.ts';
import { useApp } from './useApp.tsx';

export const DASHBOARD_PATH = '/';
export const STEP_ROUTE = '/piani/:planId/:step?';
export const stepPath = (planId: string, step: Step) => `/piani/${encodeURIComponent(planId)}/${step}`;

/** Collegamento a un passo del progetto aperto. */
export const StepLink = ({
  step,
  ...rest
}: {
  step: Step;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => {
  const { plan } = useApp().store;
  return <Link to={stepPath(plan.id, step)} {...rest} />;
};
