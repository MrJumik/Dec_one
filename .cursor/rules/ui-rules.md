# UI Rules

Visual and component implementation rules for December One. Full reference: `docs/04_Design_System.md` and `docs/10_UI_UX_Guidelines.md`.

## Design System Foundation

- **Component library**: shadcn/ui (base-nova style) in `@/components/ui/`
- **Icons**: Lucide React — consistent 16px (sm) or 20px (default) sizes
- **Font**: Geist Sans (body), Geist Mono (code/data)
- **Theme**: CSS variables in `globals.css` — light default, dark via `.dark` class
- **Radius**: `--radius: 0.625rem` — use `rounded-md`, `rounded-lg` tokens

## Color Usage

Always use semantic tokens — never raw colors:

| Token | Usage |
|-------|-------|
| `bg-background` | Page background |
| `bg-card` | Card/panel surfaces |
| `bg-muted` | Subtle backgrounds, hover states |
| `text-foreground` | Primary text |
| `text-muted-foreground` | Secondary/helper text |
| `text-primary` | Links, active nav items |
| `bg-primary` | Primary buttons |
| `bg-destructive` | Delete/danger actions |
| `border-border` | All borders |
| `bg-sidebar` | Sidebar background |

Status colors for candidate pipeline (define as badge variants):

| Status | Variant |
|--------|---------|
| New | `secondary` |
| Screening | `outline` |
| Interview | `default` |
| Offer | custom success tone |
| Hired | custom success tone |
| Rejected | `destructive` |

## Component Selection Guide

| Need | Use |
|------|-----|
| Primary action | `Button` variant=`default` |
| Secondary action | `Button` variant=`outline` |
| Destructive action | `Button` variant=`destructive` |
| Navigation | `Sidebar` + `Button` variant=`ghost` |
| Data display | `Table` + TanStack Table |
| Filtering | `Select`, `Input`, composable filter bar |
| Confirmation | `Dialog` or `AlertDialog` |
| Side panel | `Sheet` |
| Notifications | Sonner `toast` |
| Status indicator | `Badge` |
| User avatar | `Avatar` |
| Tabs within page | `Tabs` |
| Tooltips on icons | `Tooltip` |
| Dropdown actions | `DropdownMenu` |

Do not install alternative UI libraries. Extend shadcn components when needed.

## Layout Patterns

### App Shell

```
┌──────────┬────────────────────────────────────┐
│          │  TopBar (breadcrumb, search, user) │
│ Sidebar  ├────────────────────────────────────┤
│          │                                    │
│  Nav     │  Page Content                      │
│  Items   │  ┌─ PageHeader ─────────────────┐  │
│          │  │ Title + Actions              │  │
│          │  └──────────────────────────────┘  │
│          │  ┌─ Content Area ──────────────┐   │
│          │  │                             │   │
│          │  └─────────────────────────────┘   │
└──────────┴────────────────────────────────────┘
```

- Sidebar: fixed 256px (`w-64`), collapsible to 64px on tablet
- Content: max-width none (full fluid), internal padding `p-6`
- PageHeader: title (`text-2xl font-semibold`) + description + action buttons right-aligned

### Page Header Template

```tsx
<div className="flex items-center justify-between mb-6">
  <div>
    <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
    <p className="text-muted-foreground text-sm mt-1">{description}</p>
  </div>
  <div className="flex items-center gap-2">{actions}</div>
</div>
```

### List Page Template

```
PageHeader
FilterBar (search + selects + clear)
DataTable (sortable, paginated)
EmptyState (when no results)
```

### Detail Page Template

```
BackLink + PageHeader (entity name + status badge + actions)
Tabs: Overview | Timeline | Documents | Notes
Tab content in Card components
```

## Spacing Scale

Use Tailwind spacing consistently:

| Context | Class |
|---------|-------|
| Section gap | `gap-6` or `space-y-6` |
| Card internal padding | `p-4` or `p-6` |
| Form field gap | `space-y-4` |
| Inline elements | `gap-2` |
| Button groups | `gap-2` |
| Table cell padding | default from Table component |

## Typography

| Element | Classes |
|---------|---------|
| Page title | `text-2xl font-semibold tracking-tight` |
| Section title | `text-lg font-medium` |
| Card title | `text-base font-medium` |
| Body | `text-sm` (default) |
| Helper text | `text-sm text-muted-foreground` |
| Label | `text-sm font-medium` |
| Table header | `text-xs font-medium text-muted-foreground uppercase` |

## Motion (Framer Motion)

Use shared animation presets from `src/lib/motion.ts`:

```typescript
export const fadeIn = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.2 },
};

export const staggerContainer = {
  animate: { transition: { staggerChildren: 0.05 } },
};
```

Rules:
- Animate opacity and transform only (performance)
- Duration: 150–250ms for UI transitions
- No animation on data tables (rows appear instantly)
- Respect `prefers-reduced-motion` — wrap with `useReducedMotion()`

## Responsive Breakpoints

| Breakpoint | Behavior |
|-----------|----------|
| `< md` (768px) | Sidebar → Sheet/drawer, stack filters vertically |
| `md–lg` | Collapsed sidebar, 2-column grids |
| `≥ lg` (1024px) | Full sidebar, multi-column layouts |

Mobile is supported but optimized for desktop recruiting workflows (primary use case).

## Accessibility

- All interactive elements must be keyboard accessible
- Icon-only buttons require `aria-label`
- Form inputs must have associated `<Label>` or `aria-label`
- Color alone must not convey status — pair with text/icons
- Focus rings: use default shadcn `ring-ring` — do not remove
- Dialog/Sheet must trap focus and restore on close
- Minimum touch target: 44px on mobile interactive elements

## Empty & Loading States

Every data view requires three states:

```tsx
// Loading
<DataTableSkeleton rows={10} />

// Empty
<EmptyState
  icon={Users}
  title="No candidates found"
  description="Try adjusting your filters or add a new candidate."
  action={<Button>Add Candidate</Button>}
/>

// Error
<ErrorState message="Failed to load candidates" onRetry={refetch} />
```

Use skeleton components matching the final layout shape — no generic spinners for page content.

## Data Tables

- Use TanStack Table with shadcn `Table` primitives
- Sticky header on scroll
- Row hover: `hover:bg-muted/50`
- Row click navigates to detail (except action column)
- Bulk selection checkbox in first column when bulk actions exist
- Pagination footer: "Showing X–Y of Z" + page controls

## Forms UI

- Single column layout for forms (max-w-lg)
- Multi-column only for short related fields (name: first + last)
- Required fields marked with asterisk in label
- Inline validation on blur, full validation on submit
- Submit button right-aligned at form bottom
- Cancel button as `outline` variant to the left of submit

## Do Not

- Invent custom button styles — use Button variants
- Use inline `style={{}}` attributes
- Mix icon libraries (Lucide only)
- Use emojis in UI chrome (data content is fine if user-entered)
- Create modal-on-modal stacks (replace or use steps)
- Use pure black (`#000`) or pure white backgrounds outside tokens
