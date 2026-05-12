import { Request, Response } from 'express';
import pool from '../db';
import { RowDataPacket } from 'mysql2';

export const getRecordsForIntegration = async (req: Request, res: Response): Promise<void> => {
  const { startDate, endDate } = req.query;

  try {
    let query = `
      SELECT r.id, r.numero, r.apellidosNombres, r.placa, r.tipoVehiculo, r.fechaIngreso, l.nombre AS local_nombre
      FROM Record r
      LEFT JOIN Local l ON r.localId = l.id
    `;
    const params: any[] = [];

    if (startDate && endDate) {
      query += ` WHERE r.fechaIngreso >= ? AND r.fechaIngreso <= ?`;
      params.push(new Date(startDate as string), new Date(endDate as string));
    }

    query += ` ORDER BY r.fechaIngreso ASC`;

    const [rows] = await pool.query<RowDataPacket[]>(query, params);

    const formattedRecords = rows.map((r: any) => ({
      id: r.id,
      numero: r.numero,
      apellidosNombres: r.apellidosNombres,
      placa: r.placa,
      tipoVehiculo: r.tipoVehiculo,
      fechaIngreso: r.fechaIngreso,
      local: r.local_nombre
    }));

    res.json(formattedRecords);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo registros para integración' });
  }
};
