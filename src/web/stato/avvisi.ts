/* Messaggio breve in fondo alla pagina, con un'eventuale azione da annullare. */
const DURATA = 8000;

export interface Avviso {
  testo: string;
  annulla?: () => void;
}

export const creaAvvisi = (alCambio: () => void) => {
  let corrente: Avviso | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const chiudi = () => {
    clearTimeout(timer);
    corrente = null;
    alCambio();
  };
  return {
    get corrente() {
      return corrente;
    },
    chiudi,
    mostra(testo: string, annulla?: () => void) {
      clearTimeout(timer);
      corrente = annulla ? { testo, annulla } : { testo };
      timer = setTimeout(chiudi, DURATA);
      alCambio();
    },
  };
};
export type Avvisi = ReturnType<typeof creaAvvisi>;
