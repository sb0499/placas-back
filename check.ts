import pool from './src/db';

async function check() {
  try {
    const query = `
      SELECT 
        u.id, u.email, u.role, u.localId, u.createdAt, u.updatedAt,
        l.id AS local_id, l.nombre AS local_nombre, l.cupoMaximoSemanal AS local_cupoMaximoSemanal
      FROM User u
      LEFT JOIN Local l ON u.localId = l.id
      ORDER BY u.createdAt DESC
    `;
    const [rows] = await pool.query(query);
    console.log('Query successful, got rows:', (rows as any[]).length);
  } catch (e) {
    console.error('Error in query:', e);
  } finally {
    process.exit(0);
  }
}

check();
