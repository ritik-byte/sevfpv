import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import nodemailer from 'nodemailer';
import path from 'node:path';

export const VALID_INTERESTS = [
  'Custom drone build',
  '3D design & print',
  'Drone labs / R&D',
  'Drone products',
  'Ready-to-fly drone',
  'Other',
];

const ALLOWED_EXTENSIONS = new Set([
  '.stl',
  '.obj',
  '.3mf',
  '.step',
  '.stp',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.pdf',
]);

const MAX_ATTACHMENTS = 2;
const MAX_TOTAL_ATTACHMENT_BYTES = Math.floor(2.5 * 1024 * 1024);

function isPrivateDevHostname(hostname) {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]' ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname) ||
    /^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

function isAllowedOrigin(req, env) {
  const origin = req.headers.origin;
  if (!origin) return true;

  let originUrl;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const configuredOrigins = (env.SITE_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (configuredOrigins.includes(origin)) return true;

  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim();
  const requestHost = forwardedHost || req.headers.host || '';
  if (requestHost && originUrl.host === requestHost) return true;

  if (
    env.NODE_ENV !== 'production' &&
    configuredOrigins.length === 0 &&
    isPrivateDevHostname(originUrl.hostname)
  ) {
    return true;
  }

  return false;
}

function parseSpecs(rawSpecs) {
  if (rawSpecs === undefined || rawSpecs === null) return [];
  if (typeof rawSpecs !== 'object' || Array.isArray(rawSpecs)) return null;
  const entries = Object.entries(rawSpecs);
  if (entries.length > 20) return null;
  const cleaned = [];
  for (const [k, v] of entries) {
    if (typeof k !== 'string') return null;
    const key = k.replace(/[\r\n]+/g, ' ').trim();
    if (!key || key.length > 60) return null;
    if (v === undefined || v === null || v === '') continue;
    if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') return null;
    const val = String(v).replace(/[\r\n]+/g, ' ').trim();
    if (val.length > 300) return null;
    if (val) cleaned.push([key, val]);
  }
  return cleaned;
}

function parseAttachments(rawAttachments) {
  if (rawAttachments === undefined || rawAttachments === null) return [];
  if (!Array.isArray(rawAttachments) || rawAttachments.length > MAX_ATTACHMENTS) return null;
  const parsed = [];
  let totalBytes = 0;
  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') return null;
    const { name, contentBase64 } = item;
    if (typeof name !== 'string' || typeof contentBase64 !== 'string') return null;
    const baseName = path.basename(name).replace(/[\r\n<>:"/\\|?*]+/g, '_').trim();
    if (!baseName || baseName.length > 120) return null;
    const ext = path.extname(baseName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) return null;
    const cleanedB64 = contentBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    if (!cleanedB64 || !/^[A-Za-z0-9+/]+=*$/.test(cleanedB64)) return null;
    const buffer = Buffer.from(cleanedB64, 'base64');
    if (buffer.length === 0) return null;
    totalBytes += buffer.length;
    if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) return null;
    parsed.push({ filename: baseName, content: buffer });
  }
  return parsed;
}

export function createApp({ env = process.env, transport } = {}) {
  const app = express();
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'connect-src': ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '4mb' }));

  const configured = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'CONTACT_TO'].every(
    (k) => env[k],
  );
  const mailer =
    transport ||
    (configured
      ? nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: Number(env.SMTP_PORT || 587),
          secure: env.SMTP_SECURE === 'true',
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        })
      : null);

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', mailConfigured: Boolean(mailer) }));

  app.post(
    '/api/contact',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 5,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      message: { error: 'Too many messages. Please try again in 15 minutes.' },
    }),
    async (req, res) => {
      if (!isAllowedOrigin(req, env)) {
        return res.status(403).json({ error: 'This request is not allowed.' });
      }

      const body = req.body || {};
      const {
        name,
        email,
        phone = '',
        interest,
        message,
        website,
        consent,
        specs,
        attachments,
      } = body;

      if (website) return res.status(400).json({ error: 'Unable to send this message.' });

      if (
        typeof name !== 'string' ||
        name.trim().length < 2 ||
        name.length > 100 ||
        typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        /[\r\n]/.test(email) ||
        typeof phone !== 'string' ||
        phone.length > 30 ||
        !VALID_INTERESTS.includes(interest) ||
        typeof message !== 'string' ||
        message.trim().length < 20 ||
        message.length > 5000 ||
        consent !== true
      ) {
        return res.status(400).json({
          error: 'Please complete all required fields. Your message must be at least 20 characters.',
        });
      }

      const parsedSpecs = parseSpecs(specs);
      if (parsedSpecs === null) {
        return res.status(400).json({ error: 'Invalid requirement specification format.' });
      }

      const parsedAttachments = parseAttachments(attachments);
      if (parsedAttachments === null) {
        return res.status(400).json({
          error:
            'Attachment error: upload up to 2 files (.stl, .obj, .3mf, .step, .jpg, .png, .webp, .pdf) under 2.5 MB total.',
        });
      }

      if (!mailer) {
        return res.status(503).json({
          error:
            'Email delivery is not configured yet in .env (SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM, CONTACT_TO). Please add your SMTP settings or use Send via WhatsApp.',
        });
      }

      const specBlock =
        parsedSpecs.length > 0
          ? `\n--- SUBMITTED REQUIREMENTS ---\n${parsedSpecs.map(([k, v]) => `${k}: ${v}`).join('\n')}\n`
          : '';
      const attachmentNote =
        parsedAttachments.length > 0
          ? `\nAttached files (${parsedAttachments.length}): ${parsedAttachments.map((a) => a.filename).join(', ')}\n`
          : '';

      try {
        await mailer.sendMail({
          from: env.SMTP_FROM,
          to: env.CONTACT_TO,
          replyTo: email,
          subject: `SARVFPV enquiry (${interest}) — ${name.trim().replace(/[\r\n]+/g, ' ').slice(0, 60)}`,
          text:
            `Name: ${name.trim()}\nEmail: ${email}\nPhone / WhatsApp: ${phone || 'Not provided'}\nInterest: ${interest}` +
            `${specBlock}${attachmentNote}\n--- MESSAGE ---\n${message.trim()}\n\nThe sender consented to being contacted about this enquiry.`,
          attachments: parsedAttachments,
        });
        res.json({ success: true });
      } catch (error) {
        console.error('Contact delivery failed:', error.code || 'SMTP_ERROR');
        res.status(502).json({
          error: 'Your message could not be delivered. Please try again shortly.',
        });
      }
    },
  );

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
  app.use((error, _req, res, next) => {
    if (error instanceof SyntaxError || error.type === 'entity.too.large') {
      return res.status(400).json({ error: 'Request payload is too large or invalid JSON.' });
    }
    next(error);
  });
  return app;
}
