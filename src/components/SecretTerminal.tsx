import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PORTFOLIO_PROFILE, PROJECTS } from '../data/portfolio';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { Icon } from './icons/LuxuryIcons';

interface TerminalEntry {
  id: number;
  type: 'cmd' | 'output' | 'accent';
  content: string;
}

interface SecretTerminalProps {
  open: boolean;
  unlockedViaKonami: boolean;
  onClose: () => void;
  onToggleTheme: () => void;
  onCopyEmail: () => void;
  onOpenProject: (id: 'hazardlens' | 'attendx') => void;
}

const COFFEE_ART = [
  '      ( (',
  '       ) )',
  '    ........',
  '    |      |]',
  '    \\      /',
  '     `----\'',
  'Caffeine Level: ████████░░ 82% · Powered by Python & espresso.',
].join('\n');

const INTRO_BANNER = (konami: boolean): TerminalEntry[] => [
  {
    id: 1,
    type: 'accent',
    content: konami
      ? '★ KONAMI CODE UNLOCKED — Secret Neural Shell v2.6 (+30 Focus Points)'
      : 'Deep Butani · Observatory Shell v2.6',
  },
  {
    id: 2,
    type: 'output',
    content: 'Type "help" to explore hidden commands. Press ESC or type "exit" to close.',
  },
];

export const SecretTerminal: React.FC<SecretTerminalProps> = ({
  open,
  unlockedViaKonami,
  onClose,
  onToggleTheme,
  onCopyEmail,
  onOpenProject,
}) => {
  const reducedMotion = useReducedMotion();
  const [input, setInput] = useState('');
  const [matrixMode, setMatrixMode] = useState(false);
  const [entries, setEntries] = useState<TerminalEntry[]>(() =>
    INTRO_BANNER(unlockedViaKonami)
  );
  const nextId = useRef(10);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (open) {
      setEntries((prev) =>
        unlockedViaKonami && !prev.some((e) => e.content.includes('KONAMI CODE'))
          ? [
              ...prev,
              {
                id: nextId.current++,
                type: 'accent',
                content: '★ KONAMI CODE DETECTED — Welcome, fellow engineer!',
              },
            ]
          : prev
      );
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open, unlockedViaKonami]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Playful subtle botanical Sage Matrix rain inside the terminal canvas
  useEffect(() => {
    if (!open || !matrixMode || reducedMotion || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth || 640;
      canvas.height = canvas.offsetHeight || 380;
    };
    resize();

    const cols = Math.floor(canvas.width / 16);
    const drops = Array.from({ length: cols }, () => Math.random() * 20);
    const chars = 'DEEPBUTANIAIMLRAG01λΣΔ';

    const timer = window.setInterval(() => {
      ctx.fillStyle = 'rgba(17, 22, 18, 0.16)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(156, 175, 136, 0.52)';
      ctx.font = '13px "JetBrains Mono", monospace';
      drops.forEach((y, i) => {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillText(ch, i * 16, y * 16);
        if (y * 16 > canvas.height && Math.random() > 0.96) {
          drops[i] = 0;
        } else {
          drops[i] += 0.9;
        }
      });
    }, 65);

    return () => window.clearInterval(timer);
  }, [open, matrixMode, reducedMotion]);

  const push = (type: TerminalEntry['type'], content: string) => {
    setEntries((prev) => [...prev, { id: nextId.current++, type, content }]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const cmd = trimmed.toLowerCase();
    push('cmd', `deep@observatory:~$ ${trimmed}`);

    if (cmd === 'clear') {
      setEntries([]);
      return;
    }
    if (cmd === 'exit' || cmd === 'quit') {
      onClose();
      return;
    }
    if (cmd === 'help') {
      push(
        'output',
        [
          'Available commands:',
          '  whoami    — Meet Deep Butani',
          '  skills    — Print AI/ML skill bar graph',
          '  projects  — Inspect flagship AI systems',
          '  stats     — Portfolio metrics snapshot',
          '  coffee    — Check current fuel level',
          '  matrix    — Toggle sage neural matrix rain',
          '  theme     — Switch Light / Dark theme',
          '  hire      — Copy contact email & status',
          '  konami    — Show a secret hint',
          '  clear     — Clear terminal history',
          '  exit      — Close shell',
        ].join('\n')
      );
      return;
    }
    if (cmd === 'whoami') {
      push(
        'output',
        `${PORTFOLIO_PROFILE.name} · ${PORTFOLIO_PROFILE.title}\nLocation: ${PORTFOLIO_PROFILE.location}\nMission: Turning messy data into fast, reliable, AI-powered products.`
      );
      return;
    }
    if (cmd === 'skills') {
      push(
        'output',
        [
          'Python & FastAPI   █████████░  Core Backend',
          'ML / DL / CV       ████████░░  Applied Models',
          'RAG / LLMs / NLP   █████████░  GenAI Systems',
          'SQL / MySQL        ████████░░  Data Schemas',
          'AWS / Vertex AI    ███████░░░  Cloud AI',
        ].join('\n')
      );
      return;
    }
    if (cmd === 'projects') {
      push(
        'output',
        PROJECTS.map(
          (p, i) => `0${i + 1}. ${p.title} — ${p.subtitle}\n    Stack: ${p.techStack.join(', ')}`
        ).join('\n') + '\n\nTip: Type "open hazardlens" or "open attendx" to inspect case study.'
      );
      return;
    }
    if (cmd === 'open hazardlens') {
      onClose();
      onOpenProject('hazardlens');
      return;
    }
    if (cmd === 'open attendx') {
      onClose();
      onOpenProject('attendx');
      return;
    }
    if (cmd === 'stats') {
      push(
        'output',
        'Projects Deployed: 10+  |  Models & Pipelines: 06+  |  Years Learning: 02+  |  Certifications: 06'
      );
      return;
    }
    if (cmd === 'coffee') {
      push('accent', COFFEE_ART);
      return;
    }
    if (cmd === 'matrix') {
      setMatrixMode((prev) => {
        const next = !prev;
        push('accent', next ? 'Matrix rain enabled. Reality is just vectors.' : 'Matrix rain paused.');
        return next;
      });
      return;
    }
    if (cmd === 'theme') {
      onToggleTheme();
      push('accent', 'Theme toggled with circular observatory transition.');
      return;
    }
    if (cmd === 'hire') {
      onCopyEmail();
      push(
        'accent',
        `✓ Email copied (${PORTFOLIO_PROFILE.email}).\nOpen to AI/ML roles, Python FastAPI engineering, and GenAI collaborations!`
      );
      return;
    }
    if (cmd === 'konami') {
      push('accent', 'Try typing ↑ ↑ ↓ ↓ ← → ← → B A anywhere on the portfolio.');
      return;
    }
    if (cmd.includes('sudo rm -rf')) {
      push('accent', 'Nice try! Portfolio protected by sage wisdom and strict TypeScript.');
      return;
    }
    if (cmd === 'ls') {
      push('output', 'about.md  experience.log  skills.graph  projects/  resume.pdf  .secret');
      return;
    }
    if (cmd === 'cat .secret') {
      push('accent', 'Fun fact: This entire portfolio runs zero external font CDNs and zero generic icon libraries.');
      return;
    }

    push('output', `Command not found: "${trimmed}". Type "help" for available commands.`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runCommand(input);
    setInput('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="term-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Secret Observatory Terminal"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          data-lenis-prevent
          className="preview-always-dark fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#0B0F0C]/78 overscroll-contain"
        >
          <motion.div
            key="term-box"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.focus();
            }}
            className="relative w-full max-w-2xl h-[min(74vh,460px)] rounded-2xl border border-[#9CAF88]/45 bg-[#111612] text-[#F7F5EF] shadow-2xl overflow-hidden flex flex-col"
          >
            {matrixMode && !reducedMotion && (
              <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
              />
            )}

            {/* Terminal Title Bar */}
            <div className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-[#9CAF88]/25 bg-[#161D18]">
              <div className="flex items-center gap-2.5 text-xs font-mono-label text-[#D5E0C9]">
                <Icon name="terminal" size={15} tone="dark" />
                <span>deep@observatory:~</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close secret terminal"
                className="w-7 h-7 rounded-md border border-[#9CAF88]/30 text-[#D5E0C9] hover:text-[#FCFAF5] hover:border-[#9CAF88]/70 flex items-center justify-center cursor-pointer"
              >
                <Icon name="close" size={14} tone="light" />
              </button>
            </div>

            {/* Scrollable Output */}
            <div
              ref={scrollRef}
              onWheel={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative z-10 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 font-mono-label text-xs sm:text-[13px] leading-relaxed flex flex-col gap-2.5"
            >
              {entries.map((entry) => (
                <pre
                  key={entry.id}
                  className={`whitespace-pre-wrap break-words font-mono-label ${
                    entry.type === 'cmd'
                      ? 'text-[#9CAF88]'
                      : entry.type === 'accent'
                        ? 'text-[#D5E0C9]'
                        : 'text-[#E5EBE0]/88'
                  }`}
                >
                  {entry.content}
                </pre>
              ))}
            </div>

            {/* Prompt Input */}
            <form
              onSubmit={handleSubmit}
              className="relative z-10 px-4 py-3 border-t border-[#9CAF88]/25 bg-[#141B16] flex items-center gap-2 font-mono-label text-xs sm:text-[13px]"
            >
              <span className="text-[#9CAF88] shrink-0">deep@observatory:~$</span>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="help"
                autoComplete="off"
                spellCheck={false}
                aria-label="Terminal command input"
                className="flex-1 bg-transparent text-[#FCFAF5] placeholder:text-[#9CAF88]/45 focus:outline-none"
              />
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
