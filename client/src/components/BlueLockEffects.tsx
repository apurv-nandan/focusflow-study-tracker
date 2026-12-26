import { motion, useReducedMotion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface ParticleSpec {
  id: number;
  left: string;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  color: string;
  opacity: number;
}

export const FloatingParticles: React.FC<{ count?: number; className?: string }> = React.memo(
  ({ count = 18, className = '' }) => {
    const prefersReduced = useReducedMotion();

    const particles = useMemo<ParticleSpec[]>(() => {
      return Array.from({ length: count }).map((_, i) => {
        const seed = (i * 9301 + 49297) % 233280;
        const r = seed / 233280;
        const seed2 = ((i + 7) * 9301 + 49297) % 233280;
        const r2 = seed2 / 233280;
        return {
          id: i,
          left: `${Math.round(r * 96 + 2)}%`,
          size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
          duration: 7 + r2 * 8,
          delay: (i * 0.45) % 6,
          driftX: (r - 0.5) * 48,
          color: i % 2 === 0 ? 'rgba(0, 229, 255, 0.85)' : 'rgba(59, 130, 246, 0.85)',
          opacity: 0.28 + r2 * 0.45,
        };
      });
    }, [count]);

    if (prefersReduced) return null;

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      >
        {particles.map((p) => (
          <motion.span
            key={p.id}
            initial={{ y: '105%', x: 0, opacity: 0 }}
            animate={{
              y: ['105%', '-10%'],
              x: [0, p.driftX, 0],
              opacity: [0, p.opacity, p.opacity, 0],
            }}
            transition={{
              duration: p.duration,
              delay: p.delay,
              repeat: Infinity,
              ease: 'linear',
            }}
            style={{
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            }}
            className="absolute bottom-0 rounded-full"
          />
        ))}
      </div>
    );
  }
);

FloatingParticles.displayName = 'FloatingParticles';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * Lightweight 3D tilt + mouse-follow radial spotlight card.
 * Updates DOM style directly on mousemove so React never re-renders.
 */
export const TiltCard: React.FC<TiltCardProps> = ({ children, className = '', maxTilt = 4.5 }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (prefersReduced || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;

      cardRef.current.style.setProperty('--mx', `${px * 100}%`);
      cardRef.current.style.setProperty('--my', `${py * 100}%`);
      cardRef.current.style.setProperty('--spotlight-opacity', '1');
      cardRef.current.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(0)`;
    },
    [maxTilt, prefersReduced]
  );

  const handleMouseLeave = useCallback(() => {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty('--spotlight-opacity', '0');
    cardRef.current.style.transform =
      'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)';
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`bl-spotlight-card ${className}`}
    >
      {children}
    </div>
  );
};

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
}

export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  suffix = '',
  prefix = '',
  durationMs = 800,
}) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const startTime = performance.now();
    const startVal = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, prefersReduced, value]);

  return (
    <span>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};

export const PageTransition: React.FC<{ routeKey: string; children: React.ReactNode }> = ({
  routeKey,
  children,
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <>{children}</>;

  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};
