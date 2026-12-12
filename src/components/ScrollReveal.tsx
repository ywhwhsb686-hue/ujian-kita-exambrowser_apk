import React, { useLayoutEffect, useRef } from 'react';
import { ensureGsapPlugins, gsap, prefersReducedMotion } from '../services/motionSetup';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  immediate?: boolean;
  delay?: number;
}

export const ScrollReveal: React.FC<ScrollRevealProps> = ({
  children,
  className = '',
  immediate = false,
  delay = 0,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || prefersReducedMotion()) return;

    ensureGsapPlugins();

    const ctx = gsap.context(() => {
      if (immediate) {
        gsap.fromTo(
          node,
          { opacity: 0, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.34,
            delay,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform,opacity',
          }
        );
      } else {
        gsap.fromTo(
          node,
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: 0.38,
            delay,
            ease: 'power2.out',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: node,
              start: 'top 92%',
              once: true,
            },
          }
        );
      }
    }, ref);

    return () => ctx.revert();
  }, [delay, immediate]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
