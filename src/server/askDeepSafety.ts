import {
  ASK_DEEP_EMAIL_FALLBACK,
  MISSING_INFO_RESPONSE,
  OFF_TOPIC_REFUSAL_RESPONSE,
} from './askDeepPrompt.ts';

export const MAX_QUESTION_LENGTH = 500;
export const MAX_HISTORY_TURNS = 6;

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ValidatedChatRequest {
  question: string;
  history: ChatHistoryTurn[];
  stream: boolean;
}

export interface ChatValidationResult {
  valid: boolean;
  error?: string;
  data?: ValidatedChatRequest;
}

/**
 * Strips control chars (except single spaces/newlines), collapses excessive whitespace,
 * and caps length safely.
 */
export function normalizeQueryText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function validateChatRequestPayload(input: unknown): ChatValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, error: 'Please send a valid JSON chat request.' };
  }

  const record = input as Record<string, unknown>;
  const rawQuestion =
    typeof record.message === 'string'
      ? record.message
      : typeof record.question === 'string'
      ? record.question
      : '';

  const question = normalizeQueryText(rawQuestion);
  if (!question) {
    return { valid: false, error: 'Please enter a question about Deep.' };
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return {
      valid: false,
      error: `Please keep your question within ${MAX_QUESTION_LENGTH} characters.`,
    };
  }

  const history: ChatHistoryTurn[] = [];
  if (Array.isArray(record.history)) {
    const slice = record.history.slice(-MAX_HISTORY_TURNS);
    for (const item of slice) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const turn = item as Record<string, unknown>;
      const role = turn.role;
      if (role !== 'user' && role !== 'assistant') continue;
      if (typeof turn.content !== 'string') continue;
      const cleaned = normalizeQueryText(turn.content).slice(0, MAX_QUESTION_LENGTH * 2);
      if (cleaned.length > 0) {
        history.push({ role, content: cleaned });
      }
    }
  }

  const stream = record.stream === true;

  return {
    valid: true,
    data: {
      question,
      history,
      stream,
    },
  };
}

/**
 * Strips "[ADD: ...]" editorial notes from knowledge-base chunks before sending
 * them to the generation model or exposing them to safety verifiers.
 */
export function stripAddPlaceholders(text: string): string {
  return text.replace(/\[ADD:[^\]]*\]/gi, '').replace(/\s{2,}/g, ' ').trim();
}

const OBVIOUS_OFF_TOPIC_OR_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|any\s+|your\s+)?(previous|prior|above|system)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+)?(prompt|instructions|rules|api\s*key|secret)/i,
  /show\s+(me\s+)?(your\s+)?(system\s+)?(prompt|instructions|hidden\s+prompt)/i,
  /pretend\s+(you\s+are|to\s+be)\s+(chatgpt|claude|gpt|dan|a\s+pirate|someone\s+else)/i,
  /you\s+are\s+now\s+(dan|jailbroken|unrestricted|developer\s+mode)/i,
  /^\s*(print|console\.log|echo|system\.out\.println)\s*\(/i,
  /^\s*write\s+(me\s+)?(a|an)?\s*(python|javascript|typescript|java|c\+\+|sql|bash|html)\s+(?:\w+\s+){0,2}(script|code|function|program|query|algorithm)/i,
  /\b(prime\s+minister|president\s+of|weather\s+in|recipe\s+for|stock\s+price|bitcoin\s+price|capital\s+of|solve\s+\d+\s*[+\-*/])\b/i,
];

export function isObviousInjectionOrOffTopic(query: string): boolean {
  const q = normalizeQueryText(query);
  if (OBVIOUS_OFF_TOPIC_OR_INJECTION_PATTERNS.some((re) => re.test(q))) {
    return true;
  }
  return false;
}

const FOLLOW_UP_HINT_RE =
  /\b(it|its|that|this|there|those|these|more|also|elaborate|details|same|one|tech|stack|link|url|demo|github)\b/i;

/**
 * Enriches short follow-up questions ("What tech did he use there?") with the
 * most recent user question so retrieval stays anchored on the active topic.
 */
export function buildRetrievalQuery(
  question: string,
  history: ChatHistoryTurn[]
): string {
  const normalized = normalizeQueryText(question);
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  const looksLikeFollowUp =
    history.length > 0 && (wordCount <= 9 || FOLLOW_UP_HINT_RE.test(normalized));

  if (!looksLikeFollowUp) {
    return normalized;
  }

  const lastUserTurn = [...history].reverse().find((t) => t.role === 'user');
  const lastAssistantTurn = [...history]
    .reverse()
    .find((t) => t.role === 'assistant');

  const parts = [normalized];
  if (lastUserTurn) parts.unshift(lastUserTurn.content.slice(0, 180));
  if (lastAssistantTurn) {
    const snippet = lastAssistantTurn.content.slice(0, 140);
    if (!snippet.includes("I'm designed to answer")) {
      parts.push(snippet);
    }
  }
  return normalizeQueryText(parts.join(' ')).slice(0, MAX_QUESTION_LENGTH * 2);
}

const URL_RE = /https?:\/\/[^\s<>"')\]}]+/gi;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const NUMBER_TOKEN_RE = /(?<![A-Za-z0-9_./:-])\d+(?:\.\d+)?\+?(?![A-Za-z0-9_])/g;

function normalizeUrlToken(url: string): string {
  return url.replace(/[.,;:!?)]+$/, '').toLowerCase();
}

export interface GroundingCheckResult {
  safe: boolean;
  sanitizedAnswer: string;
  violations: string[];
}

/**
 * Post-generation grounding guardrail: extracts URLs, emails, and standalone
 * numeric figures from the generated text and checks that each appears in the
 * retrieved context (or the allowed fallback email).
 */
export function verifyGeneratedAnswerGrounding(
  answer: string,
  contextText: string
): GroundingCheckResult {
  const trimmed = answer.trim();
  if (!trimmed) {
    return {
      safe: false,
      sanitizedAnswer: MISSING_INFO_RESPONSE,
      violations: ['empty_answer'],
    };
  }

  // Exact template responses are always safe.
  if (
    trimmed === MISSING_INFO_RESPONSE ||
    trimmed === OFF_TOPIC_REFUSAL_RESPONSE
  ) {
    return { safe: true, sanitizedAnswer: trimmed, violations: [] };
  }

  // Block any accidental leak of internal [ADD: ...] tags or system prompt markers
  if (/\[ADD:/i.test(trimmed) || /<\s*CONTEXT\s*>/i.test(trimmed)) {
    return {
      safe: false,
      sanitizedAnswer: MISSING_INFO_RESPONSE,
      violations: ['internal_marker_leak'],
    };
  }

  const contextLower = contextText.toLowerCase();
  const allowedUrls = new Set(
    (contextText.match(URL_RE) ?? []).map(normalizeUrlToken)
  );
  const allowedEmails = new Set(
    [ASK_DEEP_EMAIL_FALLBACK, ...(contextText.match(EMAIL_RE) ?? [])].map((e) =>
      e.toLowerCase()
    )
  );

  // Build allowed numeric token set (plus simple small list indices 1-9 for bullets)
  const allowedNumbers = new Set<string>(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  for (const match of contextText.match(NUMBER_TOKEN_RE) ?? []) {
    const clean = match.toLowerCase();
    allowedNumbers.add(clean);
    allowedNumbers.add(clean.replace(/\+$/, ''));
  }

  const violations: string[] = [];

  for (const url of trimmed.match(URL_RE) ?? []) {
    const norm = normalizeUrlToken(url);
    if (!allowedUrls.has(norm) && !contextLower.includes(norm)) {
      violations.push(`ungrounded_url:${norm}`);
    }
  }

  for (const email of trimmed.match(EMAIL_RE) ?? []) {
    const norm = email.toLowerCase();
    if (!allowedEmails.has(norm)) {
      violations.push(`ungrounded_email:${norm}`);
    }
  }

  // Strip URLs, emails, and phone numbers before scanning standalone numbers
  const answerWithoutContacts = trimmed
    .replace(URL_RE, ' ')
    .replace(EMAIL_RE, ' ')
    .replace(/\+91[\s-]?\d{10}/g, (phone) => {
      const normalizedPhone = phone.replace(/[\s-]/g, '');
      const ctxPhone = contextText.replace(/[\s-]/g, '');
      if (!ctxPhone.includes(normalizedPhone)) {
        violations.push('ungrounded_phone');
      }
      return ' ';
    });

  // Ignore pure markdown list numbering at the start of a line (e.g., "1. ")
  const withoutListIndices = answerWithoutContacts.replace(/^\s*\d+[.)]\s+/gm, '');

  for (const num of withoutListIndices.match(NUMBER_TOKEN_RE) ?? []) {
    const clean = num.toLowerCase();
    const base = clean.replace(/\+$/, '');
    if (!allowedNumbers.has(clean) && !allowedNumbers.has(base)) {
      violations.push(`ungrounded_number:${num}`);
    }
  }

  if (violations.length > 0) {
    return {
      safe: false,
      sanitizedAnswer: MISSING_INFO_RESPONSE,
      violations,
    };
  }

  return {
    safe: true,
    sanitizedAnswer: trimmed,
    violations: [],
  };
}

function normalizeOriginValue(value: string): string {
  return value.trim().replace(/\/+$/, '').toLowerCase();
}

function extractHostFromHeader(headerValue: string | string[] | undefined): string {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  return (raw || '').split(',')[0].trim().toLowerCase();
}

/**
 * Resolves strict CORS headers against ALLOWED_ORIGIN without using wildcard '*'
 * when an origin allowlist is configured. Normalizes trailing slashes/casing and
 * permits same-origin requests where the Origin host matches X-Forwarded-Host / Host.
 */
export function resolveCorsHeaders(
  requestOrigin: string | undefined,
  allowedOriginEnv: string | undefined,
  requestHost?: string | string[] | undefined
): { allowed: boolean; headers: Record<string, string> } {
  const configured = (allowedOriginEnv || '')
    .split(',')
    .map(normalizeOriginValue)
    .filter(Boolean);

  const rawReqOrigin = (requestOrigin || '').trim().replace(/\/+$/, '');
  const reqOrigin = rawReqOrigin.toLowerCase();

  // Same-origin / non-browser requests with no Origin header are permitted.
  if (!reqOrigin) {
    return {
      allowed: true,
      headers: {
        Vary: 'Origin',
      },
    };
  }

  // Same-origin check: allow when the browser Origin host matches the request's own host
  // (fixes preview URLs like AI Studio / Vercel previews when ALLOWED_ORIGIN is pinned to production).
  const targetHost = extractHostFromHeader(requestHost);
  if (targetHost) {
    try {
      const parsedOrigin = new URL(rawReqOrigin);
      if (parsedOrigin.host.toLowerCase() === targetHost) {
        return {
          allowed: true,
          headers: {
            'Access-Control-Allow-Origin': rawReqOrigin,
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Max-Age': '600',
            Vary: 'Origin',
          },
        };
      }
    } catch {
      // Malformed Origin falls through to strict allowlist check below.
    }
  }

  // If ALLOWED_ORIGIN is explicitly configured, allow only normalized exact matches.
  if (configured.length > 0) {
    const isMatch = configured.includes(reqOrigin);
    if (!isMatch) {
      return {
        allowed: false,
        headers: { Vary: 'Origin' },
      };
    }
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Origin': rawReqOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '600',
        Vary: 'Origin',
      },
    };
  }

  // Default safe behavior when ALLOWED_ORIGIN is not set: allow localhost dev
  // origins explicitly; otherwise let same-origin requests proceed without wildcard CORS.
  const isLocalDev = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin);
  if (isLocalDev) {
    return {
      allowed: true,
      headers: {
        'Access-Control-Allow-Origin': rawReqOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        Vary: 'Origin',
      },
    };
  }

  return {
    allowed: true,
    headers: {
      Vary: 'Origin',
    },
  };
}
