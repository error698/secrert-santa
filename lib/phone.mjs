// WhatsApp number handling. Numbers are stored as E.164 ("+919876543210").
// A 10-digit number with no country code is read as an Indian mobile (+91),
// which is the default for this event. Anything else needs its country code.

export function normalisePhone(raw, defaultCountry = '91') {
  if (typeof raw !== 'string' || raw.trim() === '') {
    return { error: 'Enter a WhatsApp number' };
  }
  const text = raw.trim();
  const hasPlus = text.startsWith('+');
  let digits = text.replace(/\D/g, '');
  if (!hasPlus && text.startsWith('00')) digits = digits.slice(2);
  else if (!hasPlus && digits.length === 10) digits = defaultCountry + digits;
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return { error: `"${text}" is not a valid WhatsApp number. Include the country code, e.g. +91 98765 43210` };
  }
  return { e164: `+${digits}` };
}

// wa.me links take digits only, without the plus sign.
export function waDigits(e164) {
  return e164.replace(/\D/g, '');
}
