import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  buildResendEmailBody,
  createSlidingWindowRateLimiter,
  validateServerContactPayload,
} from '../src/utils/contactServerLogic.ts';

const DEFAULT_TO_EMAIL = 'deepbutani18@gmail.com';
const DEFAULT_FROM_EMAIL = 'Deep Butani Portfolio <onboarding@resend.dev>';
const MAX_BODY_BYTES = 16 * 1024;

const contactLimiter = createSlidingWindowRateLimiter({
  maxRequests: 5,
  windowMs: 10 * 60 * 1000,
});

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: Record<string, unknown>,
  extraHeaders?: Record<string, string>
) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.end(JSON.stringify(body));
}

function getClientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  // Vercel's Node runtime may pre-parse JSON bodies on req.body
  const maybeParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (maybeParsed !== undefined) {
    if (typeof maybeParsed === 'string') {
      return Promise.resolve(JSON.parse(maybeParsed));
    }
    return Promise.resolve(maybeParsed);
  }

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw.length > 0 ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });

    req.on('error', reject);
  });
}

function getResendConfig() {
  const rawKey = (process.env.RESEND_API_KEY || '').trim();
  const isPlaceholder =
    rawKey.length === 0 ||
    rawKey === 'MY_RESEND_API_KEY' ||
    rawKey.startsWith('REPLACE_');
  const toEmail = (process.env.CONTACT_TO_EMAIL || DEFAULT_TO_EMAIL).trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL).trim();

  return {
    apiKey: isPlaceholder ? '' : rawKey,
    configured: !isPlaceholder,
    toEmail,
    fromEmail,
  };
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
    return;
  }

  const ip = getClientIp(req);
  const rate = contactLimiter.allow(ip);
  if (!rate.allowed) {
    sendJson(
      res,
      429,
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: `Too many inquiries from this connection. Please try again in ${rate.retryAfterSec} seconds.`,
      },
      { 'Retry-After': String(rate.retryAfterSec) }
    );
    return;
  }

  let parsedBody: unknown;
  try {
    parsedBody = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    sendJson(res, code === 'BODY_TOO_LARGE' ? 413 : 400, {
      ok: false,
      code: 'INVALID_BODY',
      error: 'Please provide a valid JSON inquiry payload.',
    });
    return;
  }

  if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
    sendJson(res, 400, {
      ok: false,
      code: 'INVALID_BODY',
      error: 'Please provide a valid JSON inquiry payload.',
    });
    return;
  }

  const validation = validateServerContactPayload(parsedBody);
  if (validation.isSpamBot) {
    sendJson(res, 200, { ok: true, id: 'filtered' });
    return;
  }

  if (!validation.valid || !validation.data) {
    sendJson(res, 400, {
      ok: false,
      code: 'VALIDATION_ERROR',
      errors: validation.errors,
      error: 'Please check the highlighted fields and try again.',
    });
    return;
  }

  const cfg = getResendConfig();
  if (!cfg.configured) {
    sendJson(res, 503, {
      ok: false,
      code: 'EMAIL_NOT_CONFIGURED',
      error:
        'Direct email delivery is waiting for RESEND_API_KEY to be configured in Vercel Environment Variables. You can open your email app directly below.',
    });
    return;
  }

  try {
    const emailBody = buildResendEmailBody({
      from: cfg.fromEmail,
      to: cfg.toEmail,
      payload: validation.data,
    });

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailBody),
    });

    const rawText = await resendRes.text();
    let resendData: Record<string, unknown> = {};
    try {
      resendData = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      resendData = {};
    }

    if (!resendRes.ok) {
      console.error('[contact] Resend API error:', resendRes.status, rawText);
      sendJson(res, 502, {
        ok: false,
        code: 'DELIVERY_FAILED',
        error:
          'The email provider could not deliver your message right now. Please try again or use the direct email link.',
      });
      return;
    }

    sendJson(res, 200, {
      ok: true,
      id: typeof resendData.id === 'string' ? resendData.id : 'sent',
    });
  } catch (err) {
    console.error('[contact] Unexpected send error:', err);
    sendJson(res, 502, {
      ok: false,
      code: 'NETWORK_ERROR',
      error:
        'Unable to reach the email delivery service. Please try again or open your email app directly.',
    });
  }
}
