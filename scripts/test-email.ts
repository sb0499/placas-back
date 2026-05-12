import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

async function testEmail() {
  const transporter = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: process.env.MAIL_SECURE === "true",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: process.env.MAIL_USER,
    to: process.env.EMAIL_TO,
    subject: "Prueba de envío de correo - Sistema de Control de Placas",
    text: "Este es un correo de prueba para verificar la configuración SMTP.",
  });

  console.log('[Test] Correo de prueba enviado exitosamente.');
}

testEmail()
  .then(() => {
    console.log('[Test] Prueba completada.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('[Test] Error en prueba de envío de correo:', error);
    process.exit(1);
  });
