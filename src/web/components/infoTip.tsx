/* Un pulsante con un riquadro di testo che compare al passaggio, al fuoco o al tocco. */
import { type PointerEvent, type ReactNode, useId, useRef } from 'react';
import { Icon } from './icons.tsx';

const MARGIN = 8;

/** Sopra il pulsante, per non coprire ciò che spiega; sotto solo se in alto non c'è spazio. */
const placeTip = (tip: HTMLElement) => {
  const button = tip.previousElementSibling;
  if (!button) return;
  const { left, right, top, bottom } = button.getBoundingClientRect();
  const centered = (left + right - tip.offsetWidth) / 2;
  const maxLeft = document.documentElement.clientWidth - tip.offsetWidth - MARGIN;
  const above = top - tip.offsetHeight;
  tip.style.left = `${Math.max(MARGIN, Math.min(centered, maxLeft)) + scrollX}px`;
  tip.style.top = `${(above >= MARGIN ? above : bottom) + scrollY}px`;
};

interface TipProps {
  id: string;
  /** Nome del pulsante per i lettori di schermo. */
  label: string;
  className: string;
  trigger: ReactNode;
  /** Contenuto del riquadro: solo elementi in linea. */
  children: ReactNode;
}

export const Tip = ({ id, label, className, trigger, children }: TipProps) => {
  const tip = useRef<HTMLSpanElement>(null);
  const show = () => {
    if (!tip.current || tip.current.matches(':popover-open')) return;
    tip.current.showPopover();
    placeTip(tip.current); // subito: l'evento «toggle» arriva dopo, e il riquadro si vedrebbe saltare
  };
  const hide = () => tip.current?.hidePopover();
  /** Il dito non «passa sopra»: lì apre il tocco, e si chiude toccando altrove. */
  const withMouse = (action: () => void) => (e: PointerEvent) => {
    if (e.pointerType !== 'touch') action();
  };
  return (
    <span className={className} onPointerEnter={withMouse(show)} onPointerLeave={withMouse(hide)}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        onClick={show}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) show();
        }}
        onBlur={hide}
      >
        {trigger}
      </button>
      <span className="info-tip" id={id} ref={tip} role="tooltip" popover="auto">
        <span>{children}</span>
      </span>
    </span>
  );
};

/** Icona «info» dentro una riga di testo o una cella. */
export const InlineInfo = ({ label, text }: { label: string; text: string }) => (
  <Tip id={useId()} label={`Spiegazione: ${label}`} className="info inline" trigger={<Icon name="info" />}>
    {text}
  </Tip>
);

/** Icona «info» accanto a un campo. */
export const InfoTip = ({ id, label, text }: { id: string; label: string; text: string }) => (
  <Tip id={id} label={`Spiegazione: ${label}`} className="info" trigger={<Icon name="info" />}>
    {text}
  </Tip>
);
