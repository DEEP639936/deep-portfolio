import type { IncomingMessage, ServerResponse } from 'node:http';

const DEFAULT_TO_EMAIL = 'deepbutani18@gmail.com';

function getResendConfigured() {
  const rawKey = (process.env.RESEND_API_KEY || '').trim();
  const isPlaceholder =
    rawKey.length === 0 ||
    rawKey === 'MY_RESEND_API_KEY' ||
    rawKey.startsWith('REPLACE_');
  return !isPlaceholder;
}

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'Method not allowed.' }));
    return;
  }

  const recipient = (process.env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL).trim();
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(
    JSON.stringify({
      configured: getResendConfigured(),
      recipient,
    })
  );
}
