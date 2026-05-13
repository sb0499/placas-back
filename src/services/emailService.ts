import nodemailer from 'nodemailer';

const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT),
    secure: process.env.MAIL_SECURE === "true",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASSWORD,
    },
  });
};

export const sendRegistrationEmail = async (email: string, localNombre: string) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.MAIL_USER,
      to: email,
      subject: `¡Bienvenido al Sistema de Registro de Placas, ${localNombre}!`,
      html: `
        <h2>Hola ${localNombre},</h2>
        <p>Tu cuenta ha sido creada exitosamente en el sistema de registro de Placas.</p>
        <p>A partir de ahora podrás ingresar al sistema y gestionar las placas de tus vehículos, respetando el cupo asignado a tu local.</p>
        <br/>
        <p>Saludos.<br/></p>
      `,
    });
    console.log(`[Email] Correo de bienvenida enviado a ${email}`);
  } catch (error) {
    console.error(`[Email] Error enviando correo de bienvenida a ${email}:`, error);
  }
};

export const sendPlateRegistrationEmail = async (email: string, localNombre: string, placa: string, fechaIngreso: Date) => {
  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.MAIL_USER,
      to: email,
      subject: `Registro de Placa Exitoso - ${placa}`,
      html: `
        <h2>Hola ${localNombre},</h2>
        <p>Has registrado exitosamente la placa <strong>${placa}</strong> en nuestro sistema.</p>
        <p><strong>Fecha y hora de ingreso:</strong> ${new Date(fechaIngreso).toLocaleString()}</p>
        <br/>
        <p>Recuerda que debes entregar el FORMULARIO DE INGRESO A PARQUEADEROS en Administración para que este registro sea válido en la semana.</p>
        <br/>
        <p>Saludos.<br/></p>
      `,
    });
    console.log(`[Email] Correo de registro de placa enviado a ${email}`);
  } catch (error) {
    console.error(`[Email] Error enviando correo de placa a ${email}:`, error);
  }
};
