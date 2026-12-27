import type { Transition, Variants } from 'framer-motion';

export const EASE_LUXURY = [0.22, 1, 0.36, 1] as const;

export const SPRING_TAB: Transition = {
  type: 'spring',
  stiffness: 380,
  damping: 32,
  mass: 0.8,
};

export const SPRING_MODAL: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 32,
  mass: 0.88,
};

export const TRANSITION_HERO_BG: Transition = {
  duration: 0.65,
  ease: EASE_LUXURY,
};

export const STAGGER_GRID: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.04,
    },
  },
};

export const CARD_RISE: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      ease: EASE_LUXURY,
    },
  },
};
