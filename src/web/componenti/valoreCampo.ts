import { noChange } from 'lit-html';
import { Directive, directive, type ElementPart } from 'lit-html/directive.js';

/**
 * Valore di un campo di testo o numerico. Non tocca il campo in cui si sta scrivendo:
 * un numero a metà ("1," o "-") vale ancora nulla e verrebbe cancellato.
 */
class ValoreCampo extends Directive {
  render(_valore: unknown) {
    return noChange;
  }
  override update(parte: ElementPart, [valore]: [unknown]) {
    const campo = parte.element as HTMLInputElement | HTMLTextAreaElement;
    const testo = valore == null ? '' : String(valore);
    if (campo !== document.activeElement && campo.value !== testo) campo.value = testo;
    return noChange;
  }
}
export const valoreCampo = directive(ValoreCampo);
