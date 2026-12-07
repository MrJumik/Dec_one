/**
 * @deprecated Use `useBreadcrumbs` and `usePageTitle` from `@/i18n/hooks/use-page-title` instead.
 * Breadcrumb and page title resolution requires React hooks for locale-aware labels.
 */

export interface BreadcrumbSegment {
  label: string;
  href?: string;
}
