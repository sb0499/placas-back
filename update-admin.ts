import pool from './src/db';

async function main() {
  await pool.query(
    'UPDATE User SET password = ? WHERE email = ?',
    ['$2b$10$bpdpgvs3hMeQd4ughkggUudE9UuRs/sgwAK65a87zSeypSjvGig5.', 'admin@admin.com']
  );
  console.log("Contraseña del administrador actualizada correctamente.");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
