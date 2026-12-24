import { GoogleGenAI } from '@google/genai';
import {
  ASK_DEEP_SYSTEM_PROMPT,
  MISSING_INFO_RESPONSE,
  OFF_TOPIC_REFUSAL_RESPONSE,
} from './askDeepPrompt.ts';
import {
  DEFAULT_TOP_K,
  GeminiEmbeddingRetriever,
  HybridBM25Retriever,
  formatRetrievedContext,
  formatSourceLabels,
  loadKnowledgeBase,
  type Retriever,
} from './askDeepRetriever.ts';
import {
  buildRetrievalQuery,
  isObviousInjectionOrOffTopic,
  verifyGeneratedAnswerGrounding,
  type ValidatedChatRequest,
} from './askDeepSafety.ts';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODELS = [
  'llama-3.1-8b-instant',
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-20b',
  'openai/gpt-oss-120b',
] as const;
const DEFAULT_GEMINI_MODEL = 'gemini-helium';
const REQUEST_TIMEOUT_MS = 15000;

let cachedAiClient: GoogleGenAI | null = null;
let cachedGeminiApiKey = '';
let cachedGeminiRetriever: Retriever | null = null;
let cachedBm25Retriever: HybridBM25Retriever | null = null;

export interface AskDeepResult {
  ok: true;
  answer: string;
  sources: string[];
  grounded: boolean;
  refused: boolean;
  retrievalMethod: 'embedding' | 'hybrid-bm25' | 'guardrail';
}

export interface AskDeepError {
  ok: false;
  statusCode: number;
  code: 'AI_NOT_CONFIGURED' | 'UPSTREAM_ERROR';
  error: string;
}

export type AskDeepOutcome = AskDeepResult | AskDeepError;

function normalizeSecret(rawValue: string | undefined): string {
  const raw = (rawValue || '').trim();
  if (
    !raw ||
    raw === 'MY_GEMINI_API_KEY' ||
    raw.startsWith('REPLACE_') ||
    raw.startsWith('your_')
  ) {
    return '';
  }
  return raw;
}

function stripWrappingQuotes(value: string): string {
  return value.trim().replace(/^["']+|["']+$/g, '').trim();
}

function getGroqApiKey(): string {
  return normalizeSecret(stripWrappingQuotes(process.env.GROQ_API_KEY || ''));
}

/**
 * Returns an ordered, deduplicated list of Groq production model candidates.
 * Strips accidental quotes and skips non-Groq model names (e.g. `gemini-*`).
 */
export function buildGroqModelCandidates(rawModelEnv?: string): string[] {
  const cleaned = stripWrappingQuotes(rawModelEnv || '');
  const list: string[] = [];
  if (cleaned && !/^gemini/i.test(cleaned)) {
    list.push(cleaned);
  }
  for (const fallback of DEFAULT_GROQ_MODELS) {
    if (!list.includes(fallback)) {
      list.push(fallback);
    }
  }
  return list;
}

async function readSafeGroqError(response: Response): Promise<{ code: string; message: string }> {
  try {
    const body = (await response.json()) as {
      error?: { code?: string; type?: string; message?: string };
    };
    const code = String(body.error?.code || body.error?.type || `HTTP_${response.status}`);
    const message = String(body.error?.message || '').slice(0, 180);
    return { code, message };
  } catch {
    return { code: `HTTP_${response.status}`, message: '' };
  }
}

function getGeminiApiKey(): string {
  return normalizeSecret(process.env.GEMINI_API_KEY);
}

function getGeminiModel(): string {
  return (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
}

function getBm25Retriever(): HybridBM25Retriever {
  if (!cachedBm25Retriever) {
    cachedBm25Retriever = new HybridBM25Retriever(loadKnowledgeBase());
  }
  return cachedBm25Retriever;
}

function getGeminiClient(): GoogleGenAI | null {
  const key = getGeminiApiKey();
  if (!key) return null;
  if (!cachedAiClient || cachedGeminiApiKey !== key) {
    cachedAiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedGeminiApiKey = key;
    cachedGeminiRetriever = null;
  }
  return cachedAiClient;
}

function getGeminiRetriever(ai: GoogleGenAI): Retriever {
  if (!cachedGeminiRetriever) {
    cachedGeminiRetriever = new GeminiEmbeddingRetriever({
      ai,
      chunks: loadKnowledgeBase(),
    });
  }
  return cachedGeminiRetriever;
}

function buildInteractionPrompt(
  req: ValidatedChatRequest,
  contextBlock: string
): string {
  const historyLines = req.history
    .map((t) => `${t.role === 'user' ? 'Visitor' : 'Assistant'}: ${t.content}`)
    .join('\n');

  const sections = ['<CONTEXT>', contextBlock, '</CONTEXT>'];
  if (historyLines) {
    sections.push('', '<RECENT_CONVERSATION>', historyLines, '</RECENT_CONVERSATION>');
  }
  sections.push(
    '',
    '<VISITOR_QUESTION>',
    req.question,
    '</VISITOR_QUESTION>',
    '',
    'Answer the visitor question using ONLY <CONTEXT> and following your instructions strictly.'
  );
  return sections.join('\n');
}

function buildGroqMessages(req: ValidatedChatRequest, contextBlock: string) {
  return [
    { role: 'system', content: ASK_DEEP_SYSTEM_PROMPT },
    { role: 'user', content: buildInteractionPrompt(req, contextBlock) },
  ];
}

/**
 * Extracts incremental text from a single SSE `data:` line returned by Groq's
 * OpenAI-compatible chat completions stream.
 */
export function parseGroqSseLine(line: string): { done: boolean; delta: string } {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) {
    return { done: false, delta: '' };
  }
  const payload = trimmed.slice(5).trim();
  if (!payload || payload === '[DONE]') {
    return { done: payload === '[DONE]', delta: '' };
  }
  try {
    const parsed = JSON.parse(payload) as {
      choices?: Array<{ delta?: { content?: string } }>;
    };
    const delta = parsed.choices?.[0]?.delta?.content;
    return { done: false, delta: typeof delta === 'string' ? delta : '' };
  } catch {
    return { done: false, delta: '' };
  }
}

async function generateWithGroq(
  apiKey: string,
  req: ValidatedChatRequest,
  contextText: string
): Promise<string> {
  const candidates = buildGroqModelCandidates(process.env.GROQ_MODEL);
  let lastError = 'GROQ_HTTP_404';

  for (const model of candidates) {
    const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: buildGroqMessages(req, contextText),
        temperature: 0.1,
        max_completion_tokens: 450,
        stream: false,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.ok) {
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content ?? '';
    }

    const errInfo = await readSafeGroqError(response);
    lastError = `GROQ_HTTP_${response.status} (model=${model}, code=${errInfo.code})`;
    if (response.status === 404 || errInfo.code === 'model_not_found' || errInfo.code === 'model_decommissioned') {
      console.warn(`[ask-deep] Model unavailable, trying fallback: ${lastError}`);
      continue;
    }
    throw new Error(`${lastError}${errInfo.message ? ` ${errInfo.message}` : ''}`);
  }

  throw new Error(lastError);
}

async function streamWithGroq(
  apiKey: string,
  req: ValidatedChatRequest,
  contextText: string,
  onDelta: (text: string) => void
): Promise<string> {
  const candidates = buildGroqModelCandidates(process.env.GROQ_MODEL);
  let lastError = 'GROQ_HTTP_404';

  for (const model of candidates) {
    const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: buildGroqMessages(req, contextText),
        temperature: 0.1,
        max_completion_tokens: 450,
        stream: true,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok || !response.body) {
      const errInfo = await readSafeGroqError(response);
      lastError = `GROQ_HTTP_${response.status} (model=${model}, code=${errInfo.code})`;
      if (response.status === 404 || errInfo.code === 'model_not_found' || errInfo.code === 'model_decommissioned') {
        console.warn(`[ask-deep] Stream model unavailable, trying fallback: ${lastError}`);
        continue;
      }
      throw new Error(`${lastError}${errInfo.message ? ` ${errInfo.message}` : ''}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let fullText = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let newlineIndex = buffer.indexOf('\n');
      while (newlineIndex !== -1) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        const parsed = parseGroqSseLine(line);
        if (parsed.delta) {
          fullText += parsed.delta;
          onDelta(parsed.delta);
        }
        if (parsed.done) {
          return fullText;
        }
        newlineIndex = buffer.indexOf('\n');
      }
    }

    if (buffer.trim()) {
      const parsed = parseGroqSseLine(buffer);
      if (parsed.delta) {
        fullText += parsed.delta;
        onDelta(parsed.delta);
      }
    }

    return fullText;
  }

  throw new Error(lastError);
}

const MISSING_KEY_MESSAGE =
  'Ask Deep is waiting for the GROQ_API_KEY (or GEMINI_API_KEY) environment variable to be configured on the server. You can reach Deep directly at deepbutani18@gmail.com in the meantime.';

const UPSTREAM_ERROR_MESSAGE =
  'Ask Deep could not reach the AI service right now. Please try again in a moment or contact Deep directly at deepbutani18@gmail.com.';

export async function runAskDeep(req: ValidatedChatRequest): Promise<AskDeepOutcome> {
  // Fast deterministic defense for clear prompt injections and off-topic commands
  if (isObviousInjectionOrOffTopic(req.question)) {
    return {
      ok: true,
      answer: OFF_TOPIC_REFUSAL_RESPONSE,
      sources: [],
      grounded: true,
      refused: true,
      retrievalMethod: 'guardrail',
    };
  }

  const groqKey = getGroqApiKey();
  const ai = groqKey ? null : getGeminiClient();

  if (!groqKey && !ai) {
    return {
      ok: false,
      statusCode: 503,
      code: 'AI_NOT_CONFIGURED',
      error: MISSING_KEY_MESSAGE,
    };
  }

  const retrievalQuery = buildRetrievalQuery(req.question, req.history);
  // Use instant local BM25 retrieval with Groq (zero embedding round-trip latency)
  const retriever: Retriever = groqKey ? getBm25Retriever() : getGeminiRetriever(ai!);
  const retrieval = await retriever.retrieve(retrievalQuery, DEFAULT_TOP_K);

  // Threshold gate: skip generation entirely if nothing in the KB matches well enough
  if (retrieval.chunks.length === 0 || retrieval.bestScore < retrieval.threshold) {
    return {
      ok: true,
      answer: OFF_TOPIC_REFUSAL_RESPONSE,
      sources: [],
      grounded: true,
      refused: true,
      retrievalMethod: retrieval.method,
    };
  }

  // Filter returned chunks so only reasonably relevant context is injected
  const relevantChunks = retrieval.chunks.filter(
    (c, idx) => idx === 0 || c.score >= retrieval.threshold * 0.85
  );
  const contextText = formatRetrievedContext(relevantChunks);
  const sources = formatSourceLabels(relevantChunks);

  try {
    let rawAnswer = '';
    if (groqKey) {
      rawAnswer = await generateWithGroq(groqKey, req, contextText);
    } else if (ai) {
      const interaction = await ai.interactions.create({
        model: getGeminiModel(),
        system_instruction: ASK_DEEP_SYSTEM_PROMPT,
        input: buildInteractionPrompt(req, contextText),
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
      });
      rawAnswer = interaction.output_text ?? '';
    }

    const check = verifyGeneratedAnswerGrounding(rawAnswer, contextText);
    const isRefusal =
      check.sanitizedAnswer === OFF_TOPIC_REFUSAL_RESPONSE ||
      check.sanitizedAnswer === MISSING_INFO_RESPONSE;

    return {
      ok: true,
      answer: check.sanitizedAnswer,
      sources: isRefusal ? [] : sources,
      grounded: check.safe,
      refused: isRefusal,
      retrievalMethod: retrieval.method,
    };
  } catch (err) {
    console.error('[ask-deep] Generation error:', err instanceof Error ? err.message : 'unknown');
    return {
      ok: false,
      statusCode: 502,
      code: 'UPSTREAM_ERROR',
      error: UPSTREAM_ERROR_MESSAGE,
    };
  }
}

export interface AskDeepStreamCallbacks {
  onDelta: (text: string) => void;
  onFinal: (payload: {
    answer: string;
    sources: string[];
    refused: boolean;
    grounded: boolean;
  }) => void;
  onError: (statusCode: number, code: string, message: string) => void;
}

/**
 * Streaming variant that streams deltas over SSE while running the exact same
 * post-generation grounding check at the end of the turn. If the safety check
 * catches an ungrounded URL, email, or figure, `onFinal` delivers the clean
 * verified replacement answer so the client swaps to the safe text.
 */
export async function runAskDeepStream(
  req: ValidatedChatRequest,
  callbacks: AskDeepStreamCallbacks
): Promise<void> {
  if (isObviousInjectionOrOffTopic(req.question)) {
    callbacks.onFinal({
      answer: OFF_TOPIC_REFUSAL_RESPONSE,
      sources: [],
      refused: true,
      grounded: true,
    });
    return;
  }

  const groqKey = getGroqApiKey();
  const ai = groqKey ? null : getGeminiClient();

  if (!groqKey && !ai) {
    callbacks.onError(503, 'AI_NOT_CONFIGURED', MISSING_KEY_MESSAGE);
    return;
  }

  const retrievalQuery = buildRetrievalQuery(req.question, req.history);
  const retriever: Retriever = groqKey ? getBm25Retriever() : getGeminiRetriever(ai!);
  const retrieval = await retriever.retrieve(retrievalQuery, DEFAULT_TOP_K);

  if (retrieval.chunks.length === 0 || retrieval.bestScore < retrieval.threshold) {
    callbacks.onFinal({
      answer: OFF_TOPIC_REFUSAL_RESPONSE,
      sources: [],
      refused: true,
      grounded: true,
    });
    return;
  }

  const relevantChunks = retrieval.chunks.filter(
    (c, idx) => idx === 0 || c.score >= retrieval.threshold * 0.85
  );
  const contextText = formatRetrievedContext(relevantChunks);
  const sources = formatSourceLabels(relevantChunks);

  try {
    let fullText = '';
    if (groqKey) {
      fullText = await streamWithGroq(groqKey, req, contextText, callbacks.onDelta);
    } else if (ai) {
      const stream = await ai.interactions.create({
        model: getGeminiModel(),
        system_instruction: ASK_DEEP_SYSTEM_PROMPT,
        input: buildInteractionPrompt(req, contextText),
        store: false,
        stream: true,
        generation_config: {
          thinking_level: 'low',
        },
      });

      for await (const event of stream) {
        if (
          event.event_type === 'step.delta' &&
          event.delta.type === 'text' &&
          event.delta.text
        ) {
          fullText += event.delta.text;
          callbacks.onDelta(event.delta.text);
        }
      }
    }

    const check = verifyGeneratedAnswerGrounding(fullText, contextText);
    const isRefusal =
      check.sanitizedAnswer === OFF_TOPIC_REFUSAL_RESPONSE ||
      check.sanitizedAnswer === MISSING_INFO_RESPONSE;

    callbacks.onFinal({
      answer: check.sanitizedAnswer,
      sources: isRefusal ? [] : sources,
      refused: isRefusal,
      grounded: check.safe,
    });
  } catch (err) {
    console.error('[ask-deep] Stream error:', err instanceof Error ? err.message : 'unknown');
    callbacks.onError(502, 'UPSTREAM_ERROR', UPSTREAM_ERROR_MESSAGE);
  }
}

export function isAiProviderConfigured(): boolean {
  return Boolean(getGroqApiKey() || getGeminiApiKey());
}
