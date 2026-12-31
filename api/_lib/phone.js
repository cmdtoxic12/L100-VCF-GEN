const GH_MOBILE = /^[25]\d{8}$/;

export function normalizeGhanaPhone(input) {
  if (typeof input !== 'string') return null;
  let digits = input.trim().replace(/[\s().-]/g, '');
  if (!digits) return null;
  if (!/^\+?\d+$/.test(digits)) return null;
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.startsWith('233')) digits = digits.slice(3);
  else if (digits.startsWith('0')) digits = digits.slice(1);
  if (!GH_MOBILE.test(digits)) return null;
  return `+233${digits}`;
}

export function cleanName(name) {
  return typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
}

export function validName(name) {
  return name.length >= 2 && name.length <= 80 && /^[\p{L}\p{M} .'-]+$/u.test(name);
}

/** Explicit check used before insert — returns error string or null */
export function whatsappError(input) {
  if (typeof input !== 'string' || !input.trim()) {
    return 'Enter a valid Ghanaian WhatsApp number.';
  }
  if (!normalizeGhanaPhone(input)) {
    return 'Enter a valid Ghanaian mobile number (e.g. 024 412 3456 or 53 567 9394).';
  }
  return null;
}
