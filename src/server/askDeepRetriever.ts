import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { GoogleGenAI } from '@google/genai';
import { stripAddPlaceholders } from './askDeepSafety.ts';

export interface KnowledgeChunk {
  id: string;
  category: string;
  title: string;
  content: string;
  keywords: string[];
}

export interface RetrievedChunk {
  chunk: KnowledgeChunk;
  cleanContent: string;
  score: number;
  method: 'embedding' | 'hybrid-bm25';
}

export interface RetrievalResult {
  chunks: RetrievedChunk[];
  bestScore: number;
  threshold: number;
  method: 'embedding' | 'hybrid-bm25';
}

export interface Retriever {
  retrieve(query: string, topK?: number): Promise<RetrievalResult>;
}

export const DEFAULT_TOP_K = 4;
export const EMBEDDING_RELEVANCE_THRESHOLD = 0.56;
export const BM25_RELEVANCE_THRESHOLD = 0.22;

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'from', 'as', 'about',
  'and', 'or', 'but', 'if', 'then', 'than', 'that', 'this', 'these', 'those',
  'do', 'does', 'did', 'have', 'has', 'had', 'can', 'could', 'would', 'should',
  'will', 'me', 'my', 'your', 'you', 'we', 'our', 'i', 'it', 'its', 'there',
  'tell', 'please', 'give', 'show', 'know', 'any', 'some', 'all',
]);

let cachedKnowledgeBase: KnowledgeChunk[] | null = null;

function resolveKnowledgeBasePath(): string {
  const cwdCandidate = path.resolve(process.cwd(), 'src/data/knowledge-base.json');
  if (fs.existsSync(cwdCandidate)) {
    return cwdCandidate;
  }
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(moduleDir, '../data/knowledge-base.json');
}

export function loadKnowledgeBase(): KnowledgeChunk[] {
  if (cachedKnowledgeBase) return cachedKnowledgeBase;
  const raw = fs.readFileSync(resolveKnowledgeBasePath(), 'utf8');
  const parsed = JSON.parse(raw) as KnowledgeChunk[];
  cachedKnowledgeBase = parsed.filter(
    (item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.category === 'string' &&
      typeof item.title === 'string' &&
      typeof item.content === 'string'
  );
  return cachedKnowledgeBase;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ''))
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function formatChunkForIndexing(chunk: KnowledgeChunk): string {
  const clean = stripAddPlaceholders(chunk.content);
  return [
    `Category: ${chunk.category}`,
    `Title: ${chunk.title}`,
    `Keywords: ${chunk.keywords.join(', ')}`,
    clean,
  ].join('\n');
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < len; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Deterministic Hybrid Keyword + BM25-style retriever.
 * Used as a clean fallback when embedding calls are unavailable or disabled,
 * and directly testable without external network calls.
 */
export class HybridBM25Retriever implements Retriever {
  private readonly chunks: KnowledgeChunk[];
  private readonly docsTokens: string[][];
  private readonly docFreq = new Map<string, number>();
  private readonly avgDocLen: number;
  private readonly threshold: number;

  constructor(
    chunks: KnowledgeChunk[] = loadKnowledgeBase(),
    threshold: number = BM25_RELEVANCE_THRESHOLD
  ) {
    this.chunks = chunks;
    this.threshold = threshold;
    this.docsTokens = chunks.map((chunk) =>
      tokenize(
        `${chunk.category} ${chunk.title} ${chunk.keywords.join(' ')} ${stripAddPlaceholders(
          chunk.content
        )}`
      )
    );

    let totalLen = 0;
    for (const tokens of this.docsTokens) {
      totalLen += tokens.length;
      const seen = new Set(tokens);
      for (const tok of seen) {
        this.docFreq.set(tok, (this.docFreq.get(tok) ?? 0) + 1);
      }
    }
    this.avgDocLen = chunks.length > 0 ? totalLen / chunks.length : 1;
  }

  async retrieve(
    query: string,
    topK: number = DEFAULT_TOP_K
  ): Promise<RetrievalResult> {
    const queryLower = query.toLowerCase();
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) {
      return {
        chunks: [],
        bestScore: 0,
        threshold: this.threshold,
        method: 'hybrid-bm25',
      };
    }

    const n = this.chunks.length;
    const k1 = 1.4;
    const b = 0.72;

    const scored: RetrievedChunk[] = this.chunks.map((chunk, idx) => {
      const tokens = this.docsTokens[idx];
      const termFreq = new Map<string, number>();
      for (const t of tokens) {
        termFreq.set(t, (termFreq.get(t) ?? 0) + 1);
      }

      let bm25Raw = 0;
      let matchedTokens = 0;
      const uniqueQueryTokens = [...new Set(queryTokens)];
      for (const qt of uniqueQueryTokens) {
        const tf = termFreq.get(qt) ?? 0;
        if (tf > 0) {
          matchedTokens += 1;
          const df = this.docFreq.get(qt) ?? 0;
          const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
          const denom = tf + k1 * (1 - b + b * (tokens.length / this.avgDocLen));
          bm25Raw += idf * ((tf * (k1 + 1)) / denom);
        }
      }

      // Boost exact phrase matches from keywords and category names
      let phraseBonus = 0;
      for (const kw of chunk.keywords) {
        const kwLower = kw.toLowerCase();
        if (kwLower.length >= 3 && queryLower.includes(kwLower)) {
          phraseBonus += 0.16;
        }
      }
      if (queryLower.includes(chunk.category.toLowerCase())) {
        phraseBonus += 0.18;
      }

      // Portfolio-domain intent anchor: mentions of Deep/his/he get mild boost ONLY when a real keyword matched
      const hasTopicMatch = matchedTokens > 0 || phraseBonus > 0;
      const coverage = uniqueQueryTokens.length > 0 ? matchedTokens / uniqueQueryTokens.length : 0;
      const normalizedBm25 = bm25Raw / (bm25Raw + 2.4);
      const score = hasTopicMatch
        ? Math.min(1, normalizedBm25 * 0.65 + coverage * 0.25 + Math.min(phraseBonus, 0.35))
        : 0;

      return {
        chunk,
        cleanContent: stripAddPlaceholders(chunk.content),
        score,
        method: 'hybrid-bm25',
      };
    });

    const sorted = scored
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return {
      chunks: sorted,
      bestScore: sorted[0]?.score ?? 0,
      threshold: this.threshold,
      method: 'hybrid-bm25',
    };
  }
}

/**
 * Gemini Embedding Retriever using `gemini-embedding-2` with an in-memory cache
 * of knowledge-base chunk vectors. Falls back cleanly to HybridBM25Retriever if
 * embedding generation fails.
 */
export class GeminiEmbeddingRetriever implements Retriever {
  private readonly ai: GoogleGenAI;
  private readonly chunks: KnowledgeChunk[];
  private readonly fallback: HybridBM25Retriever;
  private readonly embeddingModel: string;
  private readonly threshold: number;
  private chunkVectors: number[][] | null = null;
  private initPromise: Promise<number[][]> | null = null;

  constructor(options: {
    ai: GoogleGenAI;
    chunks?: KnowledgeChunk[];
    embeddingModel?: string;
    threshold?: number;
  }) {
    this.ai = options.ai;
    this.chunks = options.chunks ?? loadKnowledgeBase();
    this.embeddingModel = options.embeddingModel ?? 'gemini-embedding-2';
    this.threshold = options.threshold ?? EMBEDDING_RELEVANCE_THRESHOLD;
    this.fallback = new HybridBM25Retriever(this.chunks);
  }

  private async ensureChunkEmbeddings(): Promise<number[][]> {
    if (this.chunkVectors) return this.chunkVectors;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const contents = this.chunks.map((c) => formatChunkForIndexing(c));
      const response = await this.ai.models.embedContent({
        model: this.embeddingModel,
        contents,
      });

      const vectors = (response.embeddings ?? []).map((e) => e.values ?? []);
      if (vectors.length !== this.chunks.length || vectors.some((v) => v.length === 0)) {
        throw new Error('EMBEDDING_SHAPE_MISMATCH');
      }
      this.chunkVectors = vectors;
      return vectors;
    })();

    try {
      return await this.initPromise;
    } catch (err) {
      this.initPromise = null;
      throw err;
    }
  }

  async retrieve(
    query: string,
    topK: number = DEFAULT_TOP_K
  ): Promise<RetrievalResult> {
    try {
      const [vectors, queryRes] = await Promise.all([
        this.ensureChunkEmbeddings(),
        this.ai.models.embedContent({
          model: this.embeddingModel,
          contents: [query],
        }),
      ]);

      const queryVector = queryRes.embeddings?.[0]?.values ?? [];
      if (queryVector.length === 0) {
        return this.fallback.retrieve(query, topK);
      }

      const scored: RetrievedChunk[] = this.chunks
        .map((chunk, idx) => ({
          chunk,
          cleanContent: stripAddPlaceholders(chunk.content),
          score: cosineSimilarity(queryVector, vectors[idx]),
          method: 'embedding' as const,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

      return {
        chunks: scored,
        bestScore: scored[0]?.score ?? 0,
        threshold: this.threshold,
        method: 'embedding',
      };
    } catch {
      // Fall back to deterministic BM25 keyword retrieval if embeddings fail on a tier/region
      return this.fallback.retrieve(query, topK);
    }
  }
}

export function formatRetrievedContext(chunks: RetrievedChunk[]): string {
  return chunks
    .map(
      (item, idx) =>
        `[${idx + 1}] (${item.chunk.category}) ${item.chunk.title}\n${item.cleanContent}`
    )
    .join('\n\n');
}

export function formatSourceLabels(chunks: RetrievedChunk[]): string[] {
  const seen = new Set<string>();
  const labels: string[] = [];
  for (const item of chunks) {
    const raw = item.chunk.category;
    const label =
      raw === 'FAQs'
        ? 'FAQs'
        : raw.charAt(0).toUpperCase() + raw.slice(1);
    if (!seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  }
  return labels;
}
