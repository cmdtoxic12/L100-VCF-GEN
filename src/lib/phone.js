/** Ghana mobile prefixes (without leading 0 / country code): 2x and 5x networks */
const GH_MOBILE = /^[25]\d{8}$/;

/**
 * Normalize to E.164 Ghana format: +233XXXXXXXXX
 * Accepts: 024..., 54..., +23324..., 23324..., with spaces/dashes
 * Returns null if invalid.
 */
export function normalizePhone(value) {
  let digits = String(value || '').trim().replace(/[\s().-]/g, '');
  if (!digits) return null;
  if (!/^\+?\d+$/.test(digits)) return null;
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('233')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  return GH_MOBILE.test(digits) ? `+233${digits}` : null;
}

/** Digits only for the input field (national, no leading 0), max 9 */
export function formatLocalPhone(value) {
  return String(value || '')
    .replace(/\D/g, '')
    .replace(/^233/, '')
    .replace(/^0/, '')
    .slice(0, 9);
}

/**
 * Validate WhatsApp number before submit.
 * Returns { ok: true, phone } or { ok: false, error }
 */
export function validateWhatsAppNumber(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return { ok: false, error: 'Enter your WhatsApp number.' };
  }

  const digitsOnly = raw.replace(/\D/g, '');
  if (!digitsOnly) {
    return { ok: false, error: 'WhatsApp number must contain digits.' };
  }

  // National part after stripping 233 / leading 0
  let national = digitsOnly;
  if (national.startsWith('233')) national = national.slice(3);
  else if (national.startsWith('0')) national = national.slice(1);

  if (national.length < 9) {
    return {
      ok: false,
      error: 'Number is too short. Enter 9 digits after +233 (e.g. 24 412 3456).',
    };
  }

  if (national.length > 9) {
    return {
      ok: false,
      error: 'Number is too long. Use a Ghana mobile number only.',
    };
  }

  if (!/^[25]/.test(national)) {
    return {
      ok: false,
      error: 'Use a valid Ghana mobile prefix (MTN, Telecel, AirtelTigo — starts with 2 or 5).',
    };
  }

  if (!GH_MOBILE.test(national)) {
    return { ok: false, error: 'Enter a valid Ghanaian WhatsApp number.' };
  }

  return { ok: true, phone: `+233${national}` };
}
