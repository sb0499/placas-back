import pool from './src/db';

async function main() {
  await pool.query(
    'UPDATE User SET password = ? WHERE email = ?',
    ['$2a$12$2kvCMrODTJHxOuIO5KHPB.CErvc3los1F/CP5bB0KxAc.CR5pAuM2', 'admin@admin.com']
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
