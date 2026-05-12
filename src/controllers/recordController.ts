import { Request, Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import pool from '../db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import ExcelJS from 'exceljs';

const fetchRecordsWithRelations = async () => {
  const query = `
    SELECT 
      r.id, r.numero, r.apellidosNombres, r.placa, r.tipoVehiculo, r.fechaIngreso, r.localId, r.userId, r.createdAt,
      l.id AS local_id, l.nombre AS local_nombre, l.cupoMaximoMensual AS local_cupoMaximoMensual,
      u.email AS user_email
    FROM Record r
    LEFT JOIN Local l ON r.localId = l.id
    LEFT JOIN User u ON r.userId = u.id
    ORDER BY r.fechaIngreso DESC
  `;
  const [rows] = await pool.query<RowDataPacket[]>(query);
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
      cupoMaximoMensual: row.local_cupoMaximoMensual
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

    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59, 999);

    const [countRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM Record WHERE localId = ? AND fechaIngreso >= ? AND fechaIngreso <= ?',
      [localId, startOfMonth, endOfMonth]
    );
    const count = countRows[0]?.count || 0;

    if (count >= local.cupoMaximoMensual) {
      res.status(403).json({ error: `El local ha excedido su cupo máximo mensual de ${local.cupoMaximoMensual} vehículos.` });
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
    const records = await fetchRecordsWithRelations();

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

