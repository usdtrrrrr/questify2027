'use client';

import React from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

export type AosAnimationType =
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'fade-in'
  | 'zoom-in'
  | 'zoom-out';

interface ScrollAnimationProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  animation?: AosAnimationType;
  delay?: number;
  duration?: number;
  threshold?: number;
  once?: boolean;
  className?: string;
}

const VARIANTS: Record<AosAnimationType, { initial: any; animate: any }> = {
  'fade-up': {
    initial: { opacity: 0, y: 35 },
    animate: { opacity: 1, y: 0 }
  },
  'fade-down': {
    initial: { opacity: 0, y: -35 },
    animate: { opacity: 1, y: 0 }
  },
  'fade-left': {
    initial: { opacity: 0, x: 40 },
    animate: { opacity: 1, x: 0 }
  },
  'fade-right': {
    initial: { opacity: 0, x: -40 },
    animate: { opacity: 1, x: 0 }
  },
  'fade-in': {
    initial: { opacity: 0 },
    animate: { opacity: 1 }
  },
  'zoom-in': {
    initial: { opacity: 0, scale: 0.9 },
    animate: { opacity: 1, scale: 1 }
  },
  'zoom-out': {
    initial: { opacity: 0, scale: 1.08 },
    animate: { opacity: 1, scale: 1 }
  }
};

export function ScrollAnimation({
  children,
  animation = 'fade-up',
  delay = 0,
  duration = 0.55,
  threshold = 0.15,
  once = true,
  className = '',
  ...props
}: ScrollAnimationProps) {
  const variant = VARIANTS[animation] || VARIANTS['fade-up'];

  return (
    <motion.div
      initial={variant.initial}
      whileInView={variant.animate}
      viewport={{ once, amount: threshold }}
      transition={{
        duration,
        delay,
        ease: [0.21, 0.47, 0.32, 0.98]
      }}
      data-aos={animation}
      data-aos-delay={Math.round(delay * 1000)}
      data-aos-duration={Math.round(duration * 1000)}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = '',
  staggerDelay = 0.1,
  delay = 0
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
  delay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: delay
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
  animation = 'fade-up'
}: {
  children: React.ReactNode;
  className?: string;
  animation?: AosAnimationType;
}) {
  const variant = VARIANTS[animation] || VARIANTS['fade-up'];

  return (
    <motion.div
      variants={{
        hidden: variant.initial,
        visible: {
          ...variant.animate,
          transition: {
            duration: 0.55,
            ease: [0.21, 0.47, 0.32, 0.98]
          }
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
