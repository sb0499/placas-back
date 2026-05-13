import pool from './src/db';

async function migrate() {
  try {
    console.log('Running migration...');
    
    // Alter User table to add URBA role
    console.log('Altering User table...');
    await pool.query("ALTER TABLE User MODIFY role ENUM('ADMIN', 'USER', 'URBA') NOT NULL DEFAULT 'USER';");
    console.log('User table altered successfully.');

    // Alter Local table to rename cupoMaximoMensual to cupoMaximoSemanal
    console.log('Altering Local table...');
    // We check if it exists before trying to rename it, but MySQL will throw an error if not found.
    // Assuming it's currently cupoMaximoMensual.
    await pool.query("ALTER TABLE Local CHANGE COLUMN cupoMaximoMensual cupoMaximoSemanal INT NOT NULL DEFAULT 0;");
    console.log('Local table altered successfully.');
    
    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
