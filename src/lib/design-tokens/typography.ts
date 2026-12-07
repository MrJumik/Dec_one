/**
 * December One typography tokens.
 */
export const typography = {
  fontFamily: {
    sans: 'var(--font-geist-sans)',
    mono: 'var(--font-geist-mono)',
    heading: 'var(--font-geist-sans)',
  },
  fontSize: {
    xs: '0.75rem',    // 12px
    sm: '0.875rem',   // 14px
    base: '1rem',     // 16px
    lg: '1.125rem',   // 18px
    xl: '1.25rem',    // 20px
    '2xl': '1.5rem',  // 24px
    '3xl': '1.875rem', // 30px
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  lineHeight: {
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
  },
  letterSpacing: {
    tight: '-0.025em',
    normal: '0',
    wide: '0.025em',
    label: '0.05em',
  },
} as const;

export const textStyles = {
  display: 'text-3xl font-semibold tracking-tight',
  h1: 'text-2xl font-semibold tracking-tight',
  h2: 'text-lg font-medium',
  h3: 'text-base font-medium',
  body: 'text-sm',
  small: 'text-xs',
  label: 'text-xs font-medium uppercase tracking-wide text-muted-foreground',
  caption: 'text-xs text-muted-foreground',
} as const;
