import React, { useEffect, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface Particle {
  id: number;
  x: number;
  y: number;
  angle: number;
  dist: number;
  size: number;
  color: string;
}

const BURST_COLORS = ['#9CAF88', '#D5E0C9', '#F7F5EF', '#6F855C', '#E5EBE0'];

export const KonamiBurst: React.FC<{ triggerKey: number }> = ({ triggerKey }) => {
  const reducedMotion = useReducedMotion();
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (triggerKey === 0 || reducedMotion) return;
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.45;
    const batch: Particle[] = Array.from({ length: 44 }, (_, i) => ({
      id: triggerKey * 100 + i,
      x: cx,
      y: cy,
      angle: (i / 44) * Math.PI * 2 + (Math.random() - 0.5) * 0.25,
      dist: 120 + Math.random() * 260,
      size: 5 + Math.random() * 7,
      color: BURST_COLORS[i % BURST_COLORS.length],
    }));
    setParticles(batch);
    const timer = window.setTimeout(() => setParticles([]), 1250);
    return () => window.clearTimeout(timer);
  }, [triggerKey, reducedMotion]);

  if (particles.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[120] pointer-events-none overflow-hidden"
    >
      {particles.map((p) => {
        const dx = Math.cos(p.angle) * p.dist;
        const dy = Math.sin(p.angle) * p.dist;
        return (
          <span
            key={p.id}
            className="konami-spark absolute rounded-full"
            style={
              {
                left: p.x,
                top: p.y,
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
                boxShadow: `0 0 12px ${p.color}`,
                '--dx': `${dx.toFixed(1)}px`,
                '--dy': `${dy.toFixed(1)}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
};
