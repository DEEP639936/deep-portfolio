import { useEffect, useState } from 'react';
import { SECTIONS_META, SectionId } from '../data/portfolio';

export function useActiveSection(): {
  activeSection: SectionId;
  scrollProgress: number;
} {
  const [activeSection, setActiveSection] = useState<SectionId>('hero');
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        docHeight > 0 ? Math.max(0, Math.min(1, scrollY / docHeight)) : 0;
      setScrollProgress(progress);

      const viewportMid = scrollY + window.innerHeight * 0.38;
      let current: SectionId = 'hero';

      for (const sec of SECTIONS_META) {
        const el = document.getElementById(sec.id);
        if (!el) continue;
        const top = el.offsetTop;
        if (viewportMid >= top) {
          current = sec.id;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return { activeSection, scrollProgress };
}
