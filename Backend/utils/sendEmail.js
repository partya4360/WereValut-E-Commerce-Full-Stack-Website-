const nodemailer = require('nodemailer');

const sendEmail = async ({ email, subject, message, attachments = [] }) => {
  const emailUser = (process.env.EMAIL_USER || process.env.GMAIL_USER || '').trim();
  const emailPass = (process.env.EMAIL_PASS || process.env.GMAIL_PASS || '').replace(/\s/g, '');

  if (!emailUser || !emailPass) {
    throw new Error('Email credentials are missing. Configure EMAIL_USER and EMAIL_PASS.');
  }
  if (!email) {
    throw new Error('Recipient email is missing.');
  }

  const port = Number.parseInt(process.env.EMAIL_PORT || '587', 10);
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST || 'smtp.gmail.com',
    port,
    secure: port === 465,
    auth: {
      user: emailUser,
      pass: emailPass,
    },
    requireTLS: port === 587,
    tls: {
      servername: process.env.EMAIL_HOST || 'smtp.gmail.com'
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 30000,
  });

  await transporter.sendMail({
    from: `"WearValut Support" <${emailUser}>`,
    to: email,
    subject,
    html: message,
    attachments,
  });
  console.log(`Email successfully sent to ${email}`);
};

module.exports = sendEmail;