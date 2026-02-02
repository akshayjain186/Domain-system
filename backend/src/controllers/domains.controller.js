const { z } = require('zod');

const { pool } = require('../db/pool');

const domainCreateSchema = z.object({
  domain_name: z.string().min(1),
  description: z.string().optional().default(''),
});

const domainUpdateSchema = z
  .object({
    domain_name: z.string().min(1).optional(),
    description: z.string().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

async function listDomains(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, domain_name, description, created_at FROM domains ORDER BY created_at DESC'
    );
    return res.json({ domains: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function createDomain(req, res, next) {
  try {
    const { domain_name, description } = domainCreateSchema.parse(req.body);
    const result = await pool.query(
      'INSERT INTO domains (domain_name, description) VALUES ($1, $2) RETURNING id, domain_name, description, created_at',
      [domain_name, description]
    );
    return res.status(201).json({ domain: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function updateDomain(req, res, next) {
  try {
    const domainId = Number(req.params.id);
    const data = domainUpdateSchema.parse(req.body);

    const fields = [];
    const values = [];
    let idx = 1;

    if (data.domain_name !== undefined) {
      fields.push(`domain_name = $${idx++}`);
      values.push(data.domain_name);
    }
    if (data.description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(data.description);
    }

    values.push(domainId);

    const result = await pool.query(
      `UPDATE domains SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, domain_name, description, created_at`,
      values
    );

    if (result.rowCount === 0) return res.status(404).json({ message: 'Domain not found' });
    return res.json({ domain: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function deleteDomain(req, res, next) {
  try {
    const domainId = Number(req.params.id);
    const result = await pool.query('DELETE FROM domains WHERE id = $1', [domainId]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Domain not found' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

async function listMyDomains(req, res, next) {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `SELECT d.id, d.domain_name, d.description
       FROM user_domains ud
       JOIN domains d ON d.id = ud.domain_id
       WHERE ud.user_id = $1
       ORDER BY d.domain_name ASC`,
      [userId]
    );
    return res.json({ domains: result.rows });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listDomains,
  createDomain,
  updateDomain,
  deleteDomain,
  listMyDomains,
};
