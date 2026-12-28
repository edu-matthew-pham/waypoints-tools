// The links behind Open email to, Open call to and Open text to. They open the person's own app with everything
// filled in, and never send anything. No DOM in here.
import { ExprError } from '../../../event-core/expr.js';

const words = (text) => encodeURIComponent(text.replace(/\\n/g, '\n').replace(/\r?\n/g, '\r\n'));

// to can be blank, for the person to choose, or several addresses with commas between them
export function emailLink(to, { subject = '', message = '' } = {}) {
  const addresses = to.split(/[,;]/).map((a) => a.trim()).filter(Boolean);
  const wrong = addresses.find((a) => !/^[^\s@<>]+@[^\s@<>]+$/.test(a));
  if (wrong) throw new ExprError(`"${wrong}" isn't an email address (it should look like name@example.com)`);
  const parts = [subject && `subject=${encodeURIComponent(subject)}`, message && `body=${words(message)}`].filter(Boolean);
  return `mailto:${addresses.map((a) => encodeURIComponent(a).replace('%40', '@')).join(',')}${parts.length ? '?' + parts.join('&') : ''}`;
}

function phone(number) {
  const plain = number.replace(/[\s().-]/g, '');
  if (!plain) throw new ExprError('There\u2019s no phone number here yet');
  if (!/^\+?\d{3,15}$/.test(plain)) throw new ExprError(`"${number.trim()}" isn't a phone number (use digits, like 0400 000 000 or +61 400 000 000)`);
  return plain;
}
export const callLink = (number) => `tel:${phone(number)}`;
export const textLink = (number, message = '') => `sms:${phone(number)}${message ? `?body=${words(message)}` : ''}`;
