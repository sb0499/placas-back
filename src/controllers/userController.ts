import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export const getUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const query = `
      SELECT 
        u.id, u.email, u.role, u.localId, u.createdAt, u.updatedAt,
        l.id AS local_id, l.nombre AS local_nombre, l.cupoMaximoMensual AS local_cupoMaximoMensual
      FROM User u
      LEFT JOIN Local l ON u.localId = l.id
      ORDER BY u.createdAt DESC
    `;
    const [rows] = await pool.query<RowDataPacket[]>(query);
    
    const usersWithoutPassword = rows.map((row: any) => ({
      id: row.id,
      email: row.email,
      role: row.role,
      localId: row.localId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      local: row.local_id ? {
        id: row.local_id,
        nombre: row.local_nombre,
        cupoMaximoMensual: row.local_cupoMaximoMensual
      } : null
    }));

    res.json(usersWithoutPassword);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo usuarios' });
  }
};

export const createUser = async (req: Request, res: Response): Promise<void> => {
  const { email, password, role, localId } = req.body;

  try {
    const [existingRows] = await pool.query<RowDataPacket[]>('SELECT * FROM User WHERE email = ?', [email]);
    if (existingRows.length > 0) {
      res.status(400).json({ error: 'El email ya está en uso' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO User (email, password, role, localId, createdAt, updatedAt) VALUES (?, ?, ?, ?, NOW(), NOW())',
      [email, hashedPassword, role || 'USER', localId || null]
    );

    res.status(201).json({ id: result.insertId, email, role: role || 'USER', localId: localId || null });
  } catch (error) {
    res.status(500).json({ error: 'Error creando usuario' });
  }
};

export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM User WHERE id = ?', [parseInt(id as string)]);
    res.json({ message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error eliminando usuario' });
  }
};
