import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { sendRegistrationEmail } from '../services/emailService';

export const register = async (req: Request, res: Response): Promise<void> => {
  const { email, password, localId } = req.body;

  try {
    const [localRows] = await pool.query<RowDataPacket[]>('SELECT * FROM Local WHERE id = ?', [localId]);
    if (localRows.length === 0) {
      res.status(404).json({ error: 'Local no encontrado' });
      return;
    }
    const local = localRows[0] as any;

    const [userRows] = await pool.query<RowDataPacket[]>('SELECT * FROM User WHERE localId = ? OR email = ?', [localId, email]);
    if (userRows.length > 0) {
      res.status(400).json({ error: 'Ya existe un usuario para este local o el email ya está en uso' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO User (email, password, role, localId, createdAt, updatedAt) VALUES (?, ?, ?, ?, NOW(), NOW())',
      [email, hashedPassword, 'USER', localId]
    );

    await sendRegistrationEmail(email, local.nombre);

    res.status(201).json({ id: result.insertId, email, role: 'USER', localId });
  } catch (error) {
    res.status(500).json({ error: 'Error registrando usuario' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM User WHERE email = ?', [email]);
    const user = rows[0] as any;
    
    if (!user) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      res.status(401).json({ error: 'Credenciales inválidas' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, localId: user.localId },
      process.env.JWT_SECRET as string,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        localId: user.localId,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Error en el servidor' });
  }
};
