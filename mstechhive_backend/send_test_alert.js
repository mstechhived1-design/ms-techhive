import 'dotenv/config';
import { sendTestEmail } from './utils/securityAlerts.js';

console.log('Starting test email script...');
sendTestEmail()
  .then(() => {
    console.log('Test email script execution completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Error running test email:', err);
    process.exit(1);
  });
