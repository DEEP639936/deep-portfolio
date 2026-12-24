import type { IncomingMessage, ServerResponse } from 'node:http';
import { createSlidingWindowRateLimiter } from '../src/utils/contactServerLogic.ts';
import {
  resolveCorsHeaders,
  validateChatRequestPayload,
} from '../src/server/askDeepSafety.ts';
import {
  runAskDeep,
  runAskDeepStream,
} from '../src/server/askDeepService.ts';

const MAX_BODY_BYTES = 16 * 1024;

// Limit each IP to 10 questions per 60 seconds to prevent abuse & manage API quota
const chatLimiter = createSlidingWindowRateLimiter({
  maxRequests: 10,
  windowMs: 60 * 1000,
});

function setHeaders(res: ServerResponse, headers: Record<string, string>) {
  for (const [key, value] of Object.entries(headers)) {
    res.setHeader(key, value);
  }
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: Record<string, unknown>,
  extraHeaders?: Record<string, string>
) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (extraHeaders) setHeaders(res, extraHeaders);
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

function writeSseEvent(
  res: ServerResponse,
  event: string,
  data: Record<string, unknown>
) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
) {
  const originHeader =
    typeof req.headers.origin === 'string' ? req.headers.origin : undefined;
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const cors = resolveCorsHeaders(originHeader, process.env.ALLOWED_ORIGIN, hostHeader);

  if (!cors.allowed) {
    sendJson(res, 403, { ok: false, code: 'FORBIDDEN_ORIGIN', error: 'Origin not allowed.' }, cors.headers);
    return;
  }

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    setHeaders(res, cors.headers);
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed.' }, cors.headers);
    return;
  }

  const ip = getClientIp(req);
  const rate = chatLimiter.allow(ip);
  if (!rate.allowed) {
    sendJson(
      res,
      429,
      {
        ok: false,
        code: 'RATE_LIMITED',
        error: `You've sent quite a few questions. Please wait ${rate.retryAfterSec} seconds and try again.`,
      },
      { ...cors.headers, 'Retry-After': String(rate.retryAfterSec) }
    );
    return;
  }

  let parsedBody: unknown;
  try {
    parsedBody = await readJsonBody(req);
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    sendJson(
      res,
      code === 'BODY_TOO_LARGE' ? 413 : 400,
      {
        ok: false,
        code: 'INVALID_BODY',
        error: 'Please send a valid JSON chat payload.',
      },
      cors.headers
    );
    return;
  }

  const validation = validateChatRequestPayload(parsedBody);
  if (!validation.valid || !validation.data) {
    sendJson(
      res,
      400,
      {
        ok: false,
        code: 'INVALID_INPUT',
        error: validation.error || 'Please enter a valid question.',
      },
      cors.headers
    );
    return;
  }

  if (validation.data.stream) {
    res.statusCode = 200;
    setHeaders(res, {
      ...cors.headers,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });

    await runAskDeepStream(validation.data, {
      onDelta: (text) => writeSseEvent(res, 'delta', { text }),
      onFinal: (payload) => writeSseEvent(res, 'done', payload),
      onError: (_statusCode, code, message) =>
        writeSseEvent(res, 'error', { code, error: message }),
    });
    res.end();
    return;
  }

  const outcome = await runAskDeep(validation.data);
  if (!outcome.ok) {
    sendJson(
      res,
      outcome.statusCode,
      {
        ok: false,
        code: outcome.code,
        error: outcome.error,
      },
      cors.headers
    );
    return;
  }

  sendJson(
    res,
    200,
    {
      ok: true,
      answer: outcome.answer,
      sources: outcome.sources,
      refused: outcome.refused,
      grounded: outcome.grounded,
    },
    cors.headers
  );
}
