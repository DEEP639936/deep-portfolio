import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Icon, IconBadge } from './icons/LuxuryIcons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { copyTextSafely } from '../utils/clipboard';

export const GREETING_MESSAGE =
  "Hello, I'm Deep's AI assistant. Ask me about his background, projects, skills, or experience.";

export const DISCLOSURE_TEXT =
  "AI assistant. Answers are based only on Deep's verified portfolio information.";

export const MAX_CHAT_CHARS = 500;

export const SUGGESTED_QUESTIONS: string[] = [
  'What projects has Deep built?',
  'What are his core skills?',
  'Tell me about AttendX AI',
  'Is he open to opportunities?',
  'What certifications does he hold?',
  'How can I contact him?',
];

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: string[];
  errorCode?: string;
  isError?: boolean;
  isStreaming?: boolean;
}

function makeId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Renders plain text with safe inline bold (**text**) and verified http(s)/mailto
 * links using React elements only (no raw HTML injection).
 */
function renderInlineSafe(line: string, keyPrefix: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRe =
    /(\*\*[^*]+\*\*|https?:\/\/[^\s<>)"'\]}]+|[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRe.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(line.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (/^https?:\/\//i.test(raw)) {
      const cleanUrl = raw.replace(/[.,;:!?)]+$/, '');
      const trailing = raw.slice(cleanUrl.length);
      nodes.push(
        <a
          key={`${keyPrefix}-u-${idx}`}
          href={cleanUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 decoration-[#6F855C] hover:text-[#4E6140] break-all"
        >
          {cleanUrl}
        </a>
      );
      if (trailing) nodes.push(trailing);
    } else if (raw.includes('@')) {
      nodes.push(
        <a
          key={`${keyPrefix}-e-${idx}`}
          href={`mailto:${raw}`}
          className="underline underline-offset-2 decoration-[#6F855C] hover:text-[#4E6140] break-all"
        >
          {raw}
        </a>
      );
    } else {
      nodes.push(raw);
    }
    lastIndex = tokenRe.lastIndex;
    idx += 1;
  }

  if (lastIndex < line.length) {
    nodes.push(line.slice(lastIndex));
  }
  return nodes;
}

function renderFormattedMessage(content: string): React.ReactNode {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyIdx: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyIdx}`} className="mt-2 mb-1 flex flex-col gap-1.5 pl-4 list-disc">
        {listItems.map((item, i) => (
          <li key={`li-${keyIdx}-${i}`} className="leading-relaxed">
            {renderInlineSafe(item, `li-${keyIdx}-${i}`)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    const bulletMatch = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      return;
    }

    flushList(idx);
    if (trimmed.length === 0) {
      return;
    }
    blocks.push(
      <p key={`p-${idx}`} className={blocks.length > 0 ? 'mt-2 leading-relaxed' : 'leading-relaxed'}>
        {renderInlineSafe(trimmed, `p-${idx}`)}
      </p>
    );
  });

  flushList(lines.length);
  return blocks;
}

export const AskDeepChat: React.FC = () => {
  const reducedMotion = useReducedMotion();
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'greeting',
      role: 'assistant',
      content: GREETING_MESSAGE,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const hasUserMessage = messages.some((m) => m.role === 'user');
  const charCount = input.length;
  const isOverLimit = charCount > MAX_CHAT_CHARS;

  // Keep conversation anchored smoothly to the newest message inside the card
  useEffect(() => {
    const node = scrollContainerRef.current;
    if (!node) return;
    if (isLoading) {
      node.scrollTop = node.scrollHeight;
    }
  }, [messages, isLoading]);

  // Cancel any in-flight stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const resizeTextarea = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  };

  const handleCopyMessage = async (id: string, text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    }
  };

  const handleClearChat = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
    setValidationError(null);
    setInput('');
    setMessages([
      {
        id: 'greeting',
        role: 'assistant',
        content: GREETING_MESSAGE,
      },
    ]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.focus();
    }
  };

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (isLoading) return;
    if (!trimmed) {
      setValidationError('Please enter a question about Deep.');
      return;
    }
    if (trimmed.length > MAX_CHAT_CHARS) {
      setValidationError(`Please keep your question within ${MAX_CHAT_CHARS} characters.`);
      return;
    }

    setValidationError(null);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const historyPayload = messages
      .filter((m) => m.id !== 'greeting' && !m.isError && !m.isStreaming && m.content.trim().length > 0)
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg: ChatMessage = {
      id: makeId(),
      role: 'user',
      content: trimmed,
    };
    const assistantMsgId = makeId();

    setMessages((prev) => [
      ...prev,
      userMsg,
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        isStreaming: true,
      },
    ]);
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          stream: true,
        }),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (!response.ok) {
        let errorMessage =
          response.status === 429
            ? "You've sent quite a few questions in a short time. Please wait a moment and try again."
            : 'Unable to reach Ask Deep right now. You can email Deep directly at ' +
              PORTFOLIO_PROFILE.email +
              '.';
        let errorCode = response.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR';
        try {
          const data = (await response.json()) as { error?: string; code?: string };
          if (data.error) errorMessage = data.error;
          if (data.code) errorCode = data.code;
        } catch {
          // Use fallback message
        }

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: errorMessage,
                  isError: true,
                  errorCode,
                  isStreaming: false,
                }
              : m
          )
        );
        return;
      }

      if (contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        let finalized = false;

        const processFrame = (frame: string) => {
          const lines = frame.split('\n');
          let eventName = 'message';
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;

          let payload: Record<string, unknown> = {};
          try {
            payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
          } catch {
            return;
          }

          if (eventName === 'delta' && typeof payload.text === 'string') {
            accumulated += payload.text;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, content: accumulated, isStreaming: true }
                  : m
              )
            );
          } else if (eventName === 'done') {
            finalized = true;
            const finalAnswer =
              typeof payload.answer === 'string' && payload.answer.length > 0
                ? payload.answer
                : accumulated;
            const sources = Array.isArray(payload.sources)
              ? payload.sources.filter((s): s is string => typeof s === 'string')
              : [];
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: finalAnswer,
                      sources,
                      isStreaming: false,
                    }
                  : m
              )
            );
          } else if (eventName === 'error') {
            finalized = true;
            const errMsg =
              typeof payload.error === 'string'
                ? payload.error
                : `Unable to generate a response right now. Please contact ${PORTFOLIO_PROFILE.email}.`;
            const errCode = typeof payload.code === 'string' ? payload.code : 'UPSTREAM_ERROR';
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      content: errMsg,
                      isError: true,
                      errorCode: errCode,
                      isStreaming: false,
                    }
                  : m
              )
            );
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            if (frame.trim()) processFrame(frame);
          }
        }
        if (buffer.trim()) {
          processFrame(buffer);
        }

        if (!finalized) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content:
                      accumulated ||
                      `No response was returned. You can reach Deep directly at ${PORTFOLIO_PROFILE.email}.`,
                    isError: !accumulated,
                    isStreaming: false,
                  }
                : m
            )
          );
        }
      } else {
        const data = (await response.json()) as {
          ok?: boolean;
          answer?: string;
          sources?: string[];
          error?: string;
          code?: string;
        };
        if (data.ok && typeof data.answer === 'string') {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: data.answer || '',
                    sources: Array.isArray(data.sources) ? data.sources : [],
                    isStreaming: false,
                  }
                : m
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content:
                      data.error ||
                      `Ask Deep is temporarily unavailable. Please email ${PORTFOLIO_PROFILE.email}.`,
                    isError: true,
                    errorCode: data.code,
                    isStreaming: false,
                  }
                : m
            )
          );
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: `Network issue reaching Ask Deep. Please try again or email ${PORTFOLIO_PROFILE.email}.`,
                isError: true,
                errorCode: 'NETWORK_ERROR',
                isStreaming: false,
              }
            : m
        )
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(input);
    }
  };

  return (
    <div className="observatory-panel-gold rounded-2xl flex flex-col overflow-hidden min-h-[460px] sm:min-h-[540px] max-h-[720px]">
      {/* Header Bar */}
      <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#9CAF88]/30 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <IconBadge size="sm" variant="glass" className="shrink-0">
            <Icon name="message" size={16} tone="sage" glow />
          </IconBadge>
          <div className="min-w-0">
            <p className="font-display text-lg sm:text-xl font-semibold leading-tight text-[#1A211C] truncate">
              Deep&apos;s AI Assistant
            </p>
            <p className="text-[10.5px] font-mono-label tracking-[0.08em] text-[#525D54] truncate">
              Verified Portfolio Guide
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearChat}
          disabled={!hasUserMessage && !isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-[#9CAF88]/45 bg-[#F7F5EF] text-[11px] font-mono-label text-[#525D54] hover:border-[#4E6140] hover:text-[#1A211C] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          aria-label="Clear chat conversation"
        >
          <Icon name="rotate" size={13} tone="sage" />
          <span className="hidden sm:inline">Clear chat</span>
          <span className="sm:hidden">Clear</span>
        </button>
      </div>

      {/* Scrollable Conversation Feed */}
      <div
        ref={scrollContainerRef}
        data-lenis-prevent
        role="log"
        aria-live="polite"
        aria-relevant="additions text"
        aria-label="Conversation with Deep's AI assistant"
        className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5 flex flex-col gap-4"
      >
        <AnimatePresence initial={false}>
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const showTypingDots =
              msg.role === 'assistant' && msg.isStreaming && msg.content.length === 0;

            return (
              <motion.div
                key={msg.id}
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                    isUser
                      ? 'bg-[#4E6140] text-[#F7F5EF] rounded-br-sm shadow-[0_8px_20px_-10px_rgba(78,97,64,0.45)]'
                      : msg.isError
                      ? 'border border-[#9A3412]/35 bg-[#F7F5EF] text-[#1A211C] rounded-bl-sm'
                      : 'border border-[#9CAF88]/35 bg-[#FCFAF5] text-[#2E3830] rounded-bl-sm'
                  }`}
                >
                  {showTypingDots ? (
                    <div
                      className="flex items-center gap-1.5 py-1 text-xs font-mono-label text-[#525D54]"
                      aria-label="Assistant is thinking"
                    >
                      <span>Searching portfolio</span>
                      {!reducedMotion && (
                        <span className="inline-flex items-center gap-1 ml-0.5" aria-hidden="true">
                          <span className="w-1 h-1 rounded-full bg-[#6F855C] animate-bounce [animation-delay:0ms]" />
                          <span className="w-1 h-1 rounded-full bg-[#6F855C] animate-bounce [animation-delay:120ms]" />
                          <span className="w-1 h-1 rounded-full bg-[#6F855C] animate-bounce [animation-delay:240ms]" />
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className={isUser ? 'text-[#F7F5EF]' : 'text-[#2E3830]'}>
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {msg.content}
                        </p>
                      ) : (
                        <>
                          {renderFormattedMessage(msg.content)}
                          {msg.isStreaming && !reducedMotion && (
                            <span
                              aria-hidden="true"
                              className="inline-block w-1.5 h-3.5 ml-1 bg-[#6F855C] align-middle"
                            />
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Assistant metadata: Sources + Copy action */}
                {!isUser && !msg.isStreaming && msg.content.length > 0 && msg.id !== 'greeting' && (
                  <div className="mt-1.5 px-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-mono-label text-[#525D54]">
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="uppercase tracking-[0.12em] text-[#4E6140]">
                          Sources:
                        </span>
                        {msg.sources.map((src) => (
                          <span
                            key={src}
                            className="px-2 py-0.5 rounded-md border border-[#9CAF88]/40 bg-[#EDF1E8] text-[#2E3830]"
                          >
                            {src}
                          </span>
                        ))}
                      </div>
                    )}

                    {!msg.isError && (
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 hover:text-[#4E6140] transition-colors cursor-pointer"
                        aria-label="Copy answer"
                      >
                        <Icon
                          name={copiedId === msg.id ? 'check' : 'copy'}
                          size={12}
                          tone="sage"
                        />
                        <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}

                    {msg.isError && (
                      <a
                        href={`mailto:${PORTFOLIO_PROFILE.email}`}
                        className="inline-flex items-center gap-1 text-[#4E6140] underline underline-offset-2"
                      >
                        <Icon name="mail" size={12} tone="sage" />
                        <span>Email Deep</span>
                      </a>
                    )}
                  </div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* Suggested Question Chips (hidden after first user message) */}
        <AnimatePresence>
          {!hasUserMessage && (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="pt-2"
            >
              <p className="text-[10.5px] font-mono-label tracking-[0.14em] uppercase text-[#525D54] mb-2.5">
                Suggested questions
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendQuestion(q)}
                    className="px-3 py-2 rounded-lg border border-[#9CAF88]/50 bg-[#F7F5EF] text-xs font-medium text-[#1A211C] hover:border-[#4E6140] hover:bg-[#EDF1E8] disabled:opacity-50 transition-colors cursor-pointer text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Composer & Grounding Disclosure */}
      <form
        onSubmit={handleSubmit}
        className="px-4 sm:px-6 pt-3 pb-4 border-t border-[#9CAF88]/30 bg-[#EDF1E8] flex flex-col gap-2"
      >
        <div className="flex items-end gap-2.5">
          <div className="flex-1 relative">
            <label htmlFor="ask-deep-input" className="sr-only">
              Ask a question about Deep Butani
            </label>
            <textarea
              ref={textareaRef}
              id="ask-deep-input"
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (validationError) setValidationError(null);
                resizeTextarea(e.target);
              }}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              maxLength={MAX_CHAT_CHARS + 50}
              placeholder="Ask about Deep's projects, skills, or experience..."
              aria-invalid={Boolean(validationError || isOverLimit)}
              aria-describedby="ask-deep-hint"
              className="w-full min-h-[44px] max-h-32 px-3.5 py-2.5 rounded-xl bg-[#FCFAF5] border border-[#9CAF88]/50 text-base sm:text-sm text-[#1A211C] placeholder:text-[#5E6B60] focus:border-[#4E6140] focus:outline-none resize-none transition-colors disabled:opacity-65 leading-snug"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || input.trim().length === 0 || isOverLimit}
            aria-label="Send question"
            className="inline-flex items-center justify-center gap-1.5 h-[44px] min-w-[44px] sm:px-4 rounded-xl bg-[#4E6140] text-[#F7F5EF] text-xs font-semibold tracking-wide hover:bg-[#3F4F33] shadow-[0_8px_20px_-8px_rgba(78,97,64,0.45)] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
          >
            {isLoading ? (
              <Icon name="loader" size={16} tone="light" />
            ) : (
              <>
                <span className="hidden sm:inline">Send</span>
                <Icon name="send" size={15} tone="light" />
              </>
            )}
          </button>
        </div>

        {validationError && (
          <p role="alert" className="text-xs text-[#9A3412]">
            {validationError}
          </p>
        )}

        <div
          id="ask-deep-hint"
          className="flex items-center justify-between gap-3 text-[10.5px] font-mono-label text-[#525D54]"
        >
          <span className="leading-snug">{DISCLOSURE_TEXT}</span>
          <span
            className={`tabular-nums shrink-0 ${
              isOverLimit ? 'text-[#9A3412] font-semibold' : ''
            }`}
          >
            {charCount}/{MAX_CHAT_CHARS}
          </span>
        </div>
      </form>
    </div>
  );
};
