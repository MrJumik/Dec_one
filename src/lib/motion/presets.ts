import type { Transition, Variants } from 'framer-motion';

const fastTransition: Transition = {
  duration: 0.15,
  ease: [0.4, 0, 0.2, 1],
};

const normalTransition: Transition = {
  duration: 0.2,
  ease: [0.4, 0, 0.2, 1],
};

export const fadeIn: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: normalTransition },
  exit: { opacity: 0, y: -8, transition: fastTransition },
};

export const fadeInScale: Variants = {
  initial: { opacity: 0, scale: 0.96 },
  animate: { opacity: 1, scale: 1, transition: normalTransition },
  exit: { opacity: 0, scale: 0.96, transition: fastTransition },
};

export const slideUp: Variants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: normalTransition },
  exit: { opacity: 0, y: 16, transition: fastTransition },
};

export const staggerContainer: Variants = {
  animate: {
    transition: { staggerChildren: 0.05 },
  },
};

export const staggerItem: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: fastTransition },
};

export const cardHover = {
  rest: { scale: 1 },
  hover: { scale: 1.01, transition: fastTransition },
};
