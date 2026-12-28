/* Il pulsante con icona, uguale in tutto il sito. */
import type { ComponentProps } from 'react';
import { Icon, type IconName } from './icons.tsx';

type Props = Omit<ComponentProps<'button'>, 'type'> & { icon: IconName };

export const Button = ({ icon, className, children, ...props }: Props) => (
  <button {...props} type="button" className={className ? `btn ${className}` : 'btn'}>
    <Icon name={icon} />
    {children}
  </button>
);
