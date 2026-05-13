import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import ExcelJS from 'exceljs';
import { sendPlateRegistrationEmail } from '../services/emailService';

const fetchRecordsWithRelations = async (startDate?: string, endDate?: string) => {
  let query = `
    SELECT 
      r.id, r.numero, r.apellidosNombres, r.placa, r.tipoVehiculo, r.fechaIngreso, r.localId, r.userId, r.createdAt,
      l.id AS local_id, l.nombre AS local_nombre, l.cupoMaximoSemanal AS local_cupoMaximoSemanal,
      u.email AS user_email
    FROM Record r
    LEFT JOIN Local l ON r.localId = l.id
    LEFT JOIN User u ON r.userId = u.id
  `;
  const params: any[] = [];
  
  if (startDate && endDate) {
    query += ` WHERE r.fechaIngreso >= ? AND r.fechaIngreso <= ? `;
    params.push(new Date(startDate), new Date(endDate));
  }
  
  query += ` ORDER BY r.fechaIngreso DESC `;
  const [rows] = await pool.query<RowDataPacket[]>(query, params);
  return rows.map((row: any) => ({
    id: row.id,
    numero: row.numero,
    apellidosNombres: row.apellidosNombres,
    placa: row.placa,
    tipoVehiculo: row.tipoVehiculo,
    fechaIngreso: row.fechaIngreso,
    localId: row.localId,
    userId: row.userId,
    createdAt: row.createdAt,
    local: {
      id: row.local_id,
      nombre: row.local_nombre,
      cupoMaximoSemanal: row.local_cupoMaximoSemanal
    },
    user: {
      email: row.user_email
    }
  }));
};

export const getRecords = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const records = await fetchRecordsWithRelations();
    res.json(records);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo registros' });
  }
};

export const createRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const { numero, apellidosNombres, placa, tipoVehiculo } = req.body;
  const userId = req.user?.id;
  const localId = req.user?.localId;

  if (!userId || !localId) {
    res.status(403).json({ error: 'Usuario no asignado a un local' });
    return;
  }

  try {
    const [localRows] = await pool.query<RowDataPacket[]>('SELECT * FROM Local WHERE id = ?', [localId]);
    const local = localRows[0] as any;
    
    if (!local) {
      res.status(404).json({ error: 'Local no encontrado' });
      return;
    }

    const [userRows] = await pool.query<RowDataPacket[]>('SELECT email FROM User WHERE id = ?', [userId]);
    const user = userRows[0] as any;

    const now = new Date();
    const dayOfWeek = now.getDay() || 7; // Convertir Domingo de 0 a 7
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
    const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 7, 23, 59, 59, 999);

    const fechaIngresoDate = now; // Quemamos la fecha y hora del sistema servidor

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM Record WHERE localId = ? AND fechaIngreso >= ? AND fechaIngreso <= ?',
      [localId, startOfWeek, endOfWeek]
    );
    const count = countRows[0]?.count || 0;

    if (count >= local.cupoMaximoSemanal) {
      res.status(403).json({ error: `El local ha excedido su cupo máximo semanal de ${local.cupoMaximoSemanal} vehículos.` });
      return;
    }

    const [existingPlateRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Record WHERE placa = ? AND fechaIngreso >= ? AND fechaIngreso <= ?',
      [placa.toUpperCase(), startOfWeek, endOfWeek]
    );
    if (existingPlateRows.length > 0) {
      res.status(400).json({ error: 'Esta placa ya se encuentra registrada para esta semana.' });
      return;
    }

    const insertQuery = `
      INSERT INTO Record (numero, apellidosNombres, placa, tipoVehiculo, fechaIngreso, localId, userId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `;
    const [result] = await pool.query<ResultSetHeader>(insertQuery, [
      parseInt(numero),
      apellidosNombres.toUpperCase(),
      placa.toUpperCase(),
      tipoVehiculo,
      fechaIngresoDate,
      localId,
      userId
    ]);

    await sendPlateRegistrationEmail(user.email, local.nombre, placa.toUpperCase(), fechaIngresoDate);

    const [newRecordRows] = await pool.query<RowDataPacket[]>('SELECT * FROM Record WHERE id = ?', [result.insertId]);
    res.status(201).json(newRecordRows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Error creando registro' });
  }
};

export const downloadExcel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;
    const records = await fetchRecordsWithRelations(startDate as string, endDate as string);

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros');

    worksheet.columns = [
      { header: 'ID', key: 'id', width: 10 },
      { header: 'Número', key: 'numero', width: 10 },
      { header: 'Apellidos y Nombres', key: 'apellidosNombres', width: 30 },
      { header: 'Placa', key: 'placa', width: 15 },
      { header: 'Tipo Vehículo', key: 'tipoVehiculo', width: 15 },
      { header: 'Fecha de Ingreso', key: 'fechaIngreso', width: 20 },
      { header: 'Local', key: 'local', width: 25 },
      { header: 'Registrado por', key: 'user', width: 25 },
    ];

    records.forEach((record: any) => {
      worksheet.addRow({
        id: record.id,
        numero: record.numero,
        apellidosNombres: record.apellidosNombres,
        placa: record.placa,
        tipoVehiculo: record.tipoVehiculo,
        fechaIngreso: record.fechaIngreso.toLocaleString(),
        local: record.local.nombre,
        user: record.user.email
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=registros.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ error: 'Error generando reporte excel' });
  }
};

export const getMyRecords = async (req: AuthRequest, res: Response): Promise<void> => {
  const localId = req.user?.localId;
  if (!localId) {
    res.status(403).json({ error: 'Usuario no asignado a un local' });
    return;
  }

  try {
    const { startDate, endDate } = req.query;
    let query = 'SELECT * FROM Record WHERE localId = ?';
    const params: any[] = [localId];

    if (startDate && endDate) {
      query += ' AND fechaIngreso >= ? AND fechaIngreso <= ?';
      params.push(new Date(startDate as string), new Date(endDate as string));
    }
    
    query += ' ORDER BY fechaIngreso DESC';
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo registros' });
  }
};

export const deleteRecord = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const localId = req.user?.localId;
  const role = req.user?.role;

  try {
    const [recordRows] = await pool.query<RowDataPacket[]>('SELECT * FROM Record WHERE id = ?', [id]);
    const record = recordRows[0];

    if (!record) {
      res.status(404).json({ error: 'Registro no encontrado' });
      return;
    }

    if (role !== 'ADMIN' && role !== 'SUPERADMIN' && record.localId !== localId) {
      res.status(403).json({ error: 'No tienes permisos para eliminar este registro' });
      return;
    }

    await pool.query('DELETE FROM Record WHERE id = ?', [id]);
    res.json({ message: 'Registro eliminado exitosamente' });
  } catch (error) {
    res.status(500).json({ error: 'Error eliminando registro' });
  }
};

