/**
 * December One container width tokens.
 * Progressive max-widths for content containment.
 */
export const containers = {
  xs: '20rem',    // 320px — modals (mobile)
  sm: '24rem',    // 384px — narrow forms
  md: '28rem',    // 448px — auth cards
  lg: '32rem',    // 512px — standard forms
  xl: '42rem',    // 672px — wide forms
  '2xl': '56rem', // 896px — detail panels
  full: '100%',
  page: '90rem',  // 1440px — app content max
} as const;

export const containerClasses = {
  xs: 'max-w-xs',
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  page: 'max-w-[1440px]',
  prose: 'max-w-prose',
} as const;
