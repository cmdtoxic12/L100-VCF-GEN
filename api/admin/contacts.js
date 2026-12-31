import { getPool } from '../_lib/db.js';
import { json, method, originCheck } from '../_lib/http.js';
import { getAdmin } from '../_lib/auth.js';
import {
  normalizeGhanaPhone,
  cleanName,
  validName,
  whatsappError,
} from '../_lib/phone.js';

const ALLOWED_LEVELS = ['Level 100', 'Level 200', 'Level 300', 'Level 400'];

function levelShort(level) {
  const map = {
    'Level 100': 'L100',
    'Level 200': 'L200',
    'Level 300': 'L300',
    'Level 400': 'L400',
  };
  return map[level] || 'L100';
}

export default async function handler(req, res) {
  if (!method(req, res, ['GET', 'POST'])) return;
  if (!(await getAdmin(req))) return json(res, 401, { error: 'Unauthorized' });

  const pool = getPool();

  try {
    // ── List ──
    if (req.method === 'GET') {
      const result = await pool.query(`
        SELECT
          id,
          full_name,
          whatsapp AS phone,
          level,
          vcf_name,
          created_at,
          updated_at
        FROM contacts
        ORDER BY created_at DESC
        LIMIT 10
      `);
      const count = await pool.query('SELECT count(*)::int AS count FROM contacts');
      return json(res, 200, {
        contacts: result.rows,
        total: count.rows[0].count,
        capacity: 350,
      });
    }

    // ── Create (admin) ──
    if (!originCheck(req)) return json(res, 403, { error: 'Request not allowed' });

    const name = cleanName(req.body?.fullName);
    const phone = normalizeGhanaPhone(req.body?.phone);
    const level = String(req.body?.level || 'Level 100').trim();

    if (!validName(name)) {
      return json(res, 400, { error: 'Enter a valid full name (2–80 characters).' });
    }
    if (!phone) {
      return json(res, 400, {
        error: whatsappError(req.body?.phone) || 'Enter a valid Ghanaian mobile number.',
      });
    }
    if (!ALLOWED_LEVELS.includes(level)) {
      return json(res, 400, {
        error: 'Select a valid level (Level 100–400).',
      });
    }

    const vcfName = `${name} ${levelShort(level)}`;

    const result = await pool.query(
      `INSERT INTO contacts (full_name, whatsapp, level, vcf_name)
       VALUES ($1, $2, $3, $4)
       RETURNING
         id,
         full_name,
         whatsapp AS phone,
         level,
         vcf_name,
         created_at,
         updated_at`,
      [name, phone, level, vcfName]
    );

    return json(res, 201, {
      message: 'Contact created.',
      contact: result.rows[0],
    });
  } catch (e) {
    if (e.code === '23505') {
      return json(res, 409, {
        error: 'This name or WhatsApp number is already registered.',
      });
    }
    console.error('Admin contacts error:', e);
    return json(res, 500, { error: 'Unable to process contacts request.' });
  }
}
