import { Request, Response } from 'express';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export const getAvailableLocals = async (req: Request, res: Response): Promise<void> => {
  try {
    const query = `
      SELECT l.* 
      FROM Local l
      LEFT JOIN User u ON l.id = u.localId
      WHERE u.id IS NULL
      ORDER BY l.nombre ASC
    `;
    const [rows] = await pool.query(query);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo locales disponibles' });
  }
};

export const getLocals = async (req: Request, res: Response): Promise<void> => {
  try {
    const [rows] = await pool.query('SELECT * FROM Local ORDER BY createdAt DESC');
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo locales' });
  }
};

export const createLocal = async (req: Request, res: Response): Promise<void> => {
  const { nombre, cupoMaximoSemanal, documentosEntregados } = req.body;
  try {
    const cupo = parseInt(cupoMaximoSemanal) || 0;
    const docs = documentosEntregados ? 1 : 0;
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO Local (nombre, cupoMaximoSemanal, documentosEntregados, createdAt, updatedAt) VALUES (?, ?, ?, NOW(), NOW())',
      [nombre, cupo, docs]
    );
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM Local WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Error creando local' });
  }
};

export const updateLocal = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { nombre, cupoMaximoSemanal, documentosEntregados } = req.body;
  try {
    const cupo = parseInt(cupoMaximoSemanal as string) || 0;
    const docs = documentosEntregados !== undefined ? (documentosEntregados ? 1 : 0) : 0;
    await pool.query(
      'UPDATE Local SET nombre = ?, cupoMaximoSemanal = ?, documentosEntregados = ?, updatedAt = NOW() WHERE id = ?',
      [nombre, cupo, docs, parseInt(id as string)]
    );
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM Local WHERE id = ?', [parseInt(id as string)]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Error actualizando local' });
  }
};

export const deleteLocal = async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM Local WHERE id = ?', [parseInt(id as string)]);
    res.json({ message: 'Local eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error eliminando local' });
  }
};

export const getMyLocal = async (req: any, res: Response): Promise<void> => {
  const localId = req.user?.localId;
  if (!localId) {
    res.status(404).json({ error: 'Usuario no asignado a un local' });
    return;
  }
  try {
    const [localRows] = await pool.query<RowDataPacket[]>('SELECT * FROM Local WHERE id = ?', [localId]);
    const local = localRows[0] as any;
    
    if (!local) {
      res.status(404).json({ error: 'Local no encontrado' });
      return;
    }
    
    // Contar uso actual de la semana
    const now = new Date();
    const dayOfWeek = now.getDay() || 7; // Convertir Domingo de 0 a 7
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
    const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 7, 23, 59, 59, 999);
    
    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM Record WHERE localId = ? AND fechaIngreso >= ? AND fechaIngreso <= ?',
      [localId, startOfWeek, endOfWeek]
    );
    const used = countRows[0]?.count || 0;

    res.json({ local, used, available: local.cupoMaximoSemanal - used });
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo info del local' });
  }
};

