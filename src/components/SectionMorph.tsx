import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface SectionMorphProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Scroll-linked GPU-composited morph wrapper giving every section a tactile
 * glide, subtle scale settle, and atmospheric reveal as it enters focus.
 */
export const SectionMorph: React.FC<SectionMorphProps> = ({
  children,
  className = '',
}) => {
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 96%', 'end 6%'],
  });

  const y = useTransform(scrollYProgress, [0, 0.14, 0.86, 1], [24, 0, 0, -16]);
  const scale = useTransform(scrollYProgress, [0, 0.16, 0.84, 1], [0.99, 1, 1, 0.994]);
  const opacity = useTransform(scrollYProgress, [0, 0.12, 0.9, 1], [0.9, 1, 1, 0.92]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      style={{ y, scale, opacity }}
      className={`will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};
