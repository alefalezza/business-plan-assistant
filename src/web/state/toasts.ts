/* Messaggio breve in fondo alla pagina, con un'eventuale azione da annullare. */
const DURATION = 8000;

export interface Toast {
  text: string;
  undo?: () => void;
}

export const createToasts = (onChange: () => void) => {
  let current: Toast | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const close = () => {
    clearTimeout(timer);
    current = null;
    onChange();
  };
  return {
    get current() {
      return current;
    },
    close,
    show(text: string, undo?: () => void) {
      clearTimeout(timer);
      current = undo ? { text, undo } : { text };
      timer = setTimeout(close, DURATION);
      onChange();
    },
  };
};
export type Toasts = ReturnType<typeof createToasts>;
