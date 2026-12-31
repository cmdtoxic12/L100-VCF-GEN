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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') return res.status(200).end()

  try {
    const sql = getSQL()

    if (req.method === 'GET') {
      const rows = await sql`
        SELECT id, full_name, whatsapp, level, created_at
        FROM contacts
        ORDER BY created_at DESC
        LIMIT 50
      `
      return res.status(200).json(rows)
    }

    if (req.method === 'PUT') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}
      const id = body.id
      const name = String(body.full_name || '').trim()
      const phone = String(body.whatsapp || '')
        .trim()
        .replace(/\s+/g, '')
        .replace(/^\+233/, '0')

      if (!id || !name || !phone) {
        return res.status(400).json({ error: 'id, full_name and whatsapp are required.' })
      }

      const updated = await sql`
        UPDATE contacts
        SET full_name = ${name}, whatsapp = ${phone}
        WHERE id = ${id}::uuid
        RETURNING id, full_name, whatsapp, level, created_at
      `
      if (!updated[0]) return res.status(404).json({ error: 'Contact not found' })
      return res.status(200).json(updated[0])
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch (err) {
    console.error('API /api/admin error:', err)
    const msg = err?.message || String(err)
    let hint = msg
    if (/relation ["']?contacts["']? does not exist/i.test(msg)) {
      hint = 'Table "contacts" does not exist. Run the CREATE TABLE SQL in Neon SQL Editor.'
    } else if (/DATABASE_URL/i.test(msg)) {
      hint = msg
    }
    return res.status(500).json({ error: hint })
  }
}
