import resumePdfDataUri from '../assets/Deep_Resume.pdf?inline';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import {
  RESUME_FILENAME,
  resolveResumePdfBytes,
} from './resumeDownload';

export interface ResumeDownloadResult {
  ok: boolean;
  source?: 'network' | 'bundled';
  error?: string;
}

export async function triggerResumeDownload(): Promise<ResumeDownloadResult> {
  try {
    const { bytes, source } = await resolveResumePdfBytes({
      urls: [
        PORTFOLIO_PROFILE.resumePath,
        '/assets/aistudio/Deep_Resume_970b4f27.pdf',
      ],
      fallbackDataUri: resumePdfDataUri,
      fetchImpl: typeof window !== 'undefined' ? window.fetch.bind(window) : undefined,
    });

    const arrayBuffer = bytes.slice().buffer;
    const blob = new Blob([arrayBuffer], { type: 'application/pdf' });
    const objectUrl = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = RESUME_FILENAME;
    anchor.rel = 'noopener noreferrer';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 60_000);

    return { ok: true, source };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to download resume PDF.',
    };
  }
}
