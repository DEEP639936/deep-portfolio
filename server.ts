import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildResendEmailBody,
  createSlidingWindowRateLimiter,
  validateServerContactPayload,
} from './src/utils/contactServerLogic.ts';
import {
  resolveCorsHeaders,
  validateChatRequestPayload,
} from './src/server/askDeepSafety.ts';
import {
  runAskDeep,
  runAskDeepStream,
} from './src/server/askDeepService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DEFAULT_TO_EMAIL = 'deepbutani18@gmail.com';
const DEFAULT_FROM_EMAIL = 'Deep Butani Portfolio <onboarding@resend.dev>';

const contactLimiter = createSlidingWindowRateLimiter({
  maxRequests: 5,
  windowMs: 10 * 60 * 1000,
});

const chatLimiter = createSlidingWindowRateLimiter({
  maxRequests: 10,
  windowMs: 60 * 1000,
});

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Minimal API health & configuration availability (never returns secrets)
  app.get('/api/contact/status', (_req, res) => {
    const cfg = getResendConfig();
    res.json({
      configured: cfg.configured,
      recipient: cfg.toEmail,
    });
  });

  app.post('/api/contact', async (req, res) => {
    const ip = getClientIp(req);
    const rate = contactLimiter.allow(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error: `Too many inquiries from this connection. Please try again in ${rate.retryAfterSec} seconds.`,
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_BODY',
        error: 'Please provide a valid JSON inquiry payload.',
      });
      return;
    }

    const validation = validateServerContactPayload(req.body);
    if (validation.isSpamBot) {
      // Quietly acknowledge bots without forwarding email
      res.status(200).json({ ok: true, id: 'filtered' });
      return;
    }

    if (!validation.valid || !validation.data) {
      res.status(400).json({
        ok: false,
        code: 'VALIDATION_ERROR',
        errors: validation.errors,
        error: 'Please check the highlighted fields and try again.',
      });
      return;
    }

    const cfg = getResendConfig();
    if (!cfg.configured) {
      res.status(503).json({
        ok: false,
        code: 'EMAIL_NOT_CONFIGURED',
        error:
          'Direct email delivery is waiting for the RESEND_API_KEY environment variable to be configured. You can open your email app directly below.',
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
      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(rawText) as Record<string, unknown>;
      } catch {
        parsed = {};
      }

      if (!resendRes.ok) {
        console.error('[contact] Resend API error:', resendRes.status, rawText);
        res.status(502).json({
          ok: false,
          code: 'DELIVERY_FAILED',
          error:
            'The email provider could not deliver your message right now. Please try again or use the direct email link.',
        });
        return;
      }

      res.status(200).json({
        ok: true,
        id: typeof parsed.id === 'string' ? parsed.id : 'sent',
      });
    } catch (err) {
      console.error('[contact] Unexpected send error:', err);
      res.status(502).json({
        ok: false,
        code: 'NETWORK_ERROR',
        error:
          'Unable to reach the email delivery service. Please try again or open your email app directly.',
      });
    }
  });

  app.options('/api/chat', (req, res) => {
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
    const cors = resolveCorsHeaders(req.headers.origin, process.env.ALLOWED_ORIGIN, hostHeader);
    for (const [key, value] of Object.entries(cors.headers)) {
      res.setHeader(key, value);
    }
    if (!cors.allowed) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Origin not allowed.' });
      return;
    }
    res.status(204).end();
  });

  app.post('/api/chat', async (req, res) => {
    const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
    const cors = resolveCorsHeaders(req.headers.origin, process.env.ALLOWED_ORIGIN, hostHeader);
    for (const [key, value] of Object.entries(cors.headers)) {
      res.setHeader(key, value);
    }
    if (!cors.allowed) {
      res.status(403).json({ ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Origin not allowed.' });
      return;
    }

    const ip = getClientIp(req);
    const rate = chatLimiter.allow(ip);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error: `You've sent quite a few questions. Please wait ${rate.retryAfterSec} seconds and try again.`,
      });
      return;
    }

    const validation = validateChatRequestPayload(req.body);
    if (!validation.valid || !validation.data) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        error: validation.error || 'Please enter a valid question.',
      });
      return;
    }

    if (validation.data.stream) {
      res.status(200);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const writeEvent = (event: string, data: Record<string, unknown>) => {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      await runAskDeepStream(validation.data, {
        onDelta: (text) => writeEvent('delta', { text }),
        onFinal: (payload) => writeEvent('done', payload),
        onError: (_statusCode, code, message) =>
          writeEvent('error', { code, error: message }),
      });
      res.end();
      return;
    }

    const outcome = await runAskDeep(validation.data);
    if (!outcome.ok) {
      res.status(outcome.statusCode).json({
        ok: false,
        code: outcome.code,
        error: outcome.error,
      });
      return;
    }

    res.status(200).json({
      ok: true,
      answer: outcome.answer,
      sources: outcome.sources,
      refused: outcome.refused,
      grounded: outcome.grounded,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
