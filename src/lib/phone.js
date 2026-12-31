/**
 * Ghana WhatsApp number helpers
 * Accepts: 024xxxxxxx, 054xxxxxxx, +23324xxxxxxx, 23324xxxxxxx, with spaces/dashes
 */

const GH_PREFIXES = [
  '020', '023', '024', '025', '026', '027', '028', '029',
  '050', '053', '054', '055', '056', '057', '058', '059',
]

/** Strip to digits only, then normalize to local 0XXXXXXXXX form */
export function normalizeGhPhone(input) {
  let d = String(input || '').replace(/\D/g, '')
  if (d.startsWith('233') && d.length >= 12) d = '0' + d.slice(3)
  if (d.startsWith('00233') && d.length >= 14) d = '0' + d.slice(5)
  return d
}

/**
 * Validate Ghana mobile number suitable for WhatsApp.
 * Returns { ok: true, phone } or { ok: false, error }
 */
export function validateWhatsAppNumber(input) {
  const raw = String(input || '').trim()
  if (!raw) {
    return { ok: false, error: 'WhatsApp number is required.' }
  }

  const phone = normalizeGhPhone(raw)

  if (!/^\d+$/.test(phone)) {
    return { ok: false, error: 'Number must contain only digits (spaces and + are fine).' }
  }

  if (phone.length !== 10) {
    return {
      ok: false,
      error: 'Enter a valid Ghana number with 10 digits (e.g. 0244123456).',
    }
  }

  if (!phone.startsWith('0')) {
    return {
      ok: false,
      error: 'Number should start with 0 (e.g. 0244123456) or +233…',
    }
  }

  const prefix = phone.slice(0, 3)
  if (!GH_PREFIXES.includes(prefix)) {
    return {
      ok: false,
      error: `Invalid network prefix (${prefix}). Use MTN, Telecel, AirtelTigo, etc. (e.g. 024, 054, 020).`,
    }
  }

  return { ok: true, phone }
}
