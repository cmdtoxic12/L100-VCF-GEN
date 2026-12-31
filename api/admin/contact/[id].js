import { getPool } from '../../_lib/db.js';
import { json, method, originCheck } from '../../_lib/http.js';
import { getAdmin } from '../../_lib/auth.js';
import {
  normalizeGhanaPhone,
  cleanName,
  validName,
  whatsappError,
} from '../../_lib/phone.js';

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
  if (!method(req, res, ['PATCH', 'DELETE'])) return;

  if (!(await getAdmin(req))) {
    return json(res, 401, { error: 'Unauthorized' });
  }

  if (!originCheck(req)) {
    return json(res, 403, { error: 'Request not allowed' });
  }

  const id = req.query.id;
  const pool = getPool();

  try {
    if (req.method === 'DELETE') {
      const result = await pool.query(
        `DELETE FROM contacts WHERE id = $1 RETURNING id`,
        [id]
      );
      return result.rowCount
        ? json(res, 200, { ok: true })
        : json(res, 404, { error: 'Contact not found.' });
    }

    const name = cleanName(req.body?.fullName);
    const phone = normalizeGhanaPhone(req.body?.phone);
    const level = String(req.body?.level || 'Level 100').trim();

    if (!validName(name)) {
      return json(res, 400, { error: 'Enter a valid full name.' });
    }
    if (!phone) {
      return json(res, 400, {
        error: whatsappError(req.body?.phone) || 'Enter a valid Ghanaian mobile number.',
      });
    }
    if (!ALLOWED_LEVELS.includes(level)) {
      return json(res, 400, { error: 'Select a valid level (Level 100–400).' });
    }

    const vcfName = `${name} ${levelShort(level)}`;

    const result = await pool.query(
      `UPDATE contacts
       SET
         full_name = $2,
         whatsapp = $3,
         level = $4,
         vcf_name = $5,
         updated_at = NOW()
       WHERE id = $1
       RETURNING
         id,
         full_name,
         whatsapp AS phone,
         level,
         vcf_name,
         created_at,
         updated_at`,
      [id, name, phone, level, vcfName]
    );

    return result.rowCount
      ? json(res, 200, { contact: result.rows[0] })
      : json(res, 404, { error: 'Contact not found.' });
  } catch (e) {
    if (e.code === '23505') {
      return json(res, 409, {
        error: 'Another contact already uses this name or number.',
      });
    }
    console.error('Contact update error:', e);
    return json(res, 500, { error: 'Unable to update contact.' });
  }
}
