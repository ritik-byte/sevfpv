import { createApp } from '../server/contact.js';

const env = {
  ...process.env,
  SITE_ORIGIN: process.env.SITE_ORIGIN || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : ''),
};

export default createApp({ env });
