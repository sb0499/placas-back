import pool from './src/db';

async function migrate() {
  try {
    console.log('Running migration...');
    
    // Alter Local table to rename cupoMaximoMensual to cupoMaximoSemanal
    console.log('Altering Local table...');
    // We check if it exists before trying to rename it, but MySQL will throw an error if not found.
    console.log('Renombrando columna cupoMaximoMensual a cupoMaximoSemanal en Local...');
    // try {
    //   await pool.query('ALTER TABLE Local CHANGE cupoMaximoMensual cupoMaximoSemanal INT NOT NULL DEFAULT 0;');
    // } catch (e: any) {
    //   if (e.code === 'ER_BAD_FIELD_ERROR') {
    //     console.log('La columna cupoMaximoMensual no existe (probablemente ya se renombró).');
    //   } else {
    //     throw e;
    //   }
    // }

    console.log('Añadiendo columna documentosEntregados a Local...');
    try {
      await pool.query('ALTER TABLE Local ADD COLUMN documentosEntregados BOOLEAN NOT NULL DEFAULT FALSE;');
    } catch (e: any) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log('La columna documentosEntregados ya existe.');
      } else {
        throw e;
      }
    }

    console.log('Actualizando ENUM de roles en User...');
    await pool.query(`ALTER TABLE User MODIFY role ENUM('SUPERADMIN', 'ADMIN', 'USER', 'URBA') NOT NULL DEFAULT 'USER';`);
    console.log('Local table altered successfully.');
    
    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
  } finally {
    process.exit(0);
  }
}

migrate();
