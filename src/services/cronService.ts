import cron from 'node-cron';
import nodemailer from 'nodemailer';
import ExcelJS from 'exceljs';
import pool from '../db';
import { RowDataPacket } from 'mysql2';

export const setupCronJobs = () => {
  // Ejecutar todos los domingos a las 23:00
  cron.schedule('0 23 * * 0', async () => {
    console.log('[Cron] Ejecutando tarea semanal de envío de reportes...');
    await sendWeeklyReport();
  });
};

export const sendWeeklyReport = async () => {
  try {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 7);

    const query = `
      SELECT 
        r.id, r.numero, r.apellidosNombres, r.placa, r.tipoVehiculo, r.fechaIngreso,
        l.nombre AS local_nombre,
        u.email AS user_email
      FROM Record r
      LEFT JOIN Local l ON r.localId = l.id
      LEFT JOIN User u ON r.userId = u.id
      WHERE r.fechaIngreso >= ? AND r.fechaIngreso <= ?
      ORDER BY r.fechaIngreso DESC
    `;
    const [rows] = await pool.query<RowDataPacket[]>(query, [startDate, endDate]);

    if (rows.length === 0) {
      console.log('[Cron] No hay registros en los últimos 7 días. No se enviará correo.');
      return;
    }

    // Generar Excel en memoria
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Registros Semanales');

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

    rows.forEach((record: any) => {
      worksheet.addRow({
        id: record.id,
        numero: record.numero,
        apellidosNombres: record.apellidosNombres,
        placa: record.placa,
        tipoVehiculo: record.tipoVehiculo,
        fechaIngreso: new Date(record.fechaIngreso).toLocaleString(),
        local: record.local_nombre,
        user: record.user_email
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();

    // Configurar Nodemailer
    const transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: process.env.MAIL_SECURE === "true",
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD,
      },
    });

    // Enviar correo
    await transporter.sendMail({
      from: process.env.MAIL_USER,
      to: process.env.EMAIL_TO,
      subject: 'Reporte Semanal de Registros de Placas',
      text: 'Adjunto el reporte semanal de registros de vehículos.',
      attachments: [
        {
          filename: `Reporte_Semanal_${startDate.toISOString().split('T')[0]}_al_${endDate.toISOString().split('T')[0]}.xlsx`,
          content: buffer as any,
        }
      ]
    });

    console.log('[Cron] Correo enviado exitosamente.');
  } catch (error) {
    console.error('[Cron] Error enviando reporte semanal:', error);
  }
};
