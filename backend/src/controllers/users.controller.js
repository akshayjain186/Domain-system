const bcrypt = require('bcryptjs');
const { z } = require('zod');

const { pool } = require('../db/pool');

const createUserSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['admin', 'user']),
});

const updateUserSchema = z
  .object({
    name: z.string().min(1).optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
    role: z.enum(['admin', 'user']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided',
  });

async function listUsers(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    return res.json({ users: result.rows });
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password, role } = createUserSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at',
      [name, email.toLowerCase(), passwordHash, role]
    );

    return res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Email already in use' });
    }
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const data = updateUserSchema.parse(req.body);

    const fields = [];
    const values = [];
    let idx = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${idx++}`);
      values.push(data.name);
    }
    if (data.email !== undefined) {
      fields.push(`email = $${idx++}`);
      values.push(data.email.toLowerCase());
    }
    if (data.role !== undefined) {
      fields.push(`role = $${idx++}`);
      values.push(data.role);
    }
    if (data.password !== undefined) {
      const passwordHash = await bcrypt.hash(data.password, 10);
      fields.push(`password_hash = $${idx++}`);
      values.push(passwordHash);
    }

    values.push(userId);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING id, name, email, role, created_at`,
      values
    );

    if (result.rowCount === 0) return res.status(404).json({ message: 'User not found' });
    return res.json({ user: result.rows[0] });
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const result = await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'User not found' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

async function getUserDomains(req, res, next) {
  try {
    const userId = Number(req.params.id);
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

const setUserDomainsSchema = z.object({
  domainIds: z.array(z.coerce.number().int().positive()),
});

async function setUserDomains(req, res, next) {
  const client = await pool.connect();
  try {
    const userId = Number(req.params.id);
    const { domainIds } = setUserDomainsSchema.parse(req.body);

    await client.query('BEGIN');

    const user = await client.query('SELECT id FROM users WHERE id = $1', [userId]);
    if (user.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'User not found' });
    }

    await client.query('DELETE FROM user_domains WHERE user_id = $1', [userId]);

    for (const domainId of domainIds) {
      await client.query(
        'INSERT INTO user_domains (user_id, domain_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [userId, domainId]
      );
    }

    await client.query('COMMIT');
    return res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  setUserDomains,
  getUserDomains,
};
