export interface ContactPayloadInput {
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  website?: unknown; // Honeypot field for bot filtering
}

export interface SanitizedContactPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactValidationResult {
  valid: boolean;
  isSpamBot?: boolean;
  errors: {
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  };
  data?: SanitizedContactPayload;
}

const EMAIL_RE = /^[^\s@<>(),;:"[\]\\]+@[^\s@<>(),;:"[\]\\]+\.[^\s@<>(),;:"[\]\\]{2,}$/;

export function stripHeaderControls(value: string): string {
  return value.replace(/[\r\n\0]+/g, ' ').trim();
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateServerContactPayload(
  input: ContactPayloadInput
): ContactValidationResult {
  const honeypot =
    typeof input.website === 'string' ? input.website.trim() : '';
  if (honeypot.length > 0) {
    return { valid: false, isSpamBot: true, errors: {} };
  }

  const rawName = typeof input.name === 'string' ? stripHeaderControls(input.name) : '';
  const rawEmail =
    typeof input.email === 'string' ? stripHeaderControls(input.email) : '';
  const rawSubject =
    typeof input.subject === 'string' ? stripHeaderControls(input.subject) : '';
  const rawMessage =
    typeof input.message === 'string'
      ? input.message.replace(/\0/g, '').trim()
      : '';

  const errors: ContactValidationResult['errors'] = {};

  if (rawName.length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  } else if (rawName.length > 100) {
    errors.name = 'Name must be 100 characters or fewer.';
  }

  if (!EMAIL_RE.test(rawEmail) || rawEmail.length > 180) {
    errors.email = 'Please enter a valid email address.';
  }

  if (rawSubject.length > 140) {
    errors.subject = 'Subject must be 140 characters or fewer.';
  }

  if (rawMessage.length < 10) {
    errors.message = 'Please include a short message (at least 10 characters).';
  } else if (rawMessage.length > 4000) {
    errors.message = 'Message must be 4,000 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const subject = rawSubject || `Portfolio Inquiry from ${rawName}`;

  return {
    valid: true,
    errors: {},
    data: {
      name: rawName,
      email: rawEmail,
      subject,
      message: rawMessage,
    },
  };
}

export function buildResendEmailBody(options: {
  from: string;
  to: string;
  payload: SanitizedContactPayload;
}) {
  const { from, to, payload } = options;
  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safeSubject = escapeHtml(payload.subject);
  const safeMessageHtml = escapeHtml(payload.message).replace(/\r?\n/g, '<br />');

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#F7F5EF;color:#1A211C;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;background:#FCFAF5;border:1px solid rgba(111,133,92,0.4);border-radius:14px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid rgba(156,175,136,0.35);background:#EDF1E8;">
        <p style="margin:0;font-size:11px;letter-spacing:0.14em;color:#4E6140;text-transform:uppercase;font-weight:600;">Portfolio Contact Inquiry</p>
        <h1 style="margin:8px 0 0;font-size:22px;color:#1A211C;font-weight:700;">${safeSubject}</h1>
      </div>
      <div style="padding:24px;line-height:1.6;font-size:15px;color:#2E3830;">
        <p style="margin:0 0 16px;">${safeMessageHtml}</p>
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid rgba(156,175,136,0.35);font-size:13px;color:#525D54;">
          <p style="margin:0 0 4px;"><strong style="color:#1A211C;">From:</strong> ${safeName}</p>
          <p style="margin:0;"><strong style="color:#1A211C;">Reply-To:</strong> <a href="mailto:${safeEmail}" style="color:#4E6140;text-decoration:none;">${safeEmail}</a></p>
        </div>
      </div>
    </div>
  </body>
</html>`;

  const text = [
    `Portfolio Inquiry: ${payload.subject}`,
    `From: ${payload.name}`,
    `Email: ${payload.email}`,
    '',
    payload.message,
  ].join('\n');

  return {
    from,
    to: [to],
    reply_to: payload.email,
    subject: `[Portfolio] ${payload.subject}`,
    html,
    text,
  };
}

export interface RateLimitEntry {
  timestamps: number[];
}

export function createSlidingWindowRateLimiter(options: {
  maxRequests: number;
  windowMs: number;
}) {
  const { maxRequests, windowMs } = options;
  const buckets = new Map<string, RateLimitEntry>();

  return {
    allow(key: string, now: number = Date.now()): {
      allowed: boolean;
      retryAfterSec: number;
    } {
      const cutoff = now - windowMs;
      const existing = buckets.get(key);
      const recent = existing
        ? existing.timestamps.filter((t) => t > cutoff)
        : [];

      if (recent.length >= maxRequests) {
        const oldest = recent[0];
        const retryAfterSec = Math.max(
          1,
          Math.ceil((oldest + windowMs - now) / 1000)
        );
        buckets.set(key, { timestamps: recent });
        return { allowed: false, retryAfterSec };
      }

      recent.push(now);
      buckets.set(key, { timestamps: recent });

      // Periodic housekeeping so memory stays bounded
      if (buckets.size > 500) {
        for (const [k, v] of buckets) {
          if (v.timestamps.every((t) => t <= cutoff)) {
            buckets.delete(k);
          }
        }
      }

      return { allowed: true, retryAfterSec: 0 };
    },
  };
}
