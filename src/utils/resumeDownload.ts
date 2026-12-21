export const RESUME_FILENAME = 'Deep_Butani_Resume.pdf';

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46] as const; // %PDF

export function isPdfBytes(bytes: Uint8Array): boolean {
  if (bytes.byteLength < PDF_MAGIC.length) return false;
  for (let i = 0; i < PDF_MAGIC.length; i++) {
    if (bytes[i] !== PDF_MAGIC[i]) return false;
  }
  return true;
}

export function decodePdfDataUri(dataUri: string): Uint8Array {
  const commaIdx = dataUri.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : dataUri;

  let bytes: Uint8Array;
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(base64);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
  } else {
    bytes = new Uint8Array(Buffer.from(base64, 'base64'));
  }

  if (!isPdfBytes(bytes)) {
    throw new Error('Decoded bundled resume asset is not a valid PDF document.');
  }
  return bytes;
}

export type FetchLike = (
  input: string,
  init?: RequestInit
) => Promise<{
  ok: boolean;
  arrayBuffer: () => Promise<ArrayBuffer>;
}>;

export interface ResolvedResumePdf {
  bytes: Uint8Array;
  source: 'network' | 'bundled';
}

export async function resolveResumePdfBytes(options: {
  urls: string[];
  fallbackDataUri: string;
  fetchImpl?: FetchLike;
}): Promise<ResolvedResumePdf> {
  const { urls, fallbackDataUri, fetchImpl } = options;

  if (fetchImpl) {
    for (const url of urls) {
      try {
        const res = await fetchImpl(url, { credentials: 'include' });
        if (!res.ok) continue;
        const buffer = await res.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (isPdfBytes(bytes)) {
          return { bytes, source: 'network' };
        }
      } catch {
        // Try next URL or fall back to bundled PDF asset
      }
    }
  }

  return {
    bytes: decodePdfDataUri(fallbackDataUri),
    source: 'bundled',
  };
}
