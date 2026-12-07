/**
 * December One layout grid tokens.
 * 8px base unit — columns collapse responsively.
 */
export const grid = {
  /** Base unit in pixels */
  unit: 8,
  /** Standard page content columns */
  columns: {
    mobile: 4,
    tablet: 8,
    desktop: 12,
  },
  /** Gutter between columns */
  gutter: {
    mobile: '1rem',   // 16px
    tablet: '1.5rem', // 24px
    desktop: '1.5rem',
  },
  /** Max content width before centering */
  maxWidth: '1440px',
} as const;

export const gridClasses = {
  page: 'mx-auto w-full max-w-[1440px] px-4 md:px-6',
  twoCol: 'grid grid-cols-1 gap-4 md:grid-cols-2',
  threeCol: 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
  fourCol: 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4',
  sidebarLayout: 'grid grid-cols-1 lg:grid-cols-[256px_1fr]',
} as const;
