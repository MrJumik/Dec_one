/**
 * December One spacing tokens — 8px base grid system.
 */
export const spacing = {
  /** 4px */
  xs: '0.25rem',
  /** 8px */
  sm: '0.5rem',
  /** 12px */
  md: '0.75rem',
  /** 16px */
  lg: '1rem',
  /** 24px */
  xl: '1.5rem',
  /** 32px */
  '2xl': '2rem',
  /** 40px */
  '3xl': '2.5rem',
  /** 48px */
  '4xl': '3rem',
} as const;

/** Tailwind class mapping for common layout spacing */
export const spacingClasses = {
  page: 'p-6',
  section: 'space-y-6',
  card: 'p-4',
  cardLg: 'p-6',
  form: 'space-y-4',
  inline: 'gap-2',
  stack: 'gap-4',
} as const;
