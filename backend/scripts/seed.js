const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

dotenv.config();

const { pool } = require('../src/db/pool');

function requiredEnv(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

async function upsertUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (email)
     DO UPDATE SET
       name = EXCLUDED.name,
       password_hash = EXCLUDED.password_hash,
       role = EXCLUDED.role
     RETURNING id, name, email, role`,
    [name, email.toLowerCase(), passwordHash, role]
  );

  return result.rows[0];
}

async function ensureDomain({ domain_name, description }) {
  const existing = await pool.query('SELECT id FROM domains WHERE domain_name = $1 LIMIT 1', [domain_name]);
  if (existing.rowCount > 0) return { id: existing.rows[0].id, domain_name, description };

  const inserted = await pool.query(
    'INSERT INTO domains (domain_name, description) VALUES ($1, $2) RETURNING id, domain_name, description',
    [domain_name, description || '']
  );

  return inserted.rows[0];
}

async function setUserDomains(userId, domainIds) {
  await pool.query('DELETE FROM user_domains WHERE user_id = $1', [userId]);

  for (const domainId of domainIds) {
    await pool.query(
      'INSERT INTO user_domains (user_id, domain_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [userId, domainId]
    );
  }
}

async function main() {
  requiredEnv('DATABASE_URL');
  requiredEnv('JWT_SECRET');

  console.log('Seeding database...');

  const usersToSeed = [
    { name: 'Admin Ketan', email: 'admin@example.com', password: 'admin123', role: 'admin' },
    { name: 'Rahul Sharma', email: 'rahul@example.com', password: 'user12345', role: 'user' },
    { name: 'Priya Singh', email: 'priya@example.com', password: 'user12345', role: 'user' },
    { name: 'Aman Verma', email: 'aman@example.com', password: 'user12345', role: 'user' },
    { name: 'Neha Gupta', email: 'neha@example.com', password: 'user12345', role: 'user' },
  ];

  const seededUsers = [];
  for (const u of usersToSeed) {
    const user = await upsertUser(u);
    seededUsers.push(user);
  }

  const domainsToSeed = [
    { domain_name: 'example.com', description: 'Main marketing website' },
    { domain_name: 'api.example.com', description: 'Public API domain' },
    { domain_name: 'admin.example.com', description: 'Admin panel domain' },
    { domain_name: 'shop.example.com', description: 'E-commerce storefront' },
    { domain_name: 'status.example.com', description: 'Status page' },
  ];

  const seededDomains = [];
  for (const d of domainsToSeed) {
    const domain = await ensureDomain(d);
    seededDomains.push(domain);
  }

  const byEmail = new Map(seededUsers.map((u) => [u.email, u]));
  const byDomainName = new Map(seededDomains.map((d) => [d.domain_name, d]));

  await setUserDomains(byEmail.get('rahul@example.com').id, [byDomainName.get('example.com').id]);
  await setUserDomains(byEmail.get('priya@example.com').id, [
    byDomainName.get('api.example.com').id,
    byDomainName.get('status.example.com').id,
  ]);
  await setUserDomains(byEmail.get('aman@example.com').id, [
    byDomainName.get('shop.example.com').id,
    byDomainName.get('example.com').id,
  ]);
  await setUserDomains(byEmail.get('neha@example.com').id, [byDomainName.get('admin.example.com').id]);

  console.log('Seed complete.');
  console.log('Login credentials:');
  console.log('- admin@example.com / admin123 (admin)');
  console.log('- rahul@example.com / user12345 (user)');
  console.log('- priya@example.com / user12345 (user)');
  console.log('- aman@example.com / user12345 (user)');
  console.log('- neha@example.com / user12345 (user)');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
