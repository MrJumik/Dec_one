/**
 * December One animation tokens.
 * Fast, professional, minimal motion.
 */
export const animation = {
  duration: {
    instant: '100ms',
    fast: '150ms',
    normal: '200ms',
    slow: '300ms',
  },
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',
    in: 'cubic-bezier(0.4, 0, 1, 1)',
    out: 'cubic-bezier(0, 0, 0.2, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
} as const;

export const transitionClasses = {
  default: 'transition-all duration-150 ease-out',
  colors: 'transition-colors duration-150 ease-out',
  opacity: 'transition-opacity duration-150 ease-out',
  transform: 'transition-transform duration-200 ease-out',
} as const;
