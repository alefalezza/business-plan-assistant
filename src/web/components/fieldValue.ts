import { noChange } from 'lit-html';
import { Directive, directive, type ElementPart } from 'lit-html/directive.js';

/**
 * Valore di un campo di testo o numerico. Non tocca il campo in cui si sta scrivendo:
 * un numero a metà ("1," o "-") vale ancora nulla e verrebbe cancellato.
 */
class FieldValueDirective extends Directive {
  render(_value: unknown) {
    return noChange;
  }
  override update(part: ElementPart, [value]: [unknown]) {
    const field = part.element as HTMLInputElement | HTMLTextAreaElement;
    const text = value == null ? '' : String(value);
    if (field !== document.activeElement && field.value !== text) field.value = text;
    return noChange;
  }
}
export const fieldValue = directive(FieldValueDirective);
