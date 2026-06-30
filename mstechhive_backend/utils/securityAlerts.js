import nodemailer from 'nodemailer';
import logger from './logger.js';

// Create nodemailer transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send a security alert email to mahe@mstechhive.com
 * @param {Object} alertDetails - Details of the security event
 * @param {string} alertDetails.type - Type of security event (e.g., 'CORS_VIOLATION', 'RATE_LIMIT_EXCEEDED', 'FAILED_LOGIN')
 * @param {string} alertDetails.message - Description of the event
 * @param {string} [alertDetails.ip] - IP address of the requester
 * @param {string} [alertDetails.path] - Requested path/URL
 * @param {Object} [alertDetails.meta] - Additional metadata
 */
export const sendSecurityAlert = async (alertDetails) => {
  const { type, message, ip = 'Unknown', path = 'Unknown', meta = {} } = alertDetails;

  const mailOptions = {
    from: `"MSTechHive Security" <${process.env.EMAIL_USER}>`,
    to: 'mahe@mstechhive.com',
    subject: `🚨 SECURITY ALERT: ${type}`,
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 2px solid #d9534f; border-radius: 5px; max-width: 600px;">
        <h2 style="color: #d9534f; margin-top: 0;">⚠️ MSTechHive Security Incident</h2>
        <hr style="border: 0; border-top: 1px solid #eee;">
        <p><strong>Event Type:</strong> <span style="background: #f2dede; color: #a94442; padding: 2px 5px; border-radius: 3px; font-family: monospace;">${type}</span></p>
        <p><strong>Time:</strong> ${new Date().toISOString()}</p>
        <p><strong>Client IP:</strong> ${ip}</p>
        <p><strong>Path:</strong> ${path}</p>
        <p><strong>Details:</strong></p>
        <blockquote style="background: #f9f9f9; border-left: 5px solid #d9534f; padding: 10px; margin: 10px 0;">
          ${message}
        </blockquote>
        ${Object.keys(meta).length ? `<p><strong>Metadata:</strong></p><pre style="background: #f4f4f4; padding: 10px; border-radius: 3px; font-family: monospace;">${JSON.stringify(meta, null, 2)}</pre>` : ''}
        <hr style="border: 0; border-top: 1px solid #eee;">
        <p style="font-size: 11px; color: #777;">This is an automated system alert. Please do not reply directly to this email.</p>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    logger.info(`Security alert email sent successfully: ${info.messageId}`);
  } catch (error) {
    logger.error('Failed to send security alert email:', error);
  }
};

// Send a test email immediately on startup/import if requested
export const sendTestEmail = async () => {
  logger.info('Sending test security email to mahe@mstechhive.com...');
  await sendSecurityAlert({
    type: 'SYSTEM_TEST_ALERT',
    message: 'This is a test security alert to verify the email integration is fully working.',
    ip: '127.0.0.1',
    path: '/api/security/test',
  });
};
