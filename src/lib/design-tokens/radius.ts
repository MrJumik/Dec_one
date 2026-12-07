/**
 * December One border radius tokens.
 * Base radius: 16px (1rem).
 */
export const radius = {
  none: '0',
  sm: '0.5rem',   // 8px
  md: '0.75rem',  // 12px
  lg: '1rem',     // 16px — default
  xl: '1.25rem',  // 20px
  '2xl': '1.5rem', // 24px
  full: '9999px',
} as const;

export const radiusClasses = {
  button: 'rounded-lg',
  input: 'rounded-lg',
  card: 'rounded-2xl',
  badge: 'rounded-full',
  avatar: 'rounded-xl',
  modal: 'rounded-2xl',
} as const;
