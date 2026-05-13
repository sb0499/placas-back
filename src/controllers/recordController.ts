import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import ExcelJS from 'exceljs';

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
  const { numero, apellidosNombres, placa, tipoVehiculo, fechaIngreso } = req.body;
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

    const now = new Date();
    const dayOfWeek = now.getDay() || 7; // Convertir Domingo de 0 a 7
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 1);
    const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek + 7, 23, 59, 59, 999);

    const fechaIngresoDate = new Date(fechaIngreso);
    
    // Configurar startOfToday como límite inferior
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    if (fechaIngresoDate < startOfToday) {
      res.status(400).json({ error: 'No se permiten registrar fechas pasadas.' });
      return;
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM Record WHERE localId = ? AND fechaIngreso >= ? AND fechaIngreso <= ?',
      [localId, startOfWeek, endOfWeek]
    );
    const count = countRows[0]?.count || 0;

    if (count >= local.cupoMaximoSemanal) {
      res.status(403).json({ error: `El local ha excedido su cupo máximo semanal de ${local.cupoMaximoSemanal} vehículos.` });
      return;
    }

    const insertQuery = `
      INSERT INTO Record (numero, apellidosNombres, placa, tipoVehiculo, fechaIngreso, localId, userId, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
    `;
    const [result] = await pool.query<ResultSetHeader>(insertQuery, [
      parseInt(numero),
      apellidosNombres,
      placa,
      tipoVehiculo,
      new Date(fechaIngreso),
      localId,
      userId
    ]);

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

