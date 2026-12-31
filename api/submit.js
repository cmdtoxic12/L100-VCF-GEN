import { neon } from '@neondatabase/serverless'

function getSQL() {
  const url = process.env.DATABASE_URL
  if (!url || !url.startsWith('postgres')) {
    throw new Error(
      'DATABASE_URL is missing or invalid. Set it in Vercel → Settings → Environment Variables (Production).'
    )
  }
  return neon(url)
}

const GH_PREFIXES = new Set([
  '020', '023', '024', '025', '026', '027', '028', '029',
  '050', '053', '054', '055', '056', '057', '058', '059',
])

function normalizePhone(phone) {
  let d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('233') && d.length >= 12) d = '0' + d.slice(3)
  if (d.startsWith('00233') && d.length >= 14) d = '0' + d.slice(5)
  return d
}

function validateWhatsApp(phone) {
  if (!phone || phone.length !== 10 || !phone.startsWith('0')) {
    return 'Enter a valid Ghana WhatsApp number (10 digits, e.g. 0244123456).'
  }
  if (!GH_PREFIXES.has(phone.slice(0, 3))) {
    return `Invalid network prefix (${phone.slice(0, 3)}). Use a real Ghana mobile prefix.`
  }
  return null
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' })
  }

  try {
    const sql = getSQL()
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
    const name = String(body.full_name || body.name || '').trim()
    const phone = normalizePhone(body.whatsapp || body.phone || '')

    if (!name || !phone) {
      return res.status(400).json({ error: 'Full name and WhatsApp number are required.' })
    }

    const phoneError = validateWhatsApp(phone)
    if (phoneError) {
      return res.status(400).json({ error: phoneError })
    }

    // Duplicate checks
    const byPhone = await sql`
      SELECT id, full_name, whatsapp FROM contacts WHERE whatsapp = ${phone} LIMIT 1
    `
    const byName = await sql`
      SELECT id, full_name, whatsapp FROM contacts WHERE lower(full_name) = lower(${name}) LIMIT 1
    `

    const phoneMatch = byPhone[0]
    const nameMatch = byName[0]

    if (phoneMatch && nameMatch && String(phoneMatch.id) === String(nameMatch.id)) {
      return res.status(409).json({ error: 'This name and number are already registered.' })
    }
    if (phoneMatch) {
      return res.status(409).json({
        error: `This WhatsApp number is already registered under "${phoneMatch.full_name}".`,
      })
    }
    if (nameMatch) {
      return res.status(409).json({
        error: `The name "${name}" is already registered with a different number.`,
      })
    }

    const inserted = await sql`
      INSERT INTO contacts (full_name, whatsapp, level)
      VALUES (${name}, ${phone}, 'L100')
      RETURNING id, full_name, whatsapp, level, created_at
    `

    return res.status(201).json({ success: true, contact: inserted[0] })
  } catch (err) {
    console.error('POST /api/submit error:', err)
    const msg = err?.message || String(err)

    // Helpful hints for common failures
    let hint = msg
    if (/relation ["']?contacts["']? does not exist/i.test(msg)) {
      hint =
        'Table "contacts" does not exist. Run the CREATE TABLE SQL in Neon SQL Editor.'
    } else if (/DATABASE_URL/i.test(msg)) {
      hint = msg
    } else if (/password authentication failed|connection|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
      hint =
        'Cannot connect to Neon. Check DATABASE_URL in Vercel (Production) and that the Neon project is active.'
    }

    return res.status(500).json({
      error: hint,
      // remove detail in production if you prefer; useful while debugging
      detail: process.env.NODE_ENV === 'production' ? undefined : msg,
    })
  }
}
