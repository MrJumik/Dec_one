/**
 * December One z-index scale.
 * Centralized layering to prevent stacking conflicts.
 */
export const zIndex = {
  hide: -1,
  base: 0,
  raised: 1,
  dropdown: 50,
  sticky: 100,
  header: 200,
  sidebar: 250,
  overlay: 300,
  modal: 400,
  popover: 500,
  toast: 600,
  tooltip: 700,
} as const;

export const zIndexClasses = {
  dropdown: 'z-50',
  sticky: 'z-[100]',
  header: 'z-[200]',
  sidebar: 'z-[250]',
  overlay: 'z-[300]',
  modal: 'z-[400]',
  popover: 'z-[500]',
  toast: 'z-[600]',
  tooltip: 'z-[700]',
} as const;
